import { describe, expect, it } from 'vitest';
import { INITIAL_DEMO_STATE } from '@/data/seedData';
import { buildLocalAiReply, computeDailyPulse } from '@/lib/analytics';
import { validateEmailAddress } from '@/lib/authSecurity';

describe('LIFELINE core invariants', () => {
  it('defaults voice output, auto-speak, MFA, and raw audio retention to OFF', () => {
    expect(INITIAL_DEMO_STATE.voice.voiceOutputEnabled).toBe(false);
    expect(INITIAL_DEMO_STATE.voice.autoSpeakResponses).toBe(false);
    expect(INITIAL_DEMO_STATE.voice.speakNotifications).toBe(false);
    expect(INITIAL_DEMO_STATE.voice.retainRawAudio).toBe(false);
    expect(INITIAL_DEMO_STATE.preferences.security.mfaEnabled).toBe(false);
  });

  it('blocks disposable/fake email domains and enforces Gmail for OTP flow', () => {
    expect(validateEmailAddress('bot@mailinator.com', { requireGmail: true }).valid).toBe(false);
    expect(validateEmailAddress('fake@10minutemail.com').valid).toBe(false);
    expect(validateEmailAddress('user@yahoo.com', { requireGmail: true }).valid).toBe(false);
    expect(validateEmailAddress('arjun@gmial.com', { requireGmail: true }).suggestion).toBe('arjun@gmail.com');
    expect(validateEmailAddress('arjun.rao@gmail.com', { requireGmail: true }).valid).toBe(true);
  });

  it('defaults sensitive journal and relationship AI access to private (false)', () => {
    expect(INITIAL_DEMO_STATE.preferences.consents.aiAccessJournal).toBe(false);
    expect(INITIAL_DEMO_STATE.preferences.consents.aiAccessRelationships).toBe(false);
  });

  it('computes daily pulse deterministically and detects AI nutrition estimates', () => {
    const pulse = computeDailyPulse(INITIAL_DEMO_STATE);
    expect(pulse.alignmentScore).toBeGreaterThanOrEqual(0);
    expect(pulse.alignmentScore).toBeLessThanOrEqual(100);
    expect(pulse.dataCompleteness).toBe(100);
    expect(pulse.containsAiEstimates).toBe(true);
  });

  it('reports missing nutrition days honestly instead of treating them as zero', () => {
    const { reply, contextUsed } = buildLocalAiReply('How productive was my week?', INITIAL_DEMO_STATE);
    expect(reply).toContain('missing');
    expect(contextUsed).not.toContain('journal');
    expect(contextUsed).not.toContain('relationships');
  });
});
