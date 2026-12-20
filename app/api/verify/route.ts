import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { lookupProofByHash, verifyProofRecord } from '@/lib/primus-server';
import type { ProofRecord } from '@/lib/types';

const verifySchema = z.union([
  z.object({
    proofHash: z
      .string()
      .trim()
      .min(10, 'Provide a valid proof hash.')
      .max(128),
  }),
  z.object({
    proof: z.record(z.string(), z.unknown()),
  }),
]);

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Provide either a valid proof JSON object or a proof hash string.' },
      { status: 400 }
    );
  }

  if ('proofHash' in parsed.data) {
    const found = lookupProofByHash(parsed.data.proofHash);
    if (!found) {
      return NextResponse.json(
        {
          error:
            'No proof matching that hash was found in the active server session cache. Paste the full Proof JSON or open a share link with the embedded proof payload.',
        },
        { status: 404 }
      );
    }
    const result = await verifyProofRecord(found);
    return NextResponse.json(result);
  }

  const result = await verifyProofRecord(parsed.data.proof as unknown as ProofRecord);
  return NextResponse.json(result);
}
