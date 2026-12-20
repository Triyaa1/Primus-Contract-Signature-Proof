'use client';

import { useId } from 'react';

export interface LogoProps {
  size?: number;
  showText?: boolean;
  variant?: 'light' | 'icon-badge';
  className?: string;
}

export function Logo({
  size = 40,
  showText = true,
  variant = 'light',
  className = '',
}: LogoProps) {
  const uid = useId().replace(/:/g, '');
  const strokeGradId = `primusDocGrad_${uid}`;
  const badgeGradId = `primusBadgeGrad_${uid}`;

  const isBadge = variant === 'icon-badge';

  return (
    <span
      className={`inline-flex items-center gap-3 select-none ${className}`}
      role="img"
      aria-label="Primus Contract Signature Proof"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={strokeGradId}
            x1="14"
            y1="8"
            x2="48"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#238560" />
            <stop offset="100%" stopColor="#0F3D2E" />
          </linearGradient>
          <linearGradient
            id={badgeGradId}
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#145A41" />
            <stop offset="100%" stopColor="#0F3D2E" />
          </linearGradient>
        </defs>

        {isBadge && (
          <rect
            width="64"
            height="64"
            rx="14"
            fill={`url(#${badgeGradId})`}
          />
        )}

        {/* Subtle zkTLS node dots */}
        <circle
          cx="12"
          cy="20"
          r="2.1"
          fill={isBadge ? '#8EC5B0' : '#1B6B4D'}
        />
        <circle
          cx="54"
          cy="20"
          r="2.1"
          fill={isBadge ? '#8EC5B0' : '#1B6B4D'}
        />
        <path
          d="M12 20H14M48 20H54"
          stroke={isBadge ? '#8EC5B0' : '#8EC5B0'}
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Contract document shape */}
        <path
          d="M18 8H38L48 18V52C48 54.2 46.2 56 44 56H18C15.8 56 14 54.2 14 52V12C14 9.8 15.8 8 18 8Z"
          fill="#F3FAF7"
          stroke={isBadge ? '#D1FAE5' : `url(#${strokeGradId})`}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Folded corner */}
        <path
          d="M38 8V18H48"
          stroke={isBadge ? '#1B6B4D' : `url(#${strokeGradId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={isBadge ? '#E6F4EE' : '#E6F4EE'}
        />

        {/* Abstract contract text lines */}
        <path
          d="M22 26H36"
          stroke="#8EC5B0"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M22 34H32"
          stroke="#8EC5B0"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Digital signature flourish */}
        <path
          d="M21 44C24 40 27 47 30 43C32.5 39.5 35 46 40 42"
          stroke="#145A41"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Verified check badge */}
        <circle
          cx="47"
          cy="44"
          r="10"
          fill="#1B6B4D"
          stroke={isBadge ? '#0F3D2E' : '#FFFFFF'}
          strokeWidth="2.5"
        />
        <path
          d="M42.5 44.2L45.6 47.2L51.5 40.8"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <span className="hidden sm:flex flex-col leading-none">
          <span className="font-display text-[17px] font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
            Primus <span className="text-[#1B6B4D]">Proof</span>
          </span>
          <span className="mt-1 text-[9.5px] font-semibold tracking-[0.14em] text-[#64748B] uppercase whitespace-nowrap">
            Contract Signature
          </span>
        </span>
      )}
    </span>
  );
}
