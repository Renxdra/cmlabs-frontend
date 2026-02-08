import { Loader2 } from 'lucide-react';

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

export default function Loading({
  size = 'md',
  text,
  className = '',
}: LoadingProps) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-2 ${className}`}>
      <Loader2 className={`${sizes[size]} animate-spin text-primary`} />
      {text && <p className="text-sm text-muted">{text}</p>}
    </div>
  );
}

interface LoadingSkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

export function LoadingSkeleton({
  className = '',
  variant = 'text',
  width,
  height,
}: LoadingSkeletonProps) {
  const variants = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  return (
    <div
      className={`bg-gray-200 animate-pulse ${variants[variant]} ${className}`}
      style={{
        width: width ?? '100%',
        height: height ?? (variant === 'text' ? '1rem' : '2.5rem'),
      }}
    />
  );
}

export function LoadingOverlay() {
  return (
    <div className="fixed inset-0 bg-white/80 flex items-center justify-center z-50">
      <Loading size="lg" />
    </div>
  );
}

export function LoadingCard() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 animate-pulse">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <LoadingSkeleton width={100} />
          <LoadingSkeleton width={80} height={24} />
        </div>
        <LoadingSkeleton variant="circular" width={40} height={40} />
      </div>
      <div className="mt-4 flex items-center gap-2">
        <LoadingSkeleton width={60} height={16} />
        <LoadingSkeleton width={40} height={16} />
      </div>
    </div>
  );
}
