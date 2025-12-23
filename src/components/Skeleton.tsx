import { ReactNode } from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular' | 'card';
  width?: string | number;
  height?: string | number;
  children?: ReactNode;
}

export function Skeleton({ 
  className = '', 
  variant = 'rectangular',
  width,
  height,
  children 
}: SkeletonProps) {
  const baseClasses = 'animate-pulse bg-gray-300 dark:bg-gray-700';
  
  const variantClasses = {
    text: 'rounded-full',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
    card: 'rounded-xl',
  };

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      style={style}
    >
      {children || <>&nbsp;</>}
    </div>
  );
}

// Готовые варианты для частых случаев
export function SkeletonText({ 
  lines = 3, 
  className = '' 
}: { 
  lines?: number; 
  className?: string;
}) {
  return (
    <div className={className}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          height="0.5rem"
          className={`mb-2 ${i === lines - 1 ? 'w-3/4' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-[#0A0A0A] shadow-sm border border-gray-200 dark:border-[#1A1A1A] rounded-xl overflow-hidden">
      <Skeleton variant="rectangular" height="200px" className="w-full" />
      <div className="p-6">
        <Skeleton variant="text" height="1.5rem" width="60%" className="mb-4" />
        <SkeletonText lines={3} />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton variant="rectangular" height="2.5rem" className="flex-1" />
          <Skeleton variant="rectangular" height="2.5rem" className="flex-1" />
          <Skeleton variant="rectangular" height="2.5rem" className="flex-1" />
        </div>
      ))}
    </div>
  );
}







