import { ReactNode } from 'react';

interface ChartCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
  action?: ReactNode;
}

export default function ChartCard({
  title,
  description,
  children,
  className = '',
  noPadding = false,
  action,
}: ChartCardProps) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${className}`}>
      <div className="flex items-center justify-between p-5 border-b border-gray-100">
        <div>
          <h3 className="font-semibold">{title}</h3>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </div>
  );
}
