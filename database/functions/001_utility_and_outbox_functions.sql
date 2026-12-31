-- ============================================================
-- Utility Triggers, Outbox Helper & Account Deletion Function
-- ============================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Enqueue a domain event inside the SAME transaction as the write
CREATE OR REPLACE FUNCTION integrations.enqueue_event(
  p_user_id         UUID,
  p_event_type      TEXT,
  p_aggregate_type  TEXT,
  p_aggregate_id    UUID,
  p_idempotency_key TEXT,
  p_payload         JSONB DEFAULT '{}'::jsonb
) RETURNS UUID LANGUAGE plpgsql AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO integrations.event_outbox (
    user_id, event_type, aggregate_type, aggregate_id, idempotency_key, payload
  ) VALUES (
    p_user_id, p_event_type, p_aggregate_type, p_aggregate_id, p_idempotency_key, p_payload
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Explicit GDPR/privacy-compliant full relational deletion for a user
-- Note: object storage keys & Redis cache keys must be purged by worker
CREATE OR REPLACE FUNCTION identity.purge_user_data(p_user_id UUID)
RETURNS TABLE(object_keys_to_delete TEXT[]) LANGUAGE plpgsql AS $$
DECLARE
  v_keys TEXT[];
BEGIN
  SELECT array_agg(object_key) INTO v_keys
  FROM (
    SELECT object_key FROM journal.journal_attachments WHERE user_id = p_user_id
    UNION ALL
    SELECT audio_object_key AS object_key
    FROM intelligence.voice_messages
    WHERE user_id = p_user_id AND audio_object_key IS NOT NULL
  ) k;

  DELETE FROM identity.users WHERE id = p_user_id; -- ON DELETE CASCADE removes all personal rows & embeddings
  RETURN QUERY SELECT COALESCE(v_keys, '{}'::TEXT[]);
END;
$$;
