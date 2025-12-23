import { ReactNode, MouseEvent, CSSProperties, forwardRef } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: (e?: MouseEvent<HTMLDivElement>) => void;
  onMouseEnter?: (e: MouseEvent<HTMLDivElement>) => void;
  onMouseLeave?: (e: MouseEvent<HTMLDivElement>) => void;
  onMouseMove?: (e: MouseEvent<HTMLDivElement>) => void;
  hover?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(({ 
  children, 
  className = '', 
  style,
  onClick, 
  onMouseEnter,
  onMouseLeave,
  onMouseMove,
  hover = false 
}, ref) => {
  return (
    <div
      ref={ref}
      className={`
        bg-white dark:bg-[#0A0A0A] shadow-sm border border-gray-200 dark:border-[#1A1A1A]
        ${hover ? 'hover:shadow-xl cursor-pointer dark:hover:shadow-2xl hover:scale-[1.02]' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        transition-all duration-300
        ${className}
      `}
      style={{
        borderRadius: style?.borderRadius ?? '18px',
        overflow: style?.overflow ?? 'hidden',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        ...style,
      }}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onMouseMove={onMouseMove}
    >
      {children}
    </div>
  );
});
