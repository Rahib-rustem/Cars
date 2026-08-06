/**
 * EmptyState — used on listings page, favorites, dashboard, etc.
 * App-specific layout component.
 */
interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Most call sites sit directly under a page h1, so h2 is the sane default — override if nested deeper. */
  headingLevel?: 'h2' | 'h3' | 'h4';
}

export function EmptyState({ icon = '🔍', title, description, action, headingLevel: Heading = 'h2' }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-20 text-center">
      <div className="text-5xl">{icon}</div>
      {/* text-lg pins the visual size to the old h3 UA default — only the tag (a11y) should change here. */}
      <Heading className="mt-4 text-lg font-semibold text-gray-900">{title}</Heading>
      {description && <p className="mt-1.5 max-w-sm text-sm text-gray-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
