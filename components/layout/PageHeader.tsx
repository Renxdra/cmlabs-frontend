import { ReactNode } from 'react';
import Button from '../ui/Button';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  className?: string;
}

export default function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`flex items-start justify-between ${className}`}>
      <div>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="mb-2">
            <ol className="flex items-center gap-2 text-sm">
              {breadcrumbs.map((crumb, index) => (
                <li key={index} className="flex items-center gap-2">
                  {index > 0 && <span className="text-gray-300">/</span>}
                  {crumb.href ? (
                    <a href={crumb.href} className="text-muted hover:text-gray-700">
                      {crumb.label}
                    </a>
                  ) : (
                    <span className="text-muted">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && (
          <p className="text-muted text-sm mt-1">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}

interface HeaderAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  icon?: ReactNode;
  disabled?: boolean;
  isLoading?: boolean;
}

interface PageHeaderWithActionsProps {
  title: string;
  description?: string;
  actions?: HeaderAction[];
  className?: string;
}

export function PageHeaderWithActions({
  title,
  description,
  actions = [],
  className = '',
}: PageHeaderWithActionsProps) {
  return (
    <PageHeader
      title={title}
      description={description}
      className={className}
      actions={
        actions.length > 0 && (
          <div className="flex items-center gap-3">
            {actions.map((action, index) => (
              <Button
                key={index}
                variant={action.variant || 'primary'}
                onClick={action.onClick}
                disabled={action.disabled}
                isLoading={action.isLoading}
                leftIcon={action.icon}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )
      }
    />
  );
}
