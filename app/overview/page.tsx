import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  FileCode2,
  Lock,
  Server,
  ShieldCheck,
} from 'lucide-react';

const COMPARISON_ROWS = [
  {
    field: 'Contract PDF & Legal Clauses',
    traditional: 'Exposed in full',
    primus: 'Never fetched or shared',
    privatelyProtected: true,
  },
  {
    field: 'Pricing Terms & Indemnities',
    traditional: 'Visible to auditor',
    primus: 'Excluded by JSON parse path',
    privatelyProtected: true,
  },
  {
    field: 'Personal Signer Emails',
    traditional: 'Disclosed in audit trail',
    primus: 'Omitted from attestation',
    privatelyProtected: true,
  },
  {
    field: 'Provider API Access Token',
    traditional: 'Shared or delegated',
    primus: 'Redacted on server, never stored',
    privatelyProtected: true,
  },
  {
    field: 'Envelope Completion Status',
    traditional: 'Verified manually',
    primus: 'Cryptographically attested',
    privatelyProtected: false,
  },
  {
    field: 'Required Signer Count Met',
    traditional: 'Verified manually',
    primus: 'Predicate proven (e.g. >= 2)',
    privatelyProtected: false,
  },
  {
    field: 'Signed Completion Timestamp',
    traditional: 'Trust provider screenshot',
    primus: 'Attested from API response',
    privatelyProtected: false,
  },
  {
    field: 'Document SHA-256 Digest',
    traditional: 'Re-hash shared PDF file',
    primus: 'Matched without file transfer',
    privatelyProtected: false,
  },
];

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Fetch envelope metadata',
    body: 'Connect to DocuSign or Dropbox Sign using a server-side request, or run immediately against deterministic sandbox envelopes. Your API token never touches the proof artifact.',
  },
  {
    number: '02',
    title: 'Generate zkTLS attestation',
    body: 'Isolate only the requested JSON path—such as $.status, $.recipients.signers, or $.completedDateTime—and produce a signed attestation binding the claim to the provider response.',
  },
  {
    number: '03',
    title: 'Share & independently verify',
    body: 'Send auditors a single verification link or JSON proof bundle. Anyone can check the digest, signature, claim result, and credential redaction without accessing your account.',
  },
];

const PROVIDERS = [
  {
    name: 'DocuSign',
    endpoint: 'GET /restapi/v2.1/accounts/{accountId}/envelopes/{envelopeId}',
    paths: ['$.status', '$.recipients.signers', '$.completedDateTime', '$.envelopeDocuments[0].documentHash'],
    description:
      'Attests envelope completion, recipient signing counts, completion timestamps, and attached document hashes across DocuSign demo and regional production hosts.',
  },
  {
    name: 'Dropbox Sign',
    endpoint: 'GET /v3/signature_request/{signature_request_id}',
    paths: [
      '$.signature_request.is_complete',
      '$.signature_request.signatures',
      '$.signature_request.signatures[0].signed_at',
      '$.signature_request.metadata.document_hash',
    ],
    description:
      'Verifies HelloSign / Dropbox Sign signature requests over HTTPS with strict host allowlisting and zero exposure of API keys or full documents.',
  },
];

export default function OverviewPage() {
  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-14">
      {/* Page Hero Card */}
      <section className="relative overflow-hidden bg-white border border-[#E2E8F0] rounded-[24px] p-8 sm:p-10 lg:p-12 shadow-card">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-hero-dots opacity-50 pointer-events-none"
        />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46] mb-5">
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
            Architecture Overview
          </div>
          <h1
            className="font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-tight leading-[1.08] text-[#0F172A]"
            style={{ textWrap: 'balance' }}
          >
            Selective disclosure for executed legal agreements.
          </h1>
          <p className="mt-4 text-base text-[#64748B] leading-relaxed max-w-[62ch]">
            Proving a contract was legally signed usually forces you to forward a full PDF
            or grant direct access to your e-signature portal. Primus zkTLS proves only the
            signature facts auditors need.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <Link
              href="/create"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] hover:-translate-y-0.5 transition-all duration-150 shadow-cta whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
            >
              Create Signature Proof
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </Link>
            <Link
              href="/verify"
              className="inline-flex items-center justify-center px-5 py-3 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] hover:border-[#CBD5E1] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46]"
            >
              Open Verifier
            </Link>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-8 border-t border-[#E2E8F0] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              0 bytes
            </div>
            <div className="text-[13px] text-[#64748B] mt-1">
              Contract text exposed in proofs
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              2 APIs
            </div>
            <div className="text-[13px] text-[#64748B] mt-1">
              DocuSign &amp; Dropbox Sign supported
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              4 claims
            </div>
            <div className="text-[13px] text-[#64748B] mt-1">
              Status, signers, timestamp, hash
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              100%
            </div>
            <div className="text-[13px] text-[#64748B] mt-1">
              Bearer tokens stripped server-side
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step How It Works Timeline */}
      <section>
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            How it works
          </h2>
          <p className="mt-2 text-[15px] text-[#64748B] leading-relaxed">
            Three concise stages from e-signature API response to shareable, independently
            auditable cryptographic proof.
          </p>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-11 left-[12%] right-[12%] h-[1px] bg-[#E2E8F0]"
          />
          {WORKFLOW_STEPS.map((step) => (
            <div
              key={step.number}
              className="relative bg-white border border-[#E2E8F0] rounded-[20px] p-7 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#065F46] text-white font-mono text-xs font-semibold tabular-nums mb-5 shadow-[0_4px_12px_-3px_rgba(6,95,70,0.45)]">
                {step.number}
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                {step.title}
              </h3>
              <p className="mt-2.5 text-sm text-[#64748B] leading-relaxed">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Providers Cards */}
      <section>
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            Supported e-signature providers
          </h2>
          <p className="mt-2 text-[15px] text-[#64748B] leading-relaxed">
            Every live outbound request is validated against an explicit HTTPS host
            allowlist to prevent unauthorized redirects or credential leakage.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {PROVIDERS.map((provider) => (
            <div
              key={provider.name}
              className="bg-white border border-[#E2E8F0] rounded-[20px] p-7 shadow-card flex flex-col"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center">
                    <Server className="w-5 h-5 text-[#065F46]" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                      {provider.name}
                    </h3>
                    <p className="text-xs text-[#64748B]">REST API · Read-only GET</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-medium text-[#475569]">
                  HTTPS Allowlisted
                </span>
              </div>

              <p className="text-sm text-[#64748B] leading-relaxed">
                {provider.description}
              </p>

              <div className="mt-5 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[11.5px] text-[#0F172A] break-all">
                {provider.endpoint}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {provider.paths.map((p) => (
                  <span
                    key={p}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[11px] font-mono text-[#475569]"
                  >
                    <FileCode2 className="w-3 h-3 text-[#065F46]" strokeWidth={1.75} />
                    {p}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy Comparison Table */}
      <section>
        <div className="max-w-2xl mb-6">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            What stays private vs. what gets attested
          </h2>
          <p className="mt-2 text-[15px] text-[#64748B] leading-relaxed">
            Compare traditional PDF forwarding against selective zkTLS disclosure.
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-[20px] shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th className="py-3.5 px-6 text-xs font-semibold text-[#475569]">
                    Envelope Attribute
                  </th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-[#475569]">
                    Traditional PDF / Account Share
                  </th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-[#065F46]">
                    Primus Signature Proof
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.field}
                    className="hover:bg-[#F8FAFC] transition-colors duration-150"
                  >
                    <td className="py-3.5 px-6 font-medium text-[#0F172A]">
                      {row.field}
                    </td>
                    <td className="py-3.5 px-6 text-[#64748B]">
                      {row.traditional}
                    </td>
                    <td className="py-3.5 px-6">
                      <span className="inline-flex items-center gap-2 text-[#0F172A] font-medium">
                        {row.privatelyProtected ? (
                          <Lock
                            className="w-3.5 h-3.5 text-[#64748B] shrink-0"
                            strokeWidth={1.85}
                          />
                        ) : (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#065F46] shrink-0"
                            strokeWidth={2}
                          />
                        )}
                        <span>{row.primus}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Final CTA Card */}
      <section className="relative overflow-hidden bg-white border border-[#E2E8F0] rounded-[24px] p-8 sm:p-10 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div
          aria-hidden="true"
          className="absolute -right-12 -bottom-16 w-64 h-64 rounded-full bg-[#ECFDF5] blur-3xl pointer-events-none"
        />
        <div className="relative z-10 max-w-xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A]">
            Ready to attest an executed agreement?
          </h2>
          <p className="mt-2 text-[15px] text-[#64748B] leading-relaxed">
            Run instantly with pre-loaded DocuSign and Dropbox Sign mock envelopes or
            connect live credentials securely on the server.
          </p>
        </div>
        <Link
          href="/create"
          className="relative z-10 inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] hover:-translate-y-0.5 transition-all duration-150 shadow-cta whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
        >
          Create Signature Proof
          <ArrowRight className="w-4 h-4" strokeWidth={2} />
        </Link>
      </section>
    </div>
  );
}
