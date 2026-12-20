'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileKey2,
  FileSignature,
  Hash,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { getDemoEnvelopesByProvider } from '@/lib/demo-envelopes';
import { getClaimExpression, redactEnvelopeId } from '@/lib/proof-crypto';
import { saveProofToStorage } from '@/lib/storage';
import {
  PROVIDER_META,
  type AttestationMode,
  type ClaimType,
  type ProofRecord,
  type ProviderId,
  type VerificationResult,
} from '@/lib/types';
import { AttestFlow } from '@/components/AttestFlow';
import { ProofResultCard } from '@/components/ProofResultCard';
import { VerificationBreakdown } from '@/components/VerificationBreakdown';
import { useToast } from '@/components/ToastProvider';

const CLAIM_OPTIONS: Array<{
  type: ClaimType;
  title: string;
  chip: string;
  icon: typeof CheckCircle2;
  description: string;
}> = [
  {
    type: 'status_completed',
    title: 'Envelope completed',
    chip: 'status === "completed"',
    icon: CheckCircle2,
    description: 'Proves the agreement reached final completed status at the provider.',
  },
  {
    type: 'signers_completed',
    title: 'Minimum signers met',
    chip: 'signersCompleted >= N',
    icon: Users,
    description: 'Proves at least N required parties completed their signatures.',
  },
  {
    type: 'signed_at_exists',
    title: 'Timestamp present',
    chip: 'signedAt exists',
    icon: CalendarClock,
    description: 'Proves the provider recorded a finalized signing timestamp.',
  },
  {
    type: 'document_hash_match',
    title: 'Document hash matches',
    chip: 'documentHash === expected',
    icon: Hash,
    description: 'Proves the document SHA-256 digest matches your expected hash.',
  },
];

const ATTESTATION_STAGES = [
  'Connect API',
  'Extract Path',
  'zkTLS Attest',
  'Verify Proof',
];

export default function CreateProofPage() {
  const { showToast } = useToast();
  const [provider, setProvider] = useState<ProviderId>('docusign');
  const [mode, setMode] = useState<AttestationMode>('sandbox');
  const [liveConfigured, setLiveConfigured] = useState(false);

  const demoList = getDemoEnvelopesByProvider(provider);
  const [envelopeId, setEnvelopeId] = useState(demoList[0]?.id ?? '');
  const [claimType, setClaimType] = useState<ClaimType>('status_completed');
  const [minSigners, setMinSigners] = useState(2);
  const [expectedHash, setExpectedHash] = useState(demoList[0]?.documentHash ?? '');

  const [showCreds, setShowCreds] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [accessToken, setAccessToken] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [flowStatus, setFlowStatus] = useState<'idle' | 'running' | 'success' | 'rejected' | 'error'>('idle');
  const [stageIndex, setStageIndex] = useState(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultProof, setResultProof] = useState<ProofRecord | null>(null);
  const [resultVerification, setResultVerification] = useState<VerificationResult | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.livePrimusConfigured === 'boolean') {
          setLiveConfigured(data.livePrimusConfigured);
        }
      })
      .catch(() => {
        // Ignore config check error, default to sandbox
      });
    return () => {
      active = false;
    };
  }, []);

  function handleProviderChange(next: ProviderId) {
    setProvider(next);
    const nextDemos = getDemoEnvelopesByProvider(next);
    if (mode === 'sandbox' && nextDemos[0]) {
      setEnvelopeId(nextDemos[0].id);
      setExpectedHash(nextDemos[0].documentHash);
    } else {
      setEnvelopeId('');
    }
    setErrorMsg(null);
    setFlowStatus('idle');
    setResultProof(null);
    setResultVerification(null);
  }

  function handleModeChange(next: AttestationMode) {
    setMode(next);
    if (next === 'live') {
      setShowCreds(true);
    } else if (demoList[0]) {
      setEnvelopeId(demoList[0].id);
      setExpectedHash(demoList[0].documentHash);
    }
    setErrorMsg(null);
    setFlowStatus('idle');
  }

  function handleSelectDemo(id: string) {
    const chosen = demoList.find((item) => item.id === id);
    if (!chosen) return;
    setEnvelopeId(chosen.id);
    setExpectedHash(chosen.documentHash);
    setErrorMsg(null);
    setFlowStatus('idle');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResultProof(null);
    setResultVerification(null);

    if (!envelopeId.trim()) {
      setErrorMsg(`Please enter a ${PROVIDER_META[provider].idLabel}.`);
      return;
    }

    if (mode === 'live' && !accessToken.trim()) {
      setShowCreds(true);
      setErrorMsg('Please provide your API access token for Live Provider API mode.');
      return;
    }

    if (claimType === 'document_hash_match' && !expectedHash.trim()) {
      setErrorMsg('Please enter the expected document SHA-256 hash.');
      return;
    }

    setIsSubmitting(true);
    setFlowStatus('running');
    setStageIndex(0);

    const stageTimer = setInterval(() => {
      setStageIndex((prev) => (prev < 2 ? prev + 1 : prev));
    }, 280);

    try {
      const response = await fetch('/api/attest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          mode,
          envelopeId: envelopeId.trim(),
          accountId: accountId.trim() || undefined,
          accessToken: mode === 'live' ? accessToken.trim() : undefined,
          claimType,
          minSigners: claimType === 'signers_completed' ? minSigners : undefined,
          expectedHash: claimType === 'document_hash_match' ? expectedHash.trim() : undefined,
        }),
      });

      clearInterval(stageTimer);
      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(data.error ?? 'Attestation request failed.');
        setFlowStatus('error');
        showToast(data.error ?? 'Attestation request failed.', 'error');
        return;
      }

      setStageIndex(3);
      await new Promise((resolve) => setTimeout(resolve, 260));

      const proof = data.proof as ProofRecord;
      const verification = data.verification as VerificationResult;

      setResultProof(proof);
      setResultVerification(verification);
      saveProofToStorage(proof);

      if (proof.status === 'verified') {
        setFlowStatus('success');
        showToast('Signature proof attested and verified.');
      } else {
        setFlowStatus('rejected');
        showToast('Claim was not satisfied by the envelope response.', 'error');
      }

      if (mode === 'live') {
        setAccessToken('');
      }
    } catch {
      clearInterval(stageTimer);
      setErrorMsg('Unable to reach the attestation API. Please try again.');
      setFlowStatus('error');
      showToast('Network error while generating attestation.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  const providerMeta = PROVIDER_META[provider];
  const activeParsePath = providerMeta.parsePaths[claimType];
  const activeClaimPreview = getClaimExpression(claimType, {
    minSigners,
    expectedHash,
  });
  const selectedDemo =
    mode === 'sandbox' ? demoList.find((env) => env.id === envelopeId) : undefined;

  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
          Create Signature Proof
        </h1>
        <p className="mt-2 text-[15px] text-[#64748B] leading-relaxed">
          Select an e-signature provider and scope the exact claim you need to prove.
          Credentials remain strictly server-side and are stripped from every proof.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Proof Builder Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-[24px] p-6 shadow-card space-y-6"
        >
          {/* Segmented Provider Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-2">
              E-Signature Provider
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0]">
              {(['docusign', 'dropbox_sign'] as ProviderId[]).map((id) => {
                const active = provider === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleProviderChange(id)}
                    className={`py-2 px-3 text-sm font-medium rounded-lg transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                      active
                        ? 'bg-white text-[#065F46] shadow-xs'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {PROVIDER_META[id].shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Execution Mode */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#475569]">
                Execution Mode
              </label>
              <span className="text-[11px] font-medium text-[#64748B]">
                {liveConfigured ? 'Live keys detected' : 'Mock mode active'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => handleModeChange('sandbox')}
                className={`py-2 px-3 text-xs font-medium rounded-lg transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                  mode === 'sandbox'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Mock Sandbox
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('live')}
                className={`py-2 px-3 text-xs font-medium rounded-lg transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                  mode === 'live'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Live Provider API
              </button>
            </div>
          </div>

          {/* Sample Envelope Picker */}
          {mode === 'sandbox' && (
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-2">
                Sample {providerMeta.shortName} Envelopes
              </label>
              <div className="space-y-2">
                {demoList.map((env) => {
                  const selected = env.id === envelopeId;
                  return (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => handleSelectDemo(env.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                        selected
                          ? 'border-[#065F46] bg-[#ECFDF5]/60'
                          : 'border-[#E2E8F0] hover:bg-[#F8FAFC] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <div className="text-[13px] font-medium text-[#0F172A] truncate">
                        {env.title}
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5 flex items-center gap-1.5">
                        <span
                          className={
                            env.status === 'completed'
                              ? 'text-[#065F46] font-semibold'
                              : 'text-amber-700 font-semibold'
                          }
                        >
                          {env.status === 'completed' ? 'Completed' : 'Pending'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{env.scenario}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Envelope ID input with icon */}
          <div>
            <label
              htmlFor="envelopeId"
              className="block text-xs font-semibold text-[#475569] mb-1.5"
            >
              {providerMeta.idLabel}
            </label>
            <div className="relative">
              <FileSignature
                className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                id="envelopeId"
                type="text"
                value={envelopeId}
                onChange={(e) => setEnvelopeId(e.target.value)}
                placeholder={providerMeta.idPlaceholder}
                autoComplete="off"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46] focus:border-transparent"
              />
            </div>
          </div>

          {/* Claim Builder Chips */}
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-2">
              Claim to Prove
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CLAIM_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = claimType === option.type;
                return (
                  <button
                    key={option.type}
                    type="button"
                    onClick={() => setClaimType(option.type)}
                    className={`text-left p-3 rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                      active
                        ? 'border-[#065F46] bg-[#ECFDF5]/60'
                        : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#065F46]' : 'text-[#94A3B8]'
                        }`}
                        strokeWidth={1.85}
                      />
                      <span className="text-[12.5px] font-semibold text-[#0F172A] leading-tight">
                        {option.title}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[10.5px] font-mono text-[#64748B] truncate">
                      {option.chip}
                    </div>
                  </button>
                );
              })}
            </div>

            {claimType === 'signers_completed' && (
              <div className="mt-3 flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <label htmlFor="minSigners" className="text-xs font-medium text-[#475569]">
                  Minimum completed signers
                </label>
                <input
                  id="minSigners"
                  type="number"
                  min={1}
                  max={25}
                  value={minSigners}
                  onChange={(e) => setMinSigners(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 px-2.5 py-1.5 text-sm font-mono tabular-nums text-right bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>
            )}

            {claimType === 'document_hash_match' && (
              <div className="mt-3 space-y-1.5">
                <label
                  htmlFor="expectedHash"
                  className="block text-xs font-medium text-[#475569]"
                >
                  Expected Document SHA-256 Hash
                </label>
                <div className="relative">
                  <FileKey2
                    className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.75}
                  />
                  <input
                    id="expectedHash"
                    type="text"
                    value={expectedHash}
                    onChange={(e) => setExpectedHash(e.target.value)}
                    placeholder="sha256:9f86d081..."
                    className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Optional Masked Credentials */}
          <div className="border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setShowCreds((prev) => !prev)}
              className="w-full flex items-center justify-between text-xs font-semibold text-[#475569] hover:text-[#0F172A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] rounded-sm"
            >
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#065F46]" strokeWidth={1.85} />
                Provider Credentials ({mode === 'live' ? 'Required' : 'Optional'})
              </span>
              {showCreds ? (
                <ChevronUp className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>

            {showCreds && (
              <div className="mt-3 space-y-3">
                {provider === 'docusign' && (
                  <div>
                    <label htmlFor="accountId" className="block text-xs text-[#475569] mb-1">
                      DocuSign Account ID
                    </label>
                    <input
                      id="accountId"
                      type="text"
                      value={accountId}
                      onChange={(e) => setAccountId(e.target.value)}
                      placeholder="e.g. 72b4e119-..."
                      autoComplete="off"
                      className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="accessToken" className="block text-xs text-[#475569] mb-1">
                    {provider === 'docusign' ? 'OAuth Bearer Token' : 'Dropbox Sign API Key'}
                  </label>
                  <input
                    id="accessToken"
                    type="password"
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder="••••••••••••••••"
                    autoComplete="off"
                    className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
                <p className="text-[11.5px] text-[#64748B] leading-relaxed">
                  Sent solely to the server-side attestation route for a single HTTPS
                  request, then discarded and never saved or returned.
                </p>
              </div>
            )}
          </div>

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
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:translate-y-0 disabled:cursor-not-allowed transition-all shadow-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                Fetching &amp; Attesting…
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" strokeWidth={2} />
                Fetch &amp; Attest
              </>
            )}
          </button>
        </form>

        {/* Right: Live Claim Summary / AttestFlow / Certificate Result */}
        <div className="lg:col-span-7 space-y-6">
          {flowStatus !== 'idle' && (
            <AttestFlow
              stages={ATTESTATION_STAGES}
              activeIndex={stageIndex}
              status={flowStatus}
              message={
                flowStatus === 'error'
                  ? errorMsg ?? undefined
                  : flowStatus === 'rejected'
                  ? resultProof?.failureReason
                  : undefined
              }
            />
          )}

          <AnimatePresence mode="wait">
            {resultProof ? (
              <motion.div
                key={resultProof.proofHash}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <ProofResultCard proof={resultProof} />
                {resultVerification && (
                  <VerificationBreakdown result={resultVerification} />
                )}
              </motion.div>
            ) : (
              <motion.div
                key="live-preview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white border border-[#E2E8F0] rounded-[24px] p-6 sm:p-8 shadow-card"
              >
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#E2E8F0]">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#0F172A]">
                      Live Claim Summary &amp; Proof Preview
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Updates automatically as you configure your attestation.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-medium text-[#475569]">
                    Draft
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <dt className="text-[11px] font-medium text-[#64748B]">Provider</dt>
                    <dd className="text-sm font-semibold text-[#0F172A] mt-1">
                      {providerMeta.name}
                    </dd>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <dt className="text-[11px] font-medium text-[#64748B]">
                      Redacted Identifier
                    </dt>
                    <dd className="text-sm font-mono font-medium text-[#0F172A] mt-1 tabular-nums">
                      {envelopeId.trim() ? redactEnvelopeId(envelopeId) : 'Not selected'}
                    </dd>
                  </div>
                  <div className="p-4 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0] sm:col-span-2">
                    <dt className="text-[11px] font-semibold text-[#065F46]">
                      Claim Expression to Attest
                    </dt>
                    <dd className="text-sm font-mono font-medium text-[#0F172A] mt-1 break-all">
                      {activeClaimPreview.expression}
                    </dd>
                    <div className="text-[11px] font-mono text-[#64748B] mt-1.5">
                      Parse path: {activeParsePath}
                    </div>
                  </div>
                </dl>

                {selectedDemo && (
                  <div className="mt-4 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#0F172A]">
                      {selectedDemo.title}
                    </span>
                    <span className="text-[#64748B]">{selectedDemo.scenario}</span>
                  </div>
                )}

                <div className="mt-6 pt-5 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-[#065F46] shrink-0 mt-0.5"
                      strokeWidth={2}
                    />
                    <div>
                      <div className="font-semibold text-[#0F172A]">Included in Proof</div>
                      <p className="text-[#64748B] mt-0.5 leading-relaxed">
                        Provider host, redacted ID, claim result, timestamp, signature.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Lock
                      className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5"
                      strokeWidth={1.85}
                    />
                    <div>
                      <div className="font-semibold text-[#0F172A]">Redacted &amp; Private</div>
                      <p className="text-[#64748B] mt-0.5 leading-relaxed">
                        Contract PDF, clauses, signer emails, API tokens.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
