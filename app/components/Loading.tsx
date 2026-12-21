export function LiquidOrb() {
  return <span className="liquid-orb" aria-hidden="true" />;
}

export function ActivityDots() {
  return <span aria-hidden="true" className="activity-dots"><i /><i /><i /></span>;
}

export function InlineActivity({ label }: { label: string }) {
  return <span className="inline-activity"><ActivityDots />{label}</span>;
}

export function LiquidLoader({ label }: { label: string }) {
  return (
    <div className="liquid-loader" role="status">
      <LiquidOrb />
      <span>{label}</span>
    </div>
  );
}

const layouts = {
  calendar: ["Loading calendar", 35],
  board: ["Loading board", 3],
  notes: ["Opening notes", 6],
  agenda: ["Loading tasks", 3],
  settings: ["Loading workspace settings", 3],
} as const;

export function LoadingSkeleton({ kind }: { kind: keyof typeof layouts }) {
  const [label, count] = layouts[kind];
  return (
    <div className={`loading-preview preview-${kind}`} role="status">
      <span className="preview-label"><LiquidOrb />{label}</span>
      <div className="preview-shapes" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => <span key={i} />)}
      </div>
    </div>
  );
}
