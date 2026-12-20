'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { decodeProofFromShareUrl } from '@/lib/proof-crypto';
import { findStoredProofByHash, saveProofToStorage } from '@/lib/storage';
import type { ProofRecord, VerificationResult } from '@/lib/types';
import { VerificationBreakdown } from '@/components/VerificationBreakdown';
import { useToast } from '@/components/ToastProvider';

type VerifyTab = 'json' | 'hash';

function VerifyProofContent() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<VerifyTab>('json');
  const [jsonInput, setJsonInput] = useState('');
  const [hashInput, setHashInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const verifyJsonPayload = useCallback(
    async (rawJson: string) => {
      setErrorMsg(null);
      setResult(null);

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        setErrorMsg('Invalid JSON syntax. Please paste a complete Primus Proof JSON document.');
        return;
      }

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setErrorMsg('Proof JSON must be a JSON object.');
        return;
      }

      setIsVerifying(true);
      try {
        const res = await fetch('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ proof: parsed }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error ?? 'Verification request failed.');
          return;
        }
        const verification = data as VerificationResult;
        setResult(verification);
        showToast(
          verification.valid ? 'Proof verified successfully.' : 'Proof failed verification checks.',
          verification.valid ? 'success' : 'error'
        );
      } catch {
        setErrorMsg('Unable to reach the verification endpoint.');
      } finally {
        setIsVerifying(false);
      }
    },
    [showToast]
  );

  const verifyByHash = useCallback(
    async (hash: string) => {
      setErrorMsg(null);
      setResult(null);
      const cleaned = hash.trim();
      if (!cleaned) {
        setErrorMsg('Please enter a proof hash (e.g. 0x...).');
        return;
      }

      setIsVerifying(true);
      try {
        const localMatch = findStoredProofByHash(cleaned);
        const res = await fetch('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localMatch ? { proof: localMatch } : { proofHash: cleaned }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error ?? 'Proof hash not found.');
          return;
        }
        const verification = data as VerificationResult;
        setResult(verification);
        showToast(
          verification.valid ? 'Proof hash verified.' : 'Proof failed verification checks.',
          verification.valid ? 'success' : 'error'
        );
      } catch {
        setErrorMsg('Unable to reach the verification endpoint.');
      } finally {
        setIsVerifying(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const encoded = searchParams.get('proof');
    const hashParam = searchParams.get('hash');
    if (!encoded && !hashParam) return;

    const id = window.requestAnimationFrame(() => {
      if (encoded) {
        const decoded = decodeProofFromShareUrl(encoded);
        if (decoded) {
          const pretty = JSON.stringify(decoded, null, 2);
          setTab('json');
          setJsonInput(pretty);
          void verifyJsonPayload(pretty);
        } else {
          setErrorMsg('The share verification link is invalid or truncated.');
        }
      } else if (hashParam) {
        setTab('hash');
        setHashInput(hashParam);
        void verifyByHash(hashParam);
      }
    });

    return () => window.cancelAnimationFrame(id);
  }, [searchParams, verifyByHash, verifyJsonPayload]);

  async function handleFileRead(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      setTab('json');
      setJsonInput(text);
      void verifyJsonPayload(text);
    } catch {
      setErrorMsg('Could not read the uploaded file.');
    }
  }

  async function handleLoadSampleProof() {
    setErrorMsg(null);
    setIsLoadingSample(true);
    try {
      const res = await fetch('/api/attest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'docusign',
          mode: 'sandbox',
          envelopeId: 'env_8f3a1c2d-94e1-4a7b-b102-92c1d4f0a81b',
          claimType: 'status_completed',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Unable to generate sample proof.');
        return;
      }
      const proof = data.proof as ProofRecord;
      saveProofToStorage(proof);
      const pretty = JSON.stringify(proof, null, 2);
      setTab('json');
      setJsonInput(pretty);
      setHashInput(proof.proofHash);
      setResult(data.verification as VerificationResult);
      showToast('Loaded freshly signed sample proof.');
    } catch {
      setErrorMsg('Unable to generate sample proof.');
    } finally {
      setIsLoadingSample(false);
    }
  }

  function handleTamperSample() {
    if (!jsonInput.trim()) {
      setErrorMsg('Load or paste a proof JSON first, then simulate tampering.');
      return;
    }
    try {
      const parsed = JSON.parse(jsonInput) as ProofRecord;
      const mutated: ProofRecord = {
        ...parsed,
        extractedValue:
          parsed.extractedValue === 'completed' ? 'completed_tampered' : 'completed',
        attestation: {
          ...parsed.attestation,
          data: parsed.attestation.data.includes('completed')
            ? parsed.attestation.data.replace('completed', 'forged')
            : parsed.attestation.data + ' ',
        },
      };
      const pretty = JSON.stringify(mutated, null, 2);
      setJsonInput(pretty);
      void verifyJsonPayload(pretty);
    } catch {
      setErrorMsg('Current input is not valid JSON.');
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (tab === 'json') {
      void verifyJsonPayload(jsonInput);
    } else {
      void verifyByHash(hashInput);
    }
  }

  return (
    <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46] mb-4">
          <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
          Independent Auditor Tool
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
          Verify Proof
        </h1>
        <p className="mt-2.5 text-[15px] text-[#64748B] leading-relaxed">
          Paste or drop a Primus Contract Signature Proof JSON bundle—or enter a proof
          hash—to run six independent cryptographic integrity checks.
        </p>
      </div>

      {/* Centered Elevated Verifier Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2E8F0] rounded-[24px] p-6 sm:p-8 shadow-card space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0] w-full sm:w-auto sm:min-w-[300px]">
            <button
              type="button"
              onClick={() => {
                setTab('json');
                setErrorMsg(null);
              }}
              className={`py-2 px-4 text-sm font-medium rounded-lg transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                tab === 'json'
                  ? 'bg-white text-[#065F46] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Paste / Drop JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('hash');
                setErrorMsg(null);
              }}
              className={`py-2 px-4 text-sm font-medium rounded-lg transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                tab === 'hash'
                  ? 'bg-white text-[#065F46] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Lookup Hash
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSampleProof}
              disabled={isLoadingSample}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              {isLoadingSample ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#065F46]" strokeWidth={1.85} />
              )}
              Load Sample
            </button>
            <button
              type="button"
              onClick={handleTamperSample}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#64748B] bg-white border border-[#E2E8F0] rounded-xl hover:text-red-700 hover:border-red-200 transition-colors whitespace-nowrap"
            >
              <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.85} />
              Simulate Tamper
            </button>
          </div>
        </div>

        {tab === 'json' ? (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFileRead(e.dataTransfer.files[0]);
              }}
              className={`rounded-2xl border-2 border-dashed transition-colors p-4 ${
                isDragging
                  ? 'border-[#065F46] bg-[#ECFDF5]/60'
                  : 'border-[#CBD5E1] bg-[#F8FAFC]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E2E8F0]">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#475569]">
                  <UploadCloud className="w-4 h-4 text-[#065F46]" strokeWidth={1.85} />
                  Paste proof JSON below or drop a <code className="font-mono">.json</code> file
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-[#065F46] hover:underline"
                >
                  Choose file
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => void handleFileRead(e.target.files?.[0])}
                />
              </div>
              <textarea
                id="proofJsonInput"
                rows={10}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"id": "prf_...", "proofHash": "0x...", "attestation": { ... }}'
                spellCheck={false}
                className="w-full p-3 text-xs font-mono bg-white border border-[#E2E8F0] rounded-xl text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#065F46] leading-relaxed resize-y"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label
              htmlFor="proofHashInput"
              className="block text-xs font-semibold text-[#475569]"
            >
              Proof Hash
            </label>
            <input
              id="proofHashInput"
              type="text"
              value={hashInput}
              onChange={(e) => setHashInput(e.target.value)}
              placeholder="0x..."
              autoComplete="off"
              className="w-full px-4 py-3 text-sm font-mono bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
            <p className="text-xs text-[#64748B]">
              Searches your local browser Audit Log and the active server session cache.
            </p>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isVerifying}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:translate-y-0 transition-all shadow-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
        >
          {isVerifying ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
              Running Verification Checks…
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
              Verify Proof Integrity
            </>
          )}
        </button>
      </form>

      {result ? (
        <VerificationBreakdown result={result} />
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-6 sm:p-8 shadow-card">
          <h2 className="font-display text-sm font-semibold text-[#0F172A] mb-4">
            Verification Checks Performed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px] text-[#475569]">
            {[
              ['01', 'Attestation schema structure'],
              ['02', 'Canonical SHA-256 digest'],
              ['03', 'Proof hash binding check'],
              ['04', 'ECDSA / Ed25519 signature'],
              ['05', 'Claim predicate evaluation'],
              ['06', 'Zero credential leak audit'],
            ].map(([num, label]) => (
              <div
                key={num}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
              >
                <span className="font-mono text-xs font-semibold text-[#065F46]">{num}</span>
                <span className="font-medium text-[#0F172A]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyProofPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8 py-14 text-sm text-[#64748B]">
          Loading verifier…
        </div>
      }
    >
      <VerifyProofContent />
    </Suspense>
  );
}
