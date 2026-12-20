import type { DemoEnvelope, ProviderId } from './types';

export const DEMO_ENVELOPES: DemoEnvelope[] = [
  {
    id: 'env_8f3a1c2d-94e1-4a7b-b102-92c1d4f0a81b',
    provider: 'docusign',
    title: 'Master Services Agreement — Northstar Logistics',
    scenario: 'Completed by 2 of 2 signers',
    status: 'completed',
    signersRequired: 2,
    signersCompleted: 2,
    signedAt: '2026-11-18T16:42:19Z',
    documentHash: 'sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    signers: [
      { role: 'Client Authorized Signatory', status: 'completed', signedAt: '2026-11-17T11:04:51Z' },
      { role: 'Vendor General Counsel', status: 'completed', signedAt: '2026-11-18T16:42:19Z' },
    ],
  },
  {
    id: 'env_3d19e70a-65b2-49d8-8f44-01a2e55d6c10',
    provider: 'docusign',
    title: 'Series B Closing Consent — Alder Ventures',
    scenario: 'Completed by 3 of 3 signers',
    status: 'completed',
    signersRequired: 3,
    signersCompleted: 3,
    signedAt: '2026-12-03T09:15:44Z',
    documentHash: 'sha256:4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    signers: [
      { role: 'Chief Executive Officer', status: 'completed', signedAt: '2026-12-02T14:20:03Z' },
      { role: 'Lead Investor Partner', status: 'completed', signedAt: '2026-12-02T19:08:11Z' },
      { role: 'Corporate Secretary', status: 'completed', signedAt: '2026-12-03T09:15:44Z' },
    ],
  },
  {
    id: 'env_5b04a2c8-11f9-4e6a-a883-77c0f1b2e914',
    provider: 'docusign',
    title: 'Mutual Non-Disclosure Agreement — Kestrel Robotics',
    scenario: 'Pending second signature (1 of 2)',
    status: 'sent',
    signersRequired: 2,
    signersCompleted: 1,
    signedAt: null,
    documentHash: 'sha256:ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    signers: [
      { role: 'Receiving Party', status: 'completed', signedAt: '2026-12-14T13:28:40Z' },
      { role: 'Disclosing Party', status: 'sent', signedAt: null },
    ],
  },
  {
    id: 'req_4c91b8a2-7e30-411f-9a18-d88b03e7c204',
    provider: 'dropbox_sign',
    title: 'Commercial Lease Addendum — Harborview Properties',
    scenario: 'Completed by 2 of 2 signers',
    status: 'completed',
    signersRequired: 2,
    signersCompleted: 2,
    signedAt: '2026-12-09T18:05:33Z',
    documentHash: 'sha256:e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683',
    signers: [
      { role: 'Tenant Representative', status: 'completed', signedAt: '2026-12-08T15:11:02Z' },
      { role: 'Landlord Managing Member', status: 'completed', signedAt: '2026-12-09T18:05:33Z' },
    ],
  },
  {
    id: 'req_7a22d1f4-88c5-4b3e-9e12-55a4c19f0832',
    provider: 'dropbox_sign',
    title: 'Enterprise Data Processing Addendum — Meridian Health',
    scenario: 'Completed by 2 of 2 signers',
    status: 'completed',
    signersRequired: 2,
    signersCompleted: 2,
    signedAt: '2026-12-15T21:14:07Z',
    documentHash: 'sha256:2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3',
    signers: [
      { role: 'Data Protection Officer', status: 'completed', signedAt: '2026-12-15T10:33:19Z' },
      { role: 'VP of Security', status: 'completed', signedAt: '2026-12-15T21:14:07Z' },
    ],
  },
  {
    id: 'req_9d60f4e1-20a7-46c2-b775-11e8a34c6b29',
    provider: 'dropbox_sign',
    title: 'Consulting Retainer SOW — Finch Advisory',
    scenario: 'Pending signature (0 of 2)',
    status: 'sent',
    signersRequired: 2,
    signersCompleted: 0,
    signedAt: null,
    documentHash: 'sha256:6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b',
    signers: [
      { role: 'Client Sponsor', status: 'sent', signedAt: null },
      { role: 'Advisory Partner', status: 'sent', signedAt: null },
    ],
  },
];

export function getDemoEnvelopesByProvider(provider: ProviderId): DemoEnvelope[] {
  return DEMO_ENVELOPES.filter((env) => env.provider === provider);
}

export function findDemoEnvelope(provider: ProviderId, id: string): DemoEnvelope | undefined {
  const normalized = id.trim().toLowerCase();
  return DEMO_ENVELOPES.find(
    (env) => env.provider === provider && env.id.toLowerCase() === normalized
  );
}

export function buildDemoProviderApiResponse(envelope: DemoEnvelope): Record<string, unknown> {
  if (envelope.provider === 'docusign') {
    return {
      envelopeId: envelope.id,
      status: envelope.status,
      completedDateTime: envelope.signedAt,
      recipients: {
        signers: envelope.signers.map((signer, idx) => ({
          recipientId: String(idx + 1),
          roleName: signer.role,
          status: signer.status,
          signedDateTime: signer.signedAt,
        })),
      },
      envelopeDocuments: [
        {
          documentId: '1',
          name: 'Redacted Agreement Summary',
          documentHash: envelope.documentHash,
        },
      ],
    };
  }

  return {
    signature_request: {
      signature_request_id: envelope.id,
      is_complete: envelope.status === 'completed',
      status: envelope.status,
      signatures: envelope.signers.map((signer, idx) => ({
        signature_id: `sig_${idx + 1}`,
        signer_role: signer.role,
        status_code: signer.status === 'completed' ? 'signed' : 'awaiting_signature',
        signed_at: signer.signedAt,
      })),
      metadata: {
        document_hash: envelope.documentHash,
      },
    },
  };
}
