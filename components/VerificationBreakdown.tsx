'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import type { VerificationResult } from '@/lib/types';
import { formatUtcTimestamp, truncateHash } from '@/lib/proof-crypto';
import { Logo } from './Logo';

interface VerificationBreakdownProps {
  result: VerificationResult;
}

export function VerificationBreakdown({ result }: VerificationBreakdownProps) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-[20px] overflow-hidden shadow-card">
      <div
        className={`px-6 py-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          result.valid ? 'bg-[#ECFDF5]/60' : 'bg-red-50/70'
        }`}
      >
        <div className="flex items-start gap-3">
          {result.valid ? (
            <Logo size={36} showText={false} variant="icon-badge" className="shrink-0" />
          ) : (
            <XCircle
              className="w-6 h-6 text-red-700 shrink-0 mt-0.5"
              strokeWidth={2}
            />
          )}
          <div>
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              {result.valid ? 'Cryptographically Verified' : 'Verification Failed'}
            </h3>
            <p className="text-sm text-[#475569] mt-0.5 leading-relaxed">
              {result.summary}
            </p>
          </div>
        </div>
        <div className="text-xs font-mono text-[#64748B] tabular-nums sm:text-right shrink-0">
          <div>{formatUtcTimestamp(result.verifiedAt)}</div>
          <div className="mt-0.5">
            {result.mode === 'live'
              ? 'Live Primus zkTLS'
              : result.mode === 'sandbox'
              ? 'Mock Mode Attestation'
              : 'Unrecognized Mode'}
          </div>
        </div>
      </div>

      {result.proof && (
        <div className="px-6 py-4 border-b border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-[#F8FAFC]">
          <div>
            <div className="text-xs text-[#64748B]">Provider</div>
            <div className="text-sm font-medium text-[#0F172A] mt-0.5">
              {result.proof.providerName}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Envelope ID</div>
            <div className="text-sm font-mono text-[#0F172A] mt-0.5 tabular-nums">
              {result.proof.envelopeIdRedacted}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Claim</div>
            <div
              className="text-sm font-mono text-[#0F172A] mt-0.5 truncate"
              title={result.proof.claimExpression}
            >
              {result.proof.claimExpression}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Proof Hash</div>
            <div
              className="text-sm font-mono text-[#0F172A] mt-0.5 tabular-nums"
              title={result.proof.proofHash}
            >
              {truncateHash(result.proof.proofHash, 10, 6)}
            </div>
          </div>
        </div>
      )}

      <div className="divide-y divide-[#E2E8F0]">
        {result.checks.map((check) => (
          <div
            key={check.id}
            className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-[#F8FAFC]/60 transition-colors"
          >
            <div className="flex items-start gap-3 min-w-0">
              {check.passed ? (
                <CheckCircle2
                  className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5"
                  strokeWidth={2}
                />
              ) : (
                <XCircle
                  className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                  strokeWidth={2}
                />
              )}
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#0F172A]">
                  {check.label}
                </div>
                <div className="text-[13px] text-[#64748B] mt-0.5 break-words">
                  {check.detail}
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 border ${
                check.passed
                  ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              {check.passed ? 'Pass' : 'Fail'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
