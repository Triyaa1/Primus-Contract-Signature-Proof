import type { ClaimType, ProofRecord, ProviderId } from './types';
import { PROVIDER_META } from './types';

export function redactEnvelopeId(rawId: string): string {
  const cleaned = rawId.trim();
  if (cleaned.length <= 10) {
    return `${cleaned.slice(0, 3)}••••${cleaned.slice(-2)}`;
  }
  return `${cleaned.slice(0, 8)}••••${cleaned.slice(-4)}`;
}

export function buildProviderEndpointUrl(
  provider: ProviderId,
  envelopeId: string,
  accountId?: string
): string {
  const safeId = encodeURIComponent(envelopeId.trim());
  if (provider === 'docusign') {
    const acct = encodeURIComponent((accountId || 'demo-account').trim());
    return `${PROVIDER_META.docusign.apiBase}/accounts/${acct}/envelopes/${safeId}`;
  }
  return `${PROVIDER_META.dropbox_sign.apiBase}/signature_request/${safeId}`;
}

export function getClaimExpression(
  claimType: ClaimType,
  opts: { minSigners?: number; expectedHash?: string } = {}
): { label: string; expression: string } {
  switch (claimType) {
    case 'status_completed':
      return {
        label: 'Signature Status Completed',
        expression: 'status === "completed"',
      };
    case 'signers_completed': {
      const count = Math.max(1, Math.min(25, Math.floor(opts.minSigners ?? 2)));
      return {
        label: 'Minimum Signers Met',
        expression: `signersCompleted >= ${count}`,
      };
    }
    case 'signed_at_exists':
      return {
        label: 'Completion Timestamp Present',
        expression: 'signedAt exists',
      };
    case 'document_hash_match': {
      const digest = (opts.expectedHash || '').trim();
      const short = digest.length > 22 ? `${digest.slice(0, 18)}…${digest.slice(-6)}` : digest;
      return {
        label: 'Document Hash Match',
        expression: short ? `documentHash === "${short}"` : 'documentHash === expected',
      };
    }
  }
}

export function truncateHash(hash: string, prefix = 10, suffix = 8): string {
  if (!hash || hash.length <= prefix + suffix + 3) return hash;
  return `${hash.slice(0, prefix)}…${hash.slice(-suffix)}`;
}

export function formatUtcTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Not yet signed';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    hour12: false,
  }).format(date) + ' UTC';
}

export function encodeProofForShareUrl(proof: ProofRecord): string {
  const json = JSON.stringify(proof);
  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return Buffer.from(json, 'utf8').toString('base64url');
}

export function decodeProofFromShareUrl(encoded: string): ProofRecord | null {
  try {
    if (!encoded || encoded.length > 16000) return null;
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    let json = '';
    if (typeof window !== 'undefined' && typeof window.atob === 'function') {
      const binary = window.atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      json = new TextDecoder().decode(bytes);
    } else {
      json = Buffer.from(padded, 'base64').toString('utf8');
    }
    const parsed = JSON.parse(json) as ProofRecord;
    if (!parsed || typeof parsed.proofHash !== 'string' || !parsed.attestation) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function containsSensitiveLeak(payloadString: string): boolean {
  const lower = payloadString.toLowerCase();
  // Flag unredacted bearer tokens (allow our explicit [REDACTED] placeholder)
  const bearerMatches = payloadString.match(/bearer\s+([^\s"',}\]]+)/gi) ?? [];
  for (const match of bearerMatches) {
    const tokenPart = match.replace(/^bearer\s+/i, '');
    if (!tokenPart.includes('[REDACTED')) {
      return true;
    }
  }
  if (lower.includes('-----begin private key-----')) return true;
  if (lower.includes('-----begin rsa private key-----')) return true;
  return false;
}
