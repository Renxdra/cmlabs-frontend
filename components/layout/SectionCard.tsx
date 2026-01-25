import { ReactNode } from 'react';

interface SectionCardProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  iconBg?: string;
  iconColor?: string;
  children: ReactNode;
  headerActions?: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export default function SectionCard({
  title,
  description,
  icon,
  iconBg = 'bg-primary/10',
  iconColor = 'text-primary',
  children,
  headerActions,
  className = '',
  noPadding = false,
}: SectionCardProps) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${className}`}>
      {(title || icon || headerActions) && (
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            {icon && (
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
                <span className={iconColor}>{icon}</span>
              </div>
            )}
            <div>
              {title && <h3 className="font-semibold">{title}</h3>}
              {description && <p className="text-sm text-muted">{description}</p>}
            </div>
          </div>
          {headerActions}
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </div>
  );
}

interface StatsGridProps {
  children: ReactNode;
  columns?: 2 | 3 | 4 | 5;
  className?: string;
}

export function StatsGrid({ children, columns = 4, className = '' }: StatsGridProps) {
  const gridCols = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    5: 'grid-cols-5',
  };

  return (
    <div className={`grid ${gridCols[columns]} gap-4 ${className}`}>
      {children}
    </div>
  );
}

interface ChartsGridProps {
  children: ReactNode;
  columns?: 2 | 3;
  className?: string;
}

export function ChartsGrid({ children, columns = 2, className = '' }: ChartsGridProps) {
  const gridCols = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
  };

  return (
    <div className={`grid ${gridCols[columns]} gap-4 ${className}`}>
      {children}
    </div>
  );
}
