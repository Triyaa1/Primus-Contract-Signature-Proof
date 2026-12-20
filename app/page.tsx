import Link from 'next/link';
import {
  ArrowRight,
  Lock,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { SignatureVisual } from '@/components/SignatureVisual';
import { Logo } from '@/components/Logo';

const START_FEATURES = [
  {
    icon: Lock,
    title: 'Private Contract',
    description:
      'Full contract PDFs, pricing schedules, indemnities, personal emails, and API tokens stay completely out of every generated proof.',
  },
  {
    icon: Server,
    title: 'Trusted E-Signature Source',
    description:
      'Fetches directly from DocuSign or Dropbox Sign over allowlisted HTTPS endpoints, scoped tightly to exact JSON response paths.',
  },
  {
    icon: Zap,
    title: 'Instant zkTLS Proof',
    description:
      'Produces a compact, shareable attestation bundle proving signature status, signer count, timestamp, or document hash in seconds.',
  },
];

export default function StartScreenPage() {
  return (
    <div className="w-full">
      {/* Hero with subtle grid background */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-hero-grid opacity-70 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/40 via-white/85 to-white pointer-events-none"
        />

        <div className="relative z-10 mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="mb-5">
                <Logo size={72} showText={false} />
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46] mb-5">
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
                Powered by Primus zkTLS
              </div>

              <h1
                className="font-display text-[clamp(2.25rem,4.2vw,3.5rem)] font-bold tracking-tight leading-[1.06] text-[#0F172A]"
                style={{ textWrap: 'balance' }}
              >
                Prove a contract was signed — without exposing the contract.
              </h1>

              <p className="mt-6 text-base sm:text-[17px] text-[#64748B] leading-relaxed max-w-[54ch]">
                Generate institutional-grade zkTLS proofs for DocuSign and Dropbox Sign
                envelopes. Independently verify completion status, signer counts, signed
                timestamps, or document hashes with zero confidential text disclosed.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/overview"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 shadow-cta whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
                >
                  Enter App
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </Link>

                <Link
                  href="/verify"
                  className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] hover:border-[#CBD5E1] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 shadow-xs whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46]"
                >
                  Verify Existing Proof
                </Link>
              </div>

              {/* Supported providers strip */}
              <div className="mt-10 pt-7 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#64748B]">
                <span className="font-medium text-[#475569]">Supported providers</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#065F46]" />
                  DocuSign
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#065F46]" />
                  Dropbox Sign
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <SignatureVisual />
            </div>
          </div>
        </div>
      </section>

      {/* Three Elevated Feature Cards */}
      <section className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {START_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group bg-white border border-[#E2E8F0] rounded-[20px] p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center mb-5 group-hover:bg-[#065F46] group-hover:border-[#065F46] transition-colors duration-200">
                  <Icon
                    className="w-5 h-5 text-[#065F46] group-hover:text-white transition-colors duration-200"
                    strokeWidth={1.75}
                  />
                </div>
                <h2 className="font-display text-[17px] font-semibold text-[#0F172A]">
                  {feature.title}
                </h2>
                <p className="mt-2.5 text-sm text-[#64748B] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
