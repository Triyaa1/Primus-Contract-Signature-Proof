import type { Metadata } from 'next';
import { IBM_Plex_Mono, Plus_Jakarta_Sans, Public_Sans } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/AppShell';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-public-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Primus Contract Signature Proof — zkTLS Signature Verification',
  description:
    'Prove a contract was signed via DocuSign or Dropbox Sign without exposing the contract text, signer emails, or credentials, powered by Primus zkTLS.',
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
  },
  openGraph: {
    title: 'Primus Contract Signature Proof — zkTLS Signature Verification',
    description:
      'Prove a contract was signed via DocuSign or Dropbox Sign without exposing the contract text, signer emails, or credentials, powered by Primus zkTLS.',
    type: 'website',
    images: [{ url: '/logo.svg', width: 260, height: 64, alt: 'Primus Contract Signature Proof' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Primus Contract Signature Proof — zkTLS Signature Verification',
    description:
      'Prove a contract was signed via DocuSign or Dropbox Sign without exposing the contract text, signer emails, or credentials, powered by Primus zkTLS.',
    images: ['/logo.svg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${publicSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] text-[#0F172A]"
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
