import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  badge,
  actions,
}) => (
  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
    <div>
      <div className="flex items-center gap-2.5">
        <h1 className="text-lg font-semibold tracking-tight text-navy-800">{title}</h1>
        {badge}
      </div>
      {description && <p className="mt-0.5 text-xs text-mutedText">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);
