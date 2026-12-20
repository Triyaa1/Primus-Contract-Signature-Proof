'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Share2,
} from 'lucide-react';
import type { ProofRecord } from '@/lib/types';
import {
  copyToClipboard,
  encodeProofForShareUrl,
  formatUtcTimestamp,
  truncateHash,
} from '@/lib/proof-crypto';
import { useToast } from './ToastProvider';
import { Logo } from './Logo';

interface ProofResultCardProps {
  proof: ProofRecord;
}

export function ProofResultCard({ proof }: ProofResultCardProps) {
  const { showToast } = useToast();
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const isVerified = proof.status === 'verified';

  async function handleCopyHash() {
    const ok = await copyToClipboard(proof.proofHash);
    if (ok) {
      setCopiedHash(true);
      showToast('Proof hash copied to clipboard.');
      setTimeout(() => setCopiedHash(false), 1800);
    } else {
      showToast('Unable to copy proof hash.', 'error');
    }
  }

  async function handleShareLink() {
    const encoded = encodeProofForShareUrl(proof);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}/verify?proof=${encoded}`;
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopiedShare(true);
      showToast('Shareable verification link copied.');
      setTimeout(() => setCopiedShare(false), 2400);
    } else {
      showToast('Unable to copy share link.', 'error');
    }
  }

  async function handleCopyJson() {
    const ok = await copyToClipboard(JSON.stringify(proof, null, 2));
    if (ok) {
      setCopiedJson(true);
      showToast('Proof JSON copied.');
      setTimeout(() => setCopiedJson(false), 1800);
    }
  }

  function handleDownloadJson() {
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

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-[24px] p-1.5 shadow-card">
      {/* Subtle certificate double-border inner frame */}
      <div className="border border-[#E2E8F0] rounded-[18px] overflow-hidden">
        {/* Certificate header */}
        <div
          className={`px-6 py-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isVerified
              ? 'bg-gradient-to-r from-[#ECFDF5] via-[#ECFDF5]/60 to-white'
              : 'bg-gradient-to-r from-amber-50 via-amber-50/60 to-white'
          }`}
        >
          <div className="flex items-start gap-3.5">
            {isVerified ? (
              <Logo size={40} showText={false} variant="icon-badge" className="shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-white border-amber-200 text-amber-700">
                <AlertTriangle className="w-5 h-5" strokeWidth={1.85} />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  {isVerified ? 'Signature Proof Certificate' : 'Claim Not Satisfied'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[11px] font-medium text-[#475569]">
                  {proof.providerName}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                {isVerified
                  ? 'Verified without exposing confidential contract text, signer emails, or API credentials.'
                  : proof.failureReason ??
                    'The envelope response did not satisfy the requested claim.'}
              </p>
            </div>
          </div>

          <span
            className={`self-start sm:self-center px-3 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
              proof.mode === 'live'
                ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                : 'bg-white text-[#475569] border-[#E2E8F0]'
            }`}
          >
            {proof.mode === 'live' ? 'Live zkTLS' : 'Mock Mode'}
          </span>
        </div>

        {/* Highlighted Verified Claim Strip */}
        <div
          className={`px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            isVerified ? 'bg-[#F8FAFC]' : 'bg-amber-50/30'
          }`}
        >
          <div>
            <div className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
              Verified Claim Predicate
            </div>
            <div className="font-mono text-sm font-medium text-[#0F172A] mt-1 break-all">
              {proof.claimExpression}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border self-start sm:self-center whitespace-nowrap ${
              isVerified
                ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {isVerified ? (
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.2} />
            )}
            Value: {proof.extractedValue}
          </span>
        </div>

        {/* Certificate metadata ledger */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 border-b border-[#E2E8F0]">
          <div className="px-6 py-4 sm:border-b sm:border-r border-[#E2E8F0]">
            <dt className="text-xs text-[#64748B]">Agreement Label</dt>
            <dd className="text-sm font-medium text-[#0F172A] mt-1">
              {proof.contractLabel}
            </dd>
          </div>

          <div className="px-6 py-4 sm:border-b border-[#E2E8F0]">
            <dt className="text-xs text-[#64748B]">Redacted Envelope ID</dt>
            <dd className="text-sm font-mono font-medium text-[#0F172A] mt-1 tabular-nums">
              {proof.envelopeIdRedacted}
            </dd>
          </div>

          <div className="px-6 py-4 sm:border-r border-[#E2E8F0]">
            <dt className="text-xs text-[#64748B]">Signed Timestamp</dt>
            <dd className="text-sm font-mono text-[#0F172A] mt-1 tabular-nums">
              {formatUtcTimestamp(proof.signedAt)}
            </dd>
          </div>

          <div className="px-6 py-4">
            <dt className="text-xs text-[#64748B]">JSON Parse Path</dt>
            <dd className="text-xs font-mono text-[#475569] mt-1.5 break-all">
              {proof.parsePath}
            </dd>
          </div>
        </dl>

        {/* Proof Hash Copy Bar */}
        <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#64748B]">Proof Hash</div>
            <div
              className="text-xs sm:text-sm font-mono font-medium text-[#0F172A] mt-0.5 tabular-nums truncate"
              title={proof.proofHash}
            >
              {truncateHash(proof.proofHash, 20, 12)}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyHash}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46]"
          >
            {copiedHash ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#065F46]" strokeWidth={2} />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#64748B]" strokeWidth={1.75} />
                Copy Hash
              </>
            )}
          </button>
        </div>

        {/* Actions Footer */}
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] hover:-translate-y-0.5 active:translate-y-0 transition-all shadow-cta whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
            >
              {copiedShare ? (
                <>
                  <Check className="w-4 h-4" strokeWidth={2} />
                  Link Copied
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" strokeWidth={1.75} />
                  Share Verification Link
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46]"
            >
              <Download className="w-4 h-4 text-[#64748B]" strokeWidth={1.75} />
              Download JSON
            </button>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#065F46] hover:text-[#044E3A] transition-colors whitespace-nowrap"
          >
            View in Audit Log
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        </div>

        {/* Collapsible Attestation JSON */}
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
          <div className="px-6 py-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowJson((prev) => !prev)}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] rounded-sm"
            >
              {showJson ? (
                <ChevronUp className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
              )}
              {showJson ? 'Hide Attestation JSON' : 'Inspect Attestation JSON'}
            </button>

            {showJson && (
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] transition-colors"
              >
                {copiedJson ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#065F46]" strokeWidth={2} />
                    Copied JSON
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Copy JSON
                  </>
                )}
              </button>
            )}
          </div>

          {showJson && (
            <div className="px-6 pb-5">
              <pre className="p-4 bg-[#0F172A] text-[#F8FAFC] text-xs font-mono rounded-xl overflow-x-auto max-h-[360px] leading-relaxed">
                {JSON.stringify(proof, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
