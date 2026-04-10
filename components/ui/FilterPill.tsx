interface FilterPillProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

export default function FilterPill({
  label,
  active,
  onClick,
}: FilterPillProps) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
        active
          ? "bg-accent text-white"
          : "bg-surface text-muted border border-border hover:border-border-mid hover:text-text"
      }`}
    >
      {label}
    </button>
  );
}
