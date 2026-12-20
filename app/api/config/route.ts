import { NextResponse } from 'next/server';
import { hasLivePrimusCredentials, getSandboxSigner } from '@/lib/primus-server';

export async function GET() {
  const signer = getSandboxSigner();
  return NextResponse.json({
    livePrimusConfigured: hasLivePrimusCredentials(),
    sandboxSignerPublicKey: signer.publicKeyHex,
    supportedProviders: ['docusign', 'dropbox_sign'],
  });
}
