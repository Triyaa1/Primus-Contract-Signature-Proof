import Link from 'next/link';
import { Logo } from './Logo';

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white mt-auto">
      <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <Link href="/" className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] rounded-lg">
            <Logo size={34} showText={true} />
          </Link>
          <p className="text-[13px] text-[#64748B]">
            Private, verifiable contract signature proofs powered by Primus zkTLS.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-5 text-[13px] text-[#64748B]"
        >
          <Link href="/" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
            Start
          </Link>
          <Link href="/overview" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
            Overview
          </Link>
          <Link href="/create" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
            Create Proof
          </Link>
          <Link href="/verify" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
            Verify Proof
          </Link>
          <Link href="/audit" className="hover:text-[#0F172A] transition-colors whitespace-nowrap">
            Audit Log
          </Link>
        </nav>
      </div>
    </footer>
  );
}
