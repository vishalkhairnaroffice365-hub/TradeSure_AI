import React from 'react';
import { cn } from '@/lib/formatters';

interface TradeSureLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

/**
 * Original geometric mark representing two matched trade ledgers joined by an evidence seal.
 */
export const TradeSureLogo: React.FC<TradeSureLogoProps> = ({
  variant = 'dark',
  compact = false,
  className,
}) => {
  const textColor = variant === 'light' ? 'text-white' : 'text-navy-800';
  const subColor = variant === 'light' ? 'text-slate-300' : 'text-mutedText';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="5"
          fill={variant === 'light' ? '#17243A' : '#111C2E'}
          stroke="#0F766E"
          strokeWidth="1.5"
        />
        <path
          d="M7 9.5H15.5M7 14H12.5M7 18.5H15.5"
          stroke="#CBD5E1"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M15.5 14.5L18.2 17.2L22.5 11.5"
          stroke="#14B8A6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div className={cn('text-sm font-semibold tracking-tight', textColor)}>
            TradeSure <span className="text-teal-500">AI</span>
          </div>
          <div className={cn('text-[10px] font-medium uppercase tracking-wider', subColor)}>
            Post-Trade Control
          </div>
        </div>
      )}
    </div>
  );
};
