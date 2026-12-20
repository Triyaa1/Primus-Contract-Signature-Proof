import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign as cryptoSign,
  verify as cryptoVerify,
  type KeyObject,
} from 'node:crypto';
import type {
  ClaimType,
  DemoEnvelope,
  PrimusAttestationPayload,
  ProofRecord,
  ProviderId,
  VerificationCheck,
  VerificationResult,
} from './types';
import { PROVIDER_META } from './types';
import {
  buildProviderEndpointUrl,
  containsSensitiveLeak,
  getClaimExpression,
  redactEnvelopeId,
} from './proof-crypto';

export interface NormalizedEnvelopeFacts {
  id: string;
  provider: ProviderId;
  title: string;
  status: string;
  signersCompleted: number;
  signersRequired: number;
  signedAt: string | null;
  documentHash: string | null;
}

const ALLOWED_LIVE_HOSTS = new Set([
  'demo.docusign.net',
  'na1.docusign.net',
  'na2.docusign.net',
  'na3.docusign.net',
  'na4.docusign.net',
  'eu.docusign.net',
  'api.hellosign.com',
]);

// Ephemeral server-side Ed25519 keypair for sandbox attestations (no hardcoded private keys).
// Persists on globalThis across Next.js route invocations in the same runtime process.
interface SignerKeys {
  privateKey: KeyObject;
  publicKey: KeyObject;
  publicKeyHex: string;
}

const globalForPrimus = globalThis as unknown as {
  __primusSandboxSigner?: SignerKeys;
  __primusProofStore?: Map<string, ProofRecord>;
};

export function getSandboxSigner(): SignerKeys {
  if (globalForPrimus.__primusSandboxSigner) {
    return globalForPrimus.__primusSandboxSigner;
  }
  const envSeed = process.env.PRIMUS_DEMO_SIGNER_KEY?.trim();
  let pair: { privateKey: KeyObject; publicKey: KeyObject };

  if (envSeed && /^[0-9a-fA-F]{64}$/.test(envSeed)) {
    // Wrap 32-byte seed into PKCS8 DER prefix for Ed25519 (RFC 8410)
    const pkcs8Prefix = Buffer.from('302e020100300506032b657004220420', 'hex');
    const seedBytes = Buffer.from(envSeed, 'hex');
    const privateKey = createPrivateKeyFromSeed(Buffer.concat([pkcs8Prefix, seedBytes]));
    const publicKey = createPublicKey(privateKey);
    pair = { privateKey, publicKey };
  } else {
    pair = generateKeyPairSync('ed25519');
  }

  const spki = pair.publicKey.export({ type: 'spki', format: 'der' }) as Buffer;
  const rawPubHex = '0x' + spki.subarray(-32).toString('hex');
  const keys: SignerKeys = {
    privateKey: pair.privateKey,
    publicKey: pair.publicKey,
    publicKeyHex: rawPubHex,
  };
  globalForPrimus.__primusSandboxSigner = keys;
  return keys;
}

function createPrivateKeyFromSeed(pkcs8Der: Buffer): KeyObject {
  return createPrivateKey({ key: pkcs8Der, format: 'der', type: 'pkcs8' });
}

export function getProofStore(): Map<string, ProofRecord> {
  if (!globalForPrimus.__primusProofStore) {
    globalForPrimus.__primusProofStore = new Map<string, ProofRecord>();
  }
  return globalForPrimus.__primusProofStore;
}

export function storeProofRecord(proof: ProofRecord): void {
  const store = getProofStore();
  if (store.size >= 200) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
  store.set(proof.proofHash, proof);
}

export function lookupProofByHash(hash: string): ProofRecord | undefined {
  return getProofStore().get(hash.trim());
}

export function hasLivePrimusCredentials(): boolean {
  return Boolean(process.env.PRIMUS_APP_ID?.trim() && process.env.PRIMUS_APP_SECRET?.trim());
}

export function validateSafeProviderUrl(urlString: string): URL {
  const parsed = new URL(urlString);
  if (parsed.protocol !== 'https:') {
    throw new Error('Provider API URL must use HTTPS.');
  }
  if (!ALLOWED_LIVE_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Disallowed provider host: ${parsed.hostname}`);
  }
  return parsed;
}

export function computeCanonicalAttestationDigest(att: PrimusAttestationPayload): string {
  const canonical = JSON.stringify({
    recipient: att.recipient,
    request: {
      url: att.request.url,
      header: att.request.header,
      method: att.request.method,
      body: att.request.body,
    },
    reponseResolve: att.reponseResolve.map((item) => ({
      keyName: item.keyName,
      parseType: item.parseType,
      parsePath: item.parsePath,
    })),
    data: att.data,
    attConditions: att.attConditions,
    timestamp: att.timestamp,
    additionParams: att.additionParams,
  });
  return '0x' + createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function computeProofHash(
  digest: string,
  signature: string,
  envelopeIdRedacted: string,
  claimType: ClaimType
): string {
  return (
    '0x' +
    createHash('sha256')
      .update(`${digest}:${signature}:${envelopeIdRedacted}:${claimType}`, 'utf8')
      .digest('hex')
  );
}

export function evaluateClaimAgainstFacts(
  claimType: ClaimType,
  facts: NormalizedEnvelopeFacts,
  opts: { minSigners?: number; expectedHash?: string }
): { satisfied: boolean; extractedValue: string; conditionJson: string } {
  switch (claimType) {
    case 'status_completed': {
      const satisfied = facts.status === 'completed';
      return {
        satisfied,
        extractedValue: facts.status,
        conditionJson: JSON.stringify([
          [{ field: 'status', op: '=', value: 'completed' }],
        ]),
      };
    }
    case 'signers_completed': {
      const required = Math.max(1, Math.min(25, Math.floor(opts.minSigners ?? 2)));
      const satisfied = facts.signersCompleted >= required;
      return {
        satisfied,
        extractedValue: `${facts.signersCompleted} of ${facts.signersRequired} signed`,
        conditionJson: JSON.stringify([
          [{ field: 'signersCompleted', op: '>=', value: String(required) }],
        ]),
      };
    }
    case 'signed_at_exists': {
      const satisfied = Boolean(facts.signedAt && facts.signedAt.trim().length > 0);
      return {
        satisfied,
        extractedValue: facts.signedAt ?? 'null',
        conditionJson: JSON.stringify([
          [{ field: 'signedAt', op: '!=', value: '' }],
        ]),
      };
    }
    case 'document_hash_match': {
      const expected = (opts.expectedHash ?? '').trim().toLowerCase();
      const actual = (facts.documentHash ?? '').trim().toLowerCase();
      const satisfied = Boolean(expected.length > 0 && actual === expected);
      return {
        satisfied,
        extractedValue: facts.documentHash ?? 'unavailable',
        conditionJson: JSON.stringify([
          [{ field: 'documentHash', op: '=', value: expected || 'expected' }],
        ]),
      };
    }
  }
}

export async function fetchLiveProviderEnvelope(params: {
  provider: ProviderId;
  envelopeId: string;
  accountId?: string;
  accessToken: string;
}): Promise<NormalizedEnvelopeFacts> {
  const endpointUrl = buildProviderEndpointUrl(
    params.provider,
    params.envelopeId,
    params.accountId
  );
  const safeUrl = validateSafeProviderUrl(endpointUrl);

  const authHeader =
    params.provider === 'docusign'
      ? `Bearer ${params.accessToken}`
      : `Basic ${Buffer.from(`${params.accessToken}:`).toString('base64')}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(safeUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: authHeader,
        Accept: 'application/json',
      },
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Provider API returned HTTP ${res.status}. Verify credentials and ID.`);
    }

    const body = (await res.json()) as Record<string, unknown>;

    if (params.provider === 'docusign') {
      const recipients = body.recipients as { signers?: Array<{ status?: string }> } | undefined;
      const signers = Array.isArray(recipients?.signers) ? recipients.signers : [];
      const completedCount = signers.filter(
        (s) => String(s?.status || '').toLowerCase() === 'completed'
      ).length;
      const docs = Array.isArray(body.envelopeDocuments)
        ? (body.envelopeDocuments as Array<{ documentHash?: string }>)
        : [];
      return {
        id: params.envelopeId,
        provider: 'docusign',
        title: typeof body.emailSubject === 'string' ? body.emailSubject.slice(0, 96) : 'DocuSign Envelope',
        status: String(body.status || 'unknown').toLowerCase(),
        signersCompleted: completedCount,
        signersRequired: signers.length || 1,
        signedAt: typeof body.completedDateTime === 'string' ? body.completedDateTime : null,
        documentHash: docs[0]?.documentHash ?? null,
      };
    }

    const sr = (body.signature_request ?? body) as Record<string, unknown>;
    const signatures = Array.isArray(sr.signatures)
      ? (sr.signatures as Array<{ status_code?: string; signed_at?: number | string | null }>)
      : [];
    const completedCount = signatures.filter(
      (s) => String(s?.status_code || '').toLowerCase() === 'signed'
    ).length;
    const isComplete = Boolean(sr.is_complete);
    const firstSignedAtRaw = signatures.find((s) => s.signed_at)?.signed_at ?? null;
    const signedAt =
      typeof firstSignedAtRaw === 'number'
        ? new Date(firstSignedAtRaw * 1000).toISOString()
        : typeof firstSignedAtRaw === 'string'
        ? firstSignedAtRaw
        : null;
    const meta = sr.metadata as { document_hash?: string } | undefined;

    return {
      id: params.envelopeId,
      provider: 'dropbox_sign',
      title: typeof sr.title === 'string' ? sr.title.slice(0, 96) : 'Dropbox Sign Request',
      status: isComplete ? 'completed' : 'sent',
      signersCompleted: completedCount,
      signersRequired: signatures.length || 1,
      signedAt,
      documentHash: meta?.document_hash ?? null,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export function normalizeDemoEnvelope(envelope: DemoEnvelope): NormalizedEnvelopeFacts {
  return {
    id: envelope.id,
    provider: envelope.provider,
    title: envelope.title,
    status: envelope.status,
    signersCompleted: envelope.signersCompleted,
    signersRequired: envelope.signersRequired,
    signedAt: envelope.signedAt,
    documentHash: envelope.documentHash,
  };
}

export async function generatePrimusAttestationProof(params: {
  provider: ProviderId;
  envelopeId: string;
  accountId?: string;
  accessToken?: string;
  claimType: ClaimType;
  minSigners?: number;
  expectedHash?: string;
  requestedLiveMode: boolean;
  facts: NormalizedEnvelopeFacts;
}): Promise<ProofRecord> {
  const providerMeta = PROVIDER_META[params.provider];
  const parsePath = providerMeta.parsePaths[params.claimType];
  const redactedId = redactEnvelopeId(params.envelopeId);
  const redactedUrl = buildProviderEndpointUrl(
    params.provider,
    redactedId,
    params.accountId ? 'redacted-account' : 'demo-account'
  );
  const claimMeta = getClaimExpression(params.claimType, {
    minSigners: params.minSigners,
    expectedHash: params.expectedHash,
  });

  const evaluation = evaluateClaimAgainstFacts(params.claimType, params.facts, {
    minSigners: params.minSigners,
    expectedHash: params.expectedHash,
  });

  const timestampMs = Date.now();
  const dataPayload = JSON.stringify({
    provider: params.provider,
    claimType: params.claimType,
    parsePath,
    extractedValue: evaluation.extractedValue,
    claimSatisfied: evaluation.satisfied,
    signedAt: params.facts.signedAt,
  });

  const additionParams = JSON.stringify({
    spec: 'primus-contract-signature-proof-v1',
    redacted: true,
    noContractBodyIncluded: true,
    providerHost: new URL(providerMeta.apiBase).hostname,
  });

  const canUseLiveSdk =
    params.requestedLiveMode && hasLivePrimusCredentials() && Boolean(params.accessToken);

  if (canUseLiveSdk) {
    try {
      const { PrimusCoreTLS } = await import('@primuslabs/zktls-core-sdk');
      const primus = new PrimusCoreTLS();
      await primus.init(
        process.env.PRIMUS_APP_ID!.trim(),
        process.env.PRIMUS_APP_SECRET!.trim()
      );

      const liveUrl = buildProviderEndpointUrl(
        params.provider,
        params.envelopeId,
        params.accountId
      );
      validateSafeProviderUrl(liveUrl);

      const requestParams = primus.generateRequestParams(
        {
          url: liveUrl,
          method: 'GET',
          header: {
            Authorization:
              params.provider === 'docusign'
                ? `Bearer ${params.accessToken}`
                : `Basic ${Buffer.from(`${params.accessToken}:`).toString('base64')}`,
          },
          body: '',
        },
        [
          {
            keyName: params.claimType,
            parseType: 'json',
            parsePath,
          },
        ]
      );
      requestParams.setAdditionParams(additionParams);
      const signedRequest = await primus.sign(requestParams.toJsonString());
      const result = await primus.startAttestation(signedRequest, { timeout: 60000 });
      const liveAttestation = result.attestation;
      const verified = primus.verifyAttestation(liveAttestation);
      await primus.close();

      // Strip sensitive live Authorization header and envelope ID before returning to client
      const sanitizedAttestation: PrimusAttestationPayload = {
        recipient: liveAttestation.recipient,
        request: {
          url: redactedUrl,
          header: 'Authorization: Bearer [REDACTED_BY_PRIMUS_ZKTLS]',
          method: 'GET',
          body: '',
        },
        reponseResolve: liveAttestation.reponseResolve.map(
          (r: { keyName: string; parsePath: string }) => ({
            keyName: r.keyName,
            parseType: 'json' as const,
            parsePath: r.parsePath,
          })
        ),
        data: liveAttestation.data,
        attConditions: liveAttestation.attConditions,
        timestamp: liveAttestation.timestamp,
        additionParams: liveAttestation.additionParams,
        signatures: liveAttestation.signatures,
      };

      const digest = computeCanonicalAttestationDigest(sanitizedAttestation);
      const proofHash = computeProofHash(
        digest,
        sanitizedAttestation.signatures[0] ?? '',
        redactedId,
        params.claimType
      );

      const proofRecord: ProofRecord = {
        id: `prf_${digest.slice(2, 14)}`,
        proofHash,
        provider: params.provider,
        providerName: providerMeta.shortName,
        mode: 'live',
        status: verified && evaluation.satisfied ? 'verified' : 'rejected',
        envelopeIdRedacted: redactedId,
        contractLabel: params.facts.title,
        claimType: params.claimType,
        claimLabel: claimMeta.label,
        claimExpression: claimMeta.expression,
        parsePath,
        extractedValue: evaluation.extractedValue,
        claimSatisfied: evaluation.satisfied,
        signedAt: params.facts.signedAt,
        attestedAt: new Date(timestampMs).toISOString(),
        attestationDigest: digest,
        signerPublicKey: process.env.PRIMUS_APP_ID!.trim(),
        signatureAlgorithm: 'primus-ecdsa-secp256k1',
        attestation: sanitizedAttestation,
        failureReason:
          !evaluation.satisfied
            ? `Claim "${claimMeta.expression}" evaluated to "${evaluation.extractedValue}".`
            : !verified
            ? 'Primus signature verification returned false.'
            : undefined,
      };
      storeProofRecord(proofRecord);
      return proofRecord;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Live Primus zkTLS attestation failed.';
      throw new Error(`Live zkTLS attestation unavailable: ${msg}`);
    }
  }

  // Sandbox Mode: constructs the authentic Primus Attestation structure and signs
  // the canonical SHA-256 digest with the server's Ed25519 signing key.
  const attestation: PrimusAttestationPayload = {
    recipient: '0x0000000000000000000000000000000000000000',
    request: {
      url: redactedUrl,
      header: 'Authorization: Bearer [REDACTED_BY_PRIMUS_ZKTLS]',
      method: 'GET',
      body: '',
    },
    reponseResolve: [
      {
        keyName: params.claimType,
        parseType: 'json',
        parsePath,
      },
    ],
    data: dataPayload,
    attConditions: evaluation.conditionJson,
    timestamp: timestampMs,
    additionParams,
    signatures: [],
  };

  const digest = computeCanonicalAttestationDigest(attestation);
  const signer = getSandboxSigner();
  const signatureBytes = cryptoSign(null, Buffer.from(digest, 'utf8'), signer.privateKey);
  const signatureHex = '0x' + signatureBytes.toString('hex');
  attestation.signatures = [signatureHex];

  const proofHash = computeProofHash(digest, signatureHex, redactedId, params.claimType);

  const proofRecord: ProofRecord = {
    id: `prf_${digest.slice(2, 14)}`,
    proofHash,
    provider: params.provider,
    providerName: providerMeta.shortName,
    mode: 'sandbox',
    status: evaluation.satisfied ? 'verified' : 'rejected',
    envelopeIdRedacted: redactedId,
    contractLabel: params.facts.title,
    claimType: params.claimType,
    claimLabel: claimMeta.label,
    claimExpression: claimMeta.expression,
    parsePath,
    extractedValue: evaluation.extractedValue,
    claimSatisfied: evaluation.satisfied,
    signedAt: params.facts.signedAt,
    attestedAt: new Date(timestampMs).toISOString(),
    attestationDigest: digest,
    signerPublicKey: signer.publicKeyHex,
    signatureAlgorithm: 'ed25519-sandbox',
    attestation,
    failureReason: evaluation.satisfied
      ? undefined
      : `Claim "${claimMeta.expression}" was not satisfied by provider response (${evaluation.extractedValue}).`,
  };

  storeProofRecord(proofRecord);
  return proofRecord;
}

export async function verifyProofRecord(proof: ProofRecord): Promise<VerificationResult> {
  const checks: VerificationCheck[] = [];
  const verifiedAt = new Date().toISOString();

  // 1. Structural schema integrity
  const hasCoreFields = Boolean(
    proof &&
      typeof proof.proofHash === 'string' &&
      proof.attestation &&
      typeof proof.attestation.data === 'string' &&
      Array.isArray(proof.attestation.signatures) &&
      proof.attestation.signatures.length > 0 &&
      proof.attestation.request &&
      Array.isArray(proof.attestation.reponseResolve)
  );
  checks.push({
    id: 'schema',
    label: 'Attestation Schema Integrity',
    passed: hasCoreFields,
    detail: hasCoreFields
      ? 'Contains recipient, redacted request, response resolver, conditions, and signature.'
      : 'Proof JSON is missing required Primus attestation fields.',
  });

  if (!hasCoreFields) {
    return {
      valid: false,
      mode: 'unknown',
      proofHash: typeof proof?.proofHash === 'string' ? proof.proofHash : '',
      verifiedAt,
      summary: 'Malformed proof bundle — missing required attestation fields.',
      checks,
    };
  }

  // 2. Canonical digest recomputation
  const recomputedDigest = computeCanonicalAttestationDigest(proof.attestation);
  const digestMatch = recomputedDigest.toLowerCase() === String(proof.attestationDigest || '').toLowerCase();
  checks.push({
    id: 'digest',
    label: 'Canonical Digest Match',
    passed: digestMatch,
    detail: digestMatch
      ? `SHA-256 digest matches ${recomputedDigest.slice(0, 18)}…`
      : 'Attestation payload was modified after signing (digest mismatch).',
  });

  // 3. Proof hash integrity
  const sig = proof.attestation.signatures[0] ?? '';
  const recomputedProofHash = computeProofHash(
    recomputedDigest,
    sig,
    proof.envelopeIdRedacted,
    proof.claimType
  );
  const proofHashMatch =
    recomputedProofHash.toLowerCase() === String(proof.proofHash || '').toLowerCase();
  checks.push({
    id: 'proof_hash',
    label: 'Proof Hash Binding',
    passed: proofHashMatch,
    detail: proofHashMatch
      ? 'Proof hash matches bound digest, signature, and claim metadata.'
      : 'Proof hash does not match the attestation contents.',
  });

  // 4. Cryptographic signature verification
  let sigValid = false;
  let sigDetail = '';
  if (proof.signatureAlgorithm === 'primus-ecdsa-secp256k1' && proof.mode === 'live') {
    try {
      const { PrimusCoreTLS } = await import('@primuslabs/zktls-core-sdk');
      const primus = new PrimusCoreTLS();
      sigValid = primus.verifyAttestation(proof.attestation as never);
      sigDetail = sigValid
        ? 'Verified against Primus attestor ECDSA public address.'
        : 'ECDSA signature recovery did not match the Primus attestor.';
    } catch (err) {
      sigValid = false;
      sigDetail = err instanceof Error ? err.message : 'Unable to invoke Primus verifyAttestation.';
    }
  } else {
    try {
      const rawPubHex = proof.signerPublicKey.replace(/^0x/, '');
      const rawSigHex = sig.replace(/^0x/, '');
      if (rawPubHex.length === 64 && rawSigHex.length === 128) {
        const spkiPrefix = Buffer.from('302a300506032b6570032100', 'hex');
        const pubKey = createPublicKey({
          key: Buffer.concat([spkiPrefix, Buffer.from(rawPubHex, 'hex')]),
          format: 'der',
          type: 'spki',
        });
        const expectedSigner = getSandboxSigner();
        const matchesServerKey =
          proof.signerPublicKey.toLowerCase() === expectedSigner.publicKeyHex.toLowerCase();
        const cryptoOk = cryptoVerify(
          null,
          Buffer.from(recomputedDigest, 'utf8'),
          pubKey,
          Buffer.from(rawSigHex, 'hex')
        );
        sigValid = cryptoOk;
        sigDetail = cryptoOk
          ? matchesServerKey
            ? 'Ed25519 signature verified against this server’s active sandbox attestor key.'
            : 'Ed25519 signature mathematically valid for the embedded attestor public key.'
          : 'Cryptographic signature verification failed — payload or signature was tampered with.';
      } else {
        sigValid = false;
        sigDetail = 'Invalid public key or signature byte length.';
      }
    } catch {
      sigValid = false;
      sigDetail = 'Unable to parse Ed25519 signature or public key.';
    }
  }
  checks.push({
    id: 'signature',
    label: 'Attestor Signature Verification',
    passed: sigValid,
    detail: sigDetail,
  });

  // 5. Claim evaluation consistency
  let claimCheckPassed = false;
  let claimDetail = '';
  try {
    const parsedData = JSON.parse(proof.attestation.data) as {
      claimSatisfied?: boolean;
      extractedValue?: string;
    };
    claimCheckPassed =
      parsedData.claimSatisfied === true &&
      proof.claimSatisfied === true &&
      String(parsedData.extractedValue ?? '') === String(proof.extractedValue ?? '');
    claimDetail = claimCheckPassed
      ? `Claim "${proof.claimExpression}" satisfied (value: ${parsedData.extractedValue}).`
      : `Claim "${proof.claimExpression}" was rejected or inconsistent (value: ${String(
          parsedData.extractedValue ?? 'unknown'
        )}).`;
  } catch {
    claimCheckPassed = false;
    claimDetail = 'Unable to parse attested claim payload JSON.';
  }
  checks.push({
    id: 'claim',
    label: 'Claim Predicate Satisfied',
    passed: claimCheckPassed,
    detail: claimDetail,
  });

  // 6. Privacy & credential redaction audit
  const serialized = JSON.stringify(proof.attestation);
  const leaked = containsSensitiveLeak(serialized);
  checks.push({
    id: 'redaction',
    label: 'Zero Secret & Credential Leakage',
    passed: !leaked,
    detail: !leaked
      ? 'No bearer tokens, private keys, or unredacted credentials found in proof bundle.'
      : 'Potential unredacted credential detected in attestation payload.',
  });

  const allValid = checks.every((c) => c.passed);

  return {
    valid: allValid,
    mode: proof.mode,
    proofHash: proof.proofHash,
    verifiedAt,
    summary: allValid
      ? `Proof is cryptographically valid and confirms "${proof.claimExpression}" on ${proof.providerName}.`
      : 'Verification failed. One or more integrity, signature, or claim checks did not pass.',
    checks,
    proof,
  };
}
