import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { findDemoEnvelope } from '@/lib/demo-envelopes';
import {
  fetchLiveProviderEnvelope,
  generatePrimusAttestationProof,
  normalizeDemoEnvelope,
  verifyProofRecord,
} from '@/lib/primus-server';

const attestRequestSchema = z.object({
  provider: z.enum(['docusign', 'dropbox_sign']),
  mode: z.enum(['sandbox', 'live']).default('sandbox'),
  envelopeId: z
    .string()
    .trim()
    .min(6, 'Envelope ID must be at least 6 characters.')
    .max(80, 'Envelope ID must be 80 characters or fewer.')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Envelope ID may only contain letters, numbers, hyphens, and underscores.'),
  accountId: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-zA-Z0-9_-]*$/, 'Account ID contains invalid characters.')
    .optional(),
  accessToken: z.string().trim().max(4096).optional(),
  claimType: z.enum([
    'status_completed',
    'signers_completed',
    'signed_at_exists',
    'document_hash_match',
  ]),
  minSigners: z.number().int().min(1).max(25).optional(),
  expectedHash: z.string().trim().max(128).optional(),
});

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = attestRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Invalid attestation request parameters.',
      },
      { status: 400 }
    );
  }

  const input = parsed.data;

  try {
    let facts;
    if (input.mode === 'live') {
      if (!input.accessToken) {
        return NextResponse.json(
          { error: 'An API access token is required for Live Provider API mode.' },
          { status: 400 }
        );
      }
      facts = await fetchLiveProviderEnvelope({
        provider: input.provider,
        envelopeId: input.envelopeId,
        accountId: input.accountId || undefined,
        accessToken: input.accessToken,
      });
    } else {
      const demo = findDemoEnvelope(input.provider, input.envelopeId);
      if (!demo) {
        return NextResponse.json(
          {
            error: `Envelope ID "${input.envelopeId}" was not found in the ${
              input.provider === 'docusign' ? 'DocuSign' : 'Dropbox Sign'
            } sandbox catalog. Select a sample envelope or switch to Live Provider API mode.`,
          },
          { status: 404 }
        );
      }
      facts = normalizeDemoEnvelope(demo);
    }

    const proof = await generatePrimusAttestationProof({
      provider: input.provider,
      envelopeId: input.envelopeId,
      accountId: input.accountId || undefined,
      accessToken: input.mode === 'live' ? input.accessToken : undefined,
      claimType: input.claimType,
      minSigners: input.minSigners,
      expectedHash: input.expectedHash,
      requestedLiveMode: input.mode === 'live',
      facts,
    });

    const verification = await verifyProofRecord(proof);

    return NextResponse.json({
      proof,
      verification,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to generate signature attestation.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
