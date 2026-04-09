import type { ReactNode } from 'react';

interface PageHeaderProps {
  title:    string;
  subtitle?: string;
  actions?: ReactNode;
  breadcrumb?: string[];
}

/** En-tête de page DMT avec titre, sous-titre optionnel et actions à droite. */
export function PageHeader({ title, subtitle, actions, breadcrumb }: PageHeaderProps) {
  return (
    <div className="mb-5">
      {breadcrumb && (
        <p className="text-xs text-gray-400 mb-1">{breadcrumb.join(' › ')}</p>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">{title}</h1>
          {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
