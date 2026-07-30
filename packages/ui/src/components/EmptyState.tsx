interface EmptyStateProps {
  /** Emoji (legacy) or a sized icon component, e.g. `<CarIcon size={44} />`. */
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

/** Centered empty state for lists, tables, and search results. */
export function EmptyState({ icon = '🔍', title, description, action, className }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-20 text-center ${className ?? ''}`}>
      <div className={typeof icon === 'string' ? 'text-5xl' : 'text-gray-300'}>{icon}</div>
      <h3 className="mt-4 font-semibold text-gray-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-gray-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
