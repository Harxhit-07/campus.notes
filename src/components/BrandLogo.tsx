import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7047EB] via-[#3985FF] to-[#50D9D0] p-[1.5px] shadow-md shadow-[#7047EB]/20">
        <span className="flex h-full w-full items-center justify-center rounded-[10.5px] bg-[#10172A]">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="h-5 w-5"
            aria-hidden="true"
          >
            {/* Graduation Cap Top */}
            <path
              d="M16 5L4 11.2L16 17.4L28 11.2L16 5Z"
              stroke="#F8F9FC"
              strokeWidth="1.9"
              strokeLinejoin="round"
              fill="url(#ccCapGrad)"
              fillOpacity="0.28"
            />
            {/* Cap Body */}
            <path
              d="M9.5 14.3V20.5C9.5 22.3 12.4 24 16 24C19.6 24 22.5 22.3 22.5 20.5V14.3"
              stroke="#C8B6FF"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Digital Connectivity Nodes & Tassel Circuit */}
            <path
              d="M25.5 12.6V19.5"
              stroke="#50D9D0"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="25.5" cy="21.5" r="2.1" fill="#50D9D0" />
            <circle cx="16" cy="11.2" r="1.7" fill="#3985FF" />
            <path
              d="M16 11.2L22.5 14.3"
              stroke="#50D9D0"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeDasharray="1.5 2"
            />
            <defs>
              <linearGradient id="ccCapGrad" x1="4" y1="5" x2="28" y2="17.4" gradientUnits="userSpaceOnUse">
                <stop stopColor="#7047EB" />
                <stop offset="1" stopColor="#3985FF" />
              </linearGradient>
            </defs>
          </svg>
        </span>
      </span>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
          Campus Connect
        </span>
      )}
    </span>
  );
};
