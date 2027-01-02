"""
LIFELINE — Self-Hosted Python Intelligence Service (FastAPI)

Zero cloud AI API dependencies (no Gemini / OpenAI / Claude required).
Handles optional heavier ML, River online learning, model metadata,
and optional local Ollama proxy for Node.js internal calls.
"""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

try:
    from river import linear_model, optim, preprocessing
    RIVER_AVAILABLE = True
except Exception:
    RIVER_AVAILABLE = False

app = FastAPI(
    title="LIFELINE Intelligence Service",
    version="1.0.0",
    description="Self-hosted hybrid ML & online learning service (no third-party AI APIs).",
)

INTERNAL_TOKEN = os.getenv("INTERNAL_SERVICE_TOKEN", "")
OLLAMA_URL = os.getenv("OLLAMA_URL", "")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:3b")


def verify_internal_auth(x_internal_token: Optional[str] = Header(default=None)) -> None:
    if INTERNAL_TOKEN and x_internal_token != INTERNAL_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid internal service token.")


class DailyFeatureRow(BaseModel):
    sleep_hours: float = Field(default=7.0, ge=0, le=24)
    study_hours: float = Field(default=0.0, ge=0, le=24)
    workout_min: float = Field(default=0.0, ge=0, le=600)
    gaming_hours: float = Field(default=0.0, ge=0, le=24)
    target_energy: Optional[float] = Field(default=None, ge=1, le=10)
    target_mood: Optional[float] = Field(default=None, ge=1, le=10)


class OnlineTrainRequest(BaseModel):
    user_id: str
    rows: List[DailyFeatureRow]


class LocalChatRequest(BaseModel):
    prompt: str
    context_summary: str = ""


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "lifeline-intelligence",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "capabilities": {
            "riverOnlineLearning": RIVER_AVAILABLE,
            "ollamaConfigured": bool(OLLAMA_URL),
            "cloudAiRequired": False,
        },
    }


@app.get("/models/metadata", dependencies=[Depends(verify_internal_auth)])
def models_metadata() -> Dict[str, Any]:
    return {
        "supportedModels": [
            {"name": "energy", "type": "river_linear_regression_ridge", "localEquivalent": "predictionEngine.ts"},
            {"name": "mood", "type": "river_linear_regression_ridge", "localEquivalent": "predictionEngine.ts"},
            {"name": "habit_completion", "type": "logistic_regression", "localEquivalent": "predictionEngine.ts"},
        ],
        "embeddingDimension": 384,
        "notes": "No raw journal content is logged or used to train shared models.",
    }


@app.post("/predict/online", dependencies=[Depends(verify_internal_auth)])
def online_train_and_predict(payload: OnlineTrainRequest) -> Dict[str, Any]:
    if not RIVER_AVAILABLE:
        raise HTTPException(status_code=503, detail="River package is not installed in this runtime.")

    model = preprocessing.StandardScaler() | linear_model.LinearRegression(
        optimizer=optim.SGD(0.05),
        l2=0.05,
    )

    labeled = 0
    total_abs_error = 0.0
    last_features: Optional[Dict[str, float]] = None

    for row in payload.rows:
        x = {
            "sleep_hours": row.sleep_hours,
            "study_hours": row.study_hours,
            "workout_min": row.workout_min,
            "gaming_hours": row.gaming_hours,
        }
        last_features = x
        if row.target_energy is not None:
            pred = float(model.predict_one(x) or 5.5)
            total_abs_error += abs(pred - row.target_energy)
            model.learn_one(x, row.target_energy)
            labeled += 1

    next_pred = None
    if last_features is not None and labeled >= 2:
        raw = float(model.predict_one(last_features) or 5.5)
        next_pred = round(max(1.0, min(10.0, raw)), 2)

    return {
        "user_id": payload.user_id,
        "samples_used": labeled,
        "predicted_energy": next_pred,
        "prequential_mae": round(total_abs_error / labeled, 3) if labeled > 0 else None,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/llm/local-chat", dependencies=[Depends(verify_internal_auth)])
async def local_ollama_chat(payload: LocalChatRequest) -> Dict[str, Any]:
    if not OLLAMA_URL:
        raise HTTPException(
            status_code=501,
            detail="OLLAMA_URL is not configured. LIFELINE stays fully functional in Level 1/2 local mode.",
        )

    system_prompt = (
        "You are LIFELINE, a calm, privacy-first personal assistant. "
        "Base answers only on the provided user context. Never invent metrics or give medical diagnoses.\n\n"
        f"Context:\n{payload.context_summary}"
    )

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(
            f"{OLLAMA_URL.rstrip('/')}/api/generate",
            json={
                "model": OLLAMA_MODEL,
                "system": system_prompt,
                "prompt": payload.prompt,
                "stream": False,
            },
        )
        resp.raise_for_status()
        data = resp.json()

    return {
        "reply": data.get("response", ""),
        "model": OLLAMA_MODEL,
        "provider": "self_hosted_ollama",
    }
