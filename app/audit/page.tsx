'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearStoredProofs,
  loadStoredProofs,
  removeProofFromStorage,
  saveProofToStorage,
} from '@/lib/storage';
import {
  copyToClipboard,
  encodeProofForShareUrl,
  formatUtcTimestamp,
  truncateHash,
} from '@/lib/proof-crypto';
import type { ProofRecord, ProofStatus, ProviderId } from '@/lib/types';
import { useToast } from '@/components/ToastProvider';
import { Logo } from '@/components/Logo';

export default function AuditLogPage() {
  const { showToast } = useToast();
  const [proofs, setProofs] = useState<ProofRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState<'all' | ProviderId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProofStatus>('all');
  const [selectedProof, setSelectedProof] = useState<ProofRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setProofs(loadStoredProofs());
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return proofs.filter((item) => {
      if (providerFilter !== 'all' && item.provider !== providerFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!needle) return true;
      return (
        item.contractLabel.toLowerCase().includes(needle) ||
        item.envelopeIdRedacted.toLowerCase().includes(needle) ||
        item.claimExpression.toLowerCase().includes(needle) ||
        item.proofHash.toLowerCase().includes(needle) ||
        item.providerName.toLowerCase().includes(needle)
      );
    });
  }, [proofs, providerFilter, statusFilter, query]);

  async function handleRunSampleEntries() {
    setIsSeeding(true);
    try {
      const sampleRequests = [
        {
          provider: 'docusign',
          mode: 'sandbox',
          envelopeId: 'env_8f3a1c2d-94e1-4a7b-b102-92c1d4f0a81b',
          claimType: 'status_completed',
        },
        {
          provider: 'dropbox_sign',
          mode: 'sandbox',
          envelopeId: 'req_4c91b8a2-7e30-411f-9a18-d88b03e7c204',
          claimType: 'signers_completed',
          minSigners: 2,
        },
        {
          provider: 'docusign',
          mode: 'sandbox',
          envelopeId: 'env_5b04a2c8-11f9-4e6a-a883-77c0f1b2e914',
          claimType: 'status_completed',
        },
      ];

      for (const reqBody of sampleRequests) {
        const res = await fetch('/api/attest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reqBody),
        });
        if (res.ok) {
          const data = await res.json();
          saveProofToStorage(data.proof as ProofRecord);
        }
      }
      setProofs(loadStoredProofs());
      showToast('Generated 3 sample audit log proofs.');
    } finally {
      setIsSeeding(false);
    }
  }

  function handleDelete(hash: string) {
    const next = removeProofFromStorage(hash);
    setProofs(next);
    if (selectedProof?.proofHash === hash) {
      setSelectedProof(null);
    }
    showToast('Proof removed from local audit log.', 'info');
  }

  function handleClearAll() {
    clearStoredProofs();
    setProofs([]);
    setSelectedProof(null);
    showToast('Cleared all local audit log records.', 'info');
  }

  async function handleCopyShare(proof: ProofRecord) {
    const encoded = encodeProofForShareUrl(proof);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const ok = await copyToClipboard(`${origin}/verify?proof=${encoded}`);
    if (ok) {
      setCopiedId(proof.proofHash);
      showToast('Verification link copied.');
      setTimeout(() => setCopiedId(null), 1800);
    }
  }

  function handleDownload(proof: ProofRecord) {
    const blob = new Blob([JSON.stringify(proof, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `primus-proof-${proof.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded proof JSON bundle.');
  }

  const verifiedCount = proofs.filter((p) => p.status === 'verified').length;
  const rejectedCount = proofs.length - verifiedCount;

  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div className="flex items-center gap-3.5">
          <Logo size={42} showText={false} variant="icon-badge" className="shrink-0" />
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
              Audit Log
            </h1>
            <p className="mt-1 text-[15px] text-[#64748B]">
              Complete history of generated signature proofs stored locally in your browser.
            </p>
          </div>
        </div>

        {proofs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
            <span className="px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] font-medium text-[#475569]">
              {proofs.length} total
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] font-semibold text-[#065F46]">
              {verifiedCount} verified
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 font-semibold text-amber-700">
              {rejectedCount} rejected
            </span>
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2.5 py-1 text-[#64748B] hover:text-red-700 transition-colors font-medium"
            >
              Clear Log
            </button>
          </div>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 shadow-card mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contract, hash, or envelope ID"
            aria-label="Search audit log"
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0]">
            {(
              [
                ['all', 'All Providers'],
                ['docusign', 'DocuSign'],
                ['dropbox_sign', 'Dropbox Sign'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setProviderFilter(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                  providerFilter === val
                    ? 'bg-white text-[#065F46] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0]">
            {(
              [
                ['all', 'All'],
                ['verified', 'Verified'],
                ['rejected', 'Rejected'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                  statusFilter === val
                    ? 'bg-white text-[#065F46] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table / Empty State */}
      {!hydrated ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-10 shadow-card text-sm text-[#64748B]">
          Loading saved proofs…
        </div>
      ) : proofs.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[24px] p-12 sm:p-16 shadow-card text-center">
          <div className="flex justify-center mb-5">
            <Logo size={56} showText={false} variant="icon-badge" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#0F172A]">
            No signature proofs logged yet
          </h2>
          <p className="text-sm text-[#64748B] mt-2 max-w-md mx-auto leading-relaxed">
            Every proof generated on this device is saved here with its redacted envelope
            ID, verification status, proof hash, and shareable link.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/create"
              className="inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] hover:-translate-y-0.5 transition-all shadow-cta"
            >
              Create First Proof
            </Link>
            <button
              type="button"
              onClick={handleRunSampleEntries}
              disabled={isSeeding}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] transition-colors disabled:opacity-60"
            >
              {isSeeding && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />}
              Generate 3 Sample Proofs
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-12 shadow-card text-center">
          <p className="text-sm text-[#64748B]">
            No proofs match the current search or filter selection.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setProviderFilter('all');
              setStatusFilter('all');
            }}
            className="mt-3 text-sm font-semibold text-[#065F46] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-[20px] shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3.5 px-5">Contract &amp; Envelope</th>
                  <th className="py-3.5 px-4">Provider</th>
                  <th className="py-3.5 px-4">Claim</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Proof Hash</th>
                  <th className="py-3.5 px-5 text-right">Attested</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((item) => {
                  const isVerified = item.status === 'verified';
                  return (
                    <tr
                      key={item.proofHash}
                      onClick={() => setSelectedProof(item)}
                      className="cursor-pointer hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-4 px-5 min-w-[220px]">
                        <div className="font-medium text-[#0F172A] truncate max-w-[280px]">
                          {item.contractLabel}
                        </div>
                        <div className="text-xs font-mono text-[#64748B] mt-0.5 tabular-nums">
                          {item.envelopeIdRedacted}
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-xs font-medium text-[#475569]">
                          {item.providerName}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#0F172A] whitespace-nowrap">
                        {item.claimExpression}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                            isVerified
                              ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {isVerified ? (
                            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} />
                          )}
                          {isVerified ? 'Verified' : 'Rejected'}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                        {truncateHash(item.proofHash, 8, 6)}
                      </td>
                      <td className="py-4 px-5 text-right font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatUtcTimestamp(item.attestedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Slide-Over Drawer */}
      {selectedProof && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Proof inspection drawer"
          className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/25 backdrop-blur-[2px]"
          onClick={() => setSelectedProof(null)}
        >
          <div
            className="w-full max-w-lg bg-white h-full border-l border-[#E2E8F0] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Proof Certificate Details
                </h2>
                <p className="text-xs font-mono text-[#64748B] mt-0.5 tabular-nums">
                  {selectedProof.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProof(null)}
                aria-label="Close drawer"
                className="p-2 rounded-xl text-[#64748B] hover:bg-white hover:text-[#0F172A] transition-colors border border-transparent hover:border-[#E2E8F0]"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              <div>
                <div className="text-xs text-[#64748B]">Contract</div>
                <div className="text-sm font-semibold text-[#0F172A] mt-0.5">
                  {selectedProof.contractLabel}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">Provider</div>
                  <div className="font-semibold text-[#0F172A] mt-0.5">
                    {selectedProof.providerName}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">Mode</div>
                  <div className="font-semibold text-[#0F172A] mt-0.5 capitalize">
                    {selectedProof.mode}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">Envelope ID</div>
                  <div className="font-mono text-xs text-[#0F172A] mt-1 tabular-nums">
                    {selectedProof.envelopeIdRedacted}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">Signed Timestamp</div>
                  <div className="font-mono text-xs text-[#0F172A] mt-1 tabular-nums">
                    {formatUtcTimestamp(selectedProof.signedAt)}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0]">
                <div className="text-[11px] font-semibold text-[#065F46]">
                  Claim Evaluated
                </div>
                <div className="font-mono text-xs text-[#0F172A] mt-1">
                  {selectedProof.claimExpression}
                </div>
                <div
                  className={`text-xs font-semibold mt-1.5 ${
                    selectedProof.status === 'verified'
                      ? 'text-[#065F46]'
                      : 'text-amber-700'
                  }`}
                >
                  Result: {selectedProof.extractedValue} (
                  {selectedProof.status === 'verified' ? 'Verified' : 'Rejected'})
                </div>
              </div>

              <div>
                <div className="text-xs text-[#64748B]">Proof Hash</div>
                <div className="font-mono text-xs text-[#0F172A] mt-1 p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl break-all">
                  {selectedProof.proofHash}
                </div>
              </div>

              <div>
                <div className="text-xs text-[#64748B] mb-2">Attestation JSON</div>
                <pre className="p-3.5 bg-[#0F172A] text-[#F8FAFC] rounded-xl text-[11px] font-mono overflow-x-auto max-h-[260px] leading-relaxed">
                  {JSON.stringify(selectedProof, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyShare(selectedProof)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] transition-all shadow-cta whitespace-nowrap"
                >
                  {copiedId === selectedProof.proofHash ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" strokeWidth={1.85} />
                      Share Link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(selectedProof)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                  JSON
                </button>
                <Link
                  href={`/verify?hash=${encodeURIComponent(selectedProof.proofHash)}`}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#065F46] hover:text-[#044E3A] transition-colors whitespace-nowrap"
                >
                  Verify
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.85} />
                </Link>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(selectedProof.proofHash)}
                aria-label="Delete proof record"
                className="p-2 text-[#64748B] hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
