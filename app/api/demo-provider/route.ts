import { NextRequest, NextResponse } from 'next/server';
import {
  buildDemoProviderApiResponse,
  findDemoEnvelope,
  getDemoEnvelopesByProvider,
} from '@/lib/demo-envelopes';
import type { ProviderId } from '@/lib/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const providerRaw = searchParams.get('provider');
  const envelopeId = searchParams.get('envelopeId')?.trim();

  if (providerRaw !== 'docusign' && providerRaw !== 'dropbox_sign') {
    return NextResponse.json(
      { error: 'Invalid provider. Expected "docusign" or "dropbox_sign".' },
      { status: 400 }
    );
  }

  const provider: ProviderId = providerRaw;

  if (!envelopeId) {
    return NextResponse.json({
      provider,
      envelopes: getDemoEnvelopesByProvider(provider),
    });
  }

  const found = findDemoEnvelope(provider, envelopeId);
  if (!found) {
    return NextResponse.json(
      { error: `Demo envelope "${envelopeId}" was not found for ${provider}.` },
      { status: 404 }
    );
  }

  return NextResponse.json(buildDemoProviderApiResponse(found));
}
