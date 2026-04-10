interface BadgeProps {
  label: string;
  color?: string;
  colorLight?: string;
  variant?: "default" | "status" | "brand";
}

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  Active: { bg: "bg-accent-light", text: "text-accent" },
  Published: { bg: "bg-accent-light", text: "text-accent" },
  Done: { bg: "bg-accent-light", text: "text-accent" },
  Draft: { bg: "bg-blue-light", text: "text-blue" },
  "To do": { bg: "bg-blue-light", text: "text-blue" },
  Scheduled: { bg: "bg-amber-light", text: "text-amber" },
  "In progress": { bg: "bg-amber-light", text: "text-amber" },
  "Pre-order": { bg: "bg-purple-light", text: "text-purple" },
  Prospecting: { bg: "bg-purple-light", text: "text-purple" },
  "Out of stock": { bg: "bg-red-light", text: "text-red" },
  Discontinued: { bg: "bg-red-light", text: "text-red" },
  Inactive: { bg: "bg-red-light", text: "text-red" },
  High: { bg: "bg-red-light", text: "text-red" },
  Medium: { bg: "bg-amber-light", text: "text-amber" },
  Low: { bg: "bg-blue-light", text: "text-blue" },
};

export default function Badge({
  label,
  color,
  colorLight,
  variant = "default",
}: BadgeProps) {
  if (variant === "brand" && color && colorLight) {
    return (
      <span
        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap"
        style={{ backgroundColor: colorLight, color }}
      >
        {label}
      </span>
    );
  }

  const statusStyle = STATUS_COLORS[label];
  if (statusStyle) {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap ${statusStyle.bg} ${statusStyle.text}`}
      >
        {label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap bg-bg text-muted border border-border">
      {label}
    </span>
  );
}
