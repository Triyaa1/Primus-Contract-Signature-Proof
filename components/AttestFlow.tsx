'use client';

import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';

export interface AttestFlowProps {
  stages: string[];
  activeIndex: number;
  status: 'running' | 'success' | 'rejected' | 'error';
  message?: string;
}

export function AttestFlow({ stages, activeIndex, status, message }: AttestFlowProps) {
  const clampedProgress =
    status === 'success'
      ? 100
      : status === 'rejected' || status === 'error'
      ? Math.max(25, Math.round(((activeIndex + 1) / stages.length) * 100))
      : Math.max(12, Math.round(((activeIndex + 0.5) / stages.length) * 100));

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-card">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-sm font-semibold text-[#0F172A]">
            Attestation Pipeline
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {status === 'running'
              ? stages[Math.min(activeIndex, stages.length - 1)] ?? 'Processing…'
              : message ??
                (status === 'success'
                  ? 'Attestation generated and verified cleanly.'
                  : 'Attestation completed with unsatisfied claim or error.')}
          </p>
        </div>
        {status === 'running' ? (
          <Loader2 className="w-5 h-5 text-[#065F46] animate-spin shrink-0" strokeWidth={2} />
        ) : status === 'success' ? (
          <CheckCircle2 className="w-5 h-5 text-[#065F46] shrink-0" strokeWidth={2} />
        ) : (
          <AlertTriangle
            className={`w-5 h-5 shrink-0 ${
              status === 'error' ? 'text-red-600' : 'text-amber-600'
            }`}
            strokeWidth={2}
          />
        )}
      </div>

      {/* Horizontal Stepper */}
      <div className="relative">
        {/* Background track */}
        <div className="hidden sm:block absolute top-[15px] left-[24px] right-[24px] h-[2px] bg-[#E2E8F0]" />
        {/* Animated emerald progress track */}
        <motion.div
          className={`hidden sm:block absolute top-[15px] left-[24px] h-[2px] origin-left ${
            status === 'error'
              ? 'bg-red-500'
              : status === 'rejected'
              ? 'bg-amber-500'
              : 'bg-[#065F46]'
          }`}
          initial={{ width: '0%' }}
          animate={{ width: `calc(${clampedProgress}% - 12px)` }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        />

        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stages.map((label, idx) => {
            const isComplete =
              status === 'success' || activeIndex > idx;
            const isCurrent = status === 'running' && activeIndex === idx;
            const isFailed =
              (status === 'rejected' || status === 'error') && idx === stages.length - 1;

            return (
              <div key={label} className="flex sm:flex-col items-center sm:items-center gap-2.5 sm:text-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-semibold border transition-colors duration-200 shrink-0 ${
                    isFailed
                      ? status === 'error'
                        ? 'bg-red-50 border-red-300 text-red-700'
                        : 'bg-amber-50 border-amber-300 text-amber-700'
                      : isComplete
                      ? 'bg-[#065F46] border-[#065F46] text-white'
                      : isCurrent
                      ? 'bg-[#ECFDF5] border-[#065F46] text-[#065F46]'
                      : 'bg-white border-[#CBD5E1] text-[#64748B]'
                  }`}
                >
                  {isComplete ? (
                    <CheckCircle2 className="w-4 h-4" strokeWidth={2.2} />
                  ) : isCurrent ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.2} />
                  ) : isFailed ? (
                    <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.2} />
                  ) : (
                    idx + 1
                  )}
                </div>
                <span
                  className={`text-[11.5px] leading-tight font-medium ${
                    isComplete || isCurrent ? 'text-[#0F172A]' : 'text-[#64748B]'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
