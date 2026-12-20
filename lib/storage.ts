import type { ProofRecord } from './types';

const STORAGE_KEY = 'primus_contract_proofs_v1';

export function loadStoredProofs(): ProofRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as ProofRecord[];
  } catch {
    return [];
  }
}

export function saveProofToStorage(proof: ProofRecord): ProofRecord[] {
  if (typeof window === 'undefined') return [];
  const existing = loadStoredProofs().filter((item) => item.proofHash !== proof.proofHash);
  const next = [proof, ...existing].slice(0, 100);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeProofFromStorage(proofHash: string): ProofRecord[] {
  if (typeof window === 'undefined') return [];
  const next = loadStoredProofs().filter((item) => item.proofHash !== proofHash);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearStoredProofs(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function findStoredProofByHash(hash: string): ProofRecord | undefined {
  const normalized = hash.trim().toLowerCase();
  return loadStoredProofs().find((item) => item.proofHash.toLowerCase() === normalized);
}
