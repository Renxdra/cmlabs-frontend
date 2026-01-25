'use client';

import { ComponentProps } from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function Toggle({
  checked,
  onChange,
  size = 'md',
  className = '',
}: ToggleProps) {
  const sizes = {
    sm: 'h-5 w-9',
    md: 'h-6 w-11',
    lg: 'h-7 w-14',
  };

  const knobSizes = {
    sm: 'h-4 w-4',
    md: 'h-4 w-4',
    lg: 'h-6 w-6',
  };

  const translateValues = {
    sm: 'translate-x-4',
    md: 'translate-x-5',
    lg: 'translate-x-7',
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`
        relative inline-flex items-center rounded-full transition-colors
        ${checked ? 'bg-primary' : 'bg-gray-200'}
        ${sizes[size]}
        ${className}
      `}
    >
      <span
        className={`
          inline-block transform rounded-full bg-white transition-transform
          ${knobSizes[size]}
          ${checked ? translateValues[size] : 'translate-x-0.5'}
        `}
      />
    </button>
  );
}
