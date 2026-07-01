import { createHmac, timingSafeEqual } from 'node:crypto';

export type SupportAccessPayload = { v: 1; exp: number; scope: 'suporte' };

const SCOPE = 'suporte' as const;

function timingSafeEqualStr(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function verifySupportSecretPlainToken(token: string | undefined, secret: string): boolean {
  const t = String(token || '').trim();
  const s = String(secret || '').trim();
  if (!t || s.length < 16) return false;
  return timingSafeEqualStr(t, s);
}

export function verifySupportAccessToken(
  token: string | undefined,
  secret: string,
): { ok: true; payload: SupportAccessPayload } | { ok: false } {
  const t = String(token || '').trim();
  if (!t || !secret) return { ok: false };
  const dot = t.indexOf('.');
  if (dot <= 0 || dot === t.length - 1) return { ok: false };
  const bodyB64 = t.slice(0, dot);
  const sigB64 = t.slice(dot + 1);
  let body: string;
  try {
    body = Buffer.from(bodyB64, 'base64url').toString('utf8');
  } catch {
    return { ok: false };
  }
  const expectedSig = createHmac('sha256', secret).update(body, 'utf8').digest('base64url');
  if (!timingSafeEqualStr(sigB64, expectedSig)) return { ok: false };
  let data: SupportAccessPayload;
  try {
    data = JSON.parse(body) as SupportAccessPayload;
  } catch {
    return { ok: false };
  }
  if (data.v !== 1 || data.scope !== SCOPE || typeof data.exp !== 'number') return { ok: false };
  if (Math.floor(Date.now() / 1000) > data.exp) return { ok: false };
  return { ok: true, payload: data };
}

export function isSupportAccessGateActive(secret: string | undefined): boolean {
  return Boolean(secret && String(secret).trim().length >= 16);
}

export function isSupportUnlocked(token: string | undefined, secret: string): boolean {
  if (!isSupportAccessGateActive(secret)) return true;
  return verifySupportAccessToken(token, secret).ok || verifySupportSecretPlainToken(token, secret);
}
