'use client';

import { motion } from 'motion/react';
import { CheckCircle2, FileText, Lock, ShieldCheck } from 'lucide-react';

export function SignatureVisual() {
  return (
    <div className="relative bg-white border border-[#E2E8F0] rounded-[24px] p-6 sm:p-8 shadow-card overflow-hidden">
      {/* Subtle inner dot matrix */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-hero-dots opacity-70 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-[#ECFDF5] blur-3xl pointer-events-none"
      />

      <div className="relative z-10 space-y-6">
        {/* Header strip */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-[#065F46]" strokeWidth={1.85} />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#0F172A]">
                Zero-Knowledge Claim Pipeline
              </div>
              <div className="text-[11px] font-mono text-[#64748B]">
                TLS 1.3 · Selective Disclosure
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-medium text-[#065F46]">
            <CheckCircle2 className="w-3 h-3" strokeWidth={2} />
            Verified
          </span>
        </div>

        {/* Animated cryptographic node flow */}
        <div className="relative py-2">
          <svg
            viewBox="0 0 380 86"
            className="w-full h-[86px] overflow-visible"
            aria-hidden="true"
          >
            {/* Base hairline curve */}
            <path
              d="M 28 43 C 96 43, 120 18, 190 43 C 260 68, 284 43, 352 43"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
            {/* Animated emerald signature trace */}
            <motion.path
              d="M 28 43 C 96 43, 120 18, 190 43 C 260 68, 284 43, 352 43"
              fill="none"
              stroke="#065F46"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.3 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1], repeat: Infinity, repeatDelay: 2.2 }}
            />
            {/* Floating nodes */}
            <circle cx="28" cy="43" r="6" fill="#FFFFFF" stroke="#065F46" strokeWidth="2" />
            <motion.circle
              cx="190"
              cy="43"
              r="7"
              fill="#ECFDF5"
              stroke="#065F46"
              strokeWidth="2"
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <circle cx="352" cy="43" r="6" fill="#065F46" />
          </svg>

          <div className="grid grid-cols-3 gap-2 text-center -mt-1">
            <div>
              <div className="text-[11px] font-semibold text-[#0F172A]">E-Sign API</div>
              <div className="text-[10.5px] font-mono text-[#64748B]">DocuSign</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#065F46]">Primus zkTLS</div>
              <div className="text-[10.5px] font-mono text-[#64748B]">$.status</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#0F172A]">Audit Proof</div>
              <div className="text-[10.5px] font-mono text-[#64748B]">0x8f3a…92c1</div>
            </div>
          </div>
        </div>

        {/* Redaction snapshot cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] mb-1.5">
              <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
              Stays Private
            </div>
            <div className="space-y-1.5">
              <div className="h-2 w-11/12 rounded bg-[#E2E8F0]" />
              <div className="h-2 w-4/5 rounded bg-[#E2E8F0]" />
              <div className="text-[10.5px] font-mono text-[#94A3B8] pt-0.5 flex items-center gap-1">
                <Lock className="w-3 h-3" strokeWidth={2} />
                0 bytes exposed
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0]">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#065F46] mb-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.85} />
              Proven Claim
            </div>
            <div className="font-mono text-[11.5px] font-medium text-[#0F172A]">
              status === &quot;completed&quot;
            </div>
            <div className="font-mono text-[10.5px] text-[#065F46] mt-1">
              signersCompleted &gt;= 2
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
