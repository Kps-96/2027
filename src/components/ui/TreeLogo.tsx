import React from 'react';

/**
 * Brand mark: a plan's journey — seed → sprout → giant tree.
 * Used in the phone header, laptop sidebar, menu and loading screen.
 */
export const TreeLogo: React.FC<{ className?: string }> = ({ className = 'h-9 w-auto' }) => (
  <svg
    viewBox="0 0 72 48"
    className={className}
    role="img"
    aria-label="A seed growing into a tree — your 2027 plan"
    focusable="false"
  >
    {/* Ground line every stage grows from */}
    <path d="M4 42 H68" stroke="#9CA3AF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />

    {/* Stage 1: the seed */}
    <ellipse cx="11" cy="37.5" rx="4.6" ry="3.4" fill="#B45309" transform="rotate(-18 11 37.5)" />
    <path d="M11 40.5 C11 41.6 10.4 42.4 9.4 43" stroke="#92400E" strokeWidth="1.6" fill="none" strokeLinecap="round" />

    {/* Growth dots rising between the stages */}
    <circle cx="20.5" cy="34" r="1.6" fill="#9CA3AF" />
    <circle cx="42" cy="31" r="1.6" fill="#9CA3AF" />

    {/* Stage 2: the sprout */}
    <path d="M32 42 C32 36.5 31.4 33.5 31.4 30.5" stroke="#16A34A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <path d="M31.4 31.5 C26.2 31.5 23 28.4 22.8 24.2 C27.8 24.2 31 27.2 31.4 31.5 Z" fill="#22C55E" />
    <path d="M31.4 29.2 C36.4 29.2 39.4 26.2 39.6 22.2 C34.8 22.2 31.8 25 31.4 29.2 Z" fill="#4ADE80" />

    {/* Stage 3: the giant tree */}
    <path d="M56 42 C55.2 34.5 55.2 28.5 56 22.5" stroke="#92400E" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M56 29 C52.5 26.5 49.8 25 47.6 21.5" stroke="#92400E" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M56 26.5 C59.8 23.8 62.8 22.4 65.2 19" stroke="#92400E" strokeWidth="3" fill="none" strokeLinecap="round" />
    <circle cx="47.5" cy="19.5" r="6.8" fill="#22C55E" />
    <circle cx="64.5" cy="19.5" r="6.8" fill="#22C55E" />
    <circle cx="56" cy="13.5" r="9.2" fill="#16A34A" />
    {/* Amber fruit dots = streaks kept */}
    <circle cx="52" cy="11.5" r="1.7" fill="#F59E0B" />
    <circle cx="60.5" cy="15.5" r="1.7" fill="#F59E0B" />
    <circle cx="55.5" cy="19.5" r="1.5" fill="#FBBF24" />
  </svg>
);
