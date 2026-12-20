export type ProviderId = 'docusign' | 'dropbox_sign';

export type ClaimType =
  | 'status_completed'
  | 'signers_completed'
  | 'signed_at_exists'
  | 'document_hash_match';

export type AttestationMode = 'sandbox' | 'live';

export type ProofStatus = 'verified' | 'rejected';

export interface ClaimSpec {
  type: ClaimType;
  label: string;
  expression: string;
  parsePath: string;
  minSigners?: number;
  expectedHash?: string;
}

export interface DemoSignerSummary {
  role: string;
  status: 'completed' | 'sent' | 'declined';
  signedAt: string | null;
}

export interface DemoEnvelope {
  id: string;
  provider: ProviderId;
  title: string;
  scenario: string;
  status: 'completed' | 'sent' | 'declined';
  signersRequired: number;
  signersCompleted: number;
  signedAt: string | null;
  documentHash: string;
  signers: DemoSignerSummary[];
}

export interface AttestationNetworkRequest {
  url: string;
  header: string;
  method: 'GET' | 'POST';
  body: string;
}

export interface AttestationResponseResolve {
  keyName: string;
  parseType: 'json';
  parsePath: string;
}

export interface PrimusAttestationPayload {
  recipient: string;
  request: AttestationNetworkRequest;
  reponseResolve: AttestationResponseResolve[];
  data: string;
  attConditions: string;
  timestamp: number;
  additionParams: string;
  signatures: string[];
}

export interface ProofRecord {
  id: string;
  proofHash: string;
  provider: ProviderId;
  providerName: string;
  mode: AttestationMode;
  status: ProofStatus;
  envelopeIdRedacted: string;
  contractLabel: string;
  claimType: ClaimType;
  claimLabel: string;
  claimExpression: string;
  parsePath: string;
  extractedValue: string;
  claimSatisfied: boolean;
  signedAt: string | null;
  attestedAt: string;
  attestationDigest: string;
  signerPublicKey: string;
  signatureAlgorithm: 'primus-ecdsa-secp256k1' | 'ed25519-sandbox';
  attestation: PrimusAttestationPayload;
  failureReason?: string;
}

export interface VerificationCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface VerificationResult {
  valid: boolean;
  mode: AttestationMode | 'unknown';
  proofHash: string;
  verifiedAt: string;
  summary: string;
  checks: VerificationCheck[];
  proof?: ProofRecord;
}

export const PROVIDER_META: Record<
  ProviderId,
  {
    name: string;
    shortName: string;
    apiBase: string;
    idLabel: string;
    idPlaceholder: string;
    parsePaths: Record<ClaimType, string>;
  }
> = {
  docusign: {
    name: 'DocuSign',
    shortName: 'DocuSign',
    apiBase: 'https://demo.docusign.net/restapi/v2.1',
    idLabel: 'Envelope ID',
    idPlaceholder: 'env_8f3a1c2d-94e1-4a7b-b102-92c1d4f0a81b',
    parsePaths: {
      status_completed: '$.status',
      signers_completed: '$.recipients.signers',
      signed_at_exists: '$.completedDateTime',
      document_hash_match: '$.envelopeDocuments[0].documentHash',
    },
  },
  dropbox_sign: {
    name: 'Dropbox Sign (HelloSign)',
    shortName: 'Dropbox Sign',
    apiBase: 'https://api.hellosign.com/v3',
    idLabel: 'Signature Request ID',
    idPlaceholder: 'req_4c91b8a2-7e30-411f-9a18-d88b03e7c204',
    parsePaths: {
      status_completed: '$.signature_request.is_complete',
      signers_completed: '$.signature_request.signatures',
      signed_at_exists: '$.signature_request.signatures[0].signed_at',
      document_hash_match: '$.signature_request.metadata.document_hash',
    },
  },
};
