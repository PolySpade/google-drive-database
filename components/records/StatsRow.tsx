interface Stat {
  label: string;
  value: number | string;
  icon?: string;
}

interface StatsRowProps {
  stats: Stat[];
}

export default function StatsRow({ stats }: StatsRowProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-6 py-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="bg-surface border border-border rounded-xl px-4 py-3"
        >
          <div className="text-xs text-muted mb-1">
            {stat.icon && <span className="mr-1">{stat.icon}</span>}
            {stat.label}
          </div>
          <div className="font-serif text-2xl font-semibold text-text">
            {stat.value}
          </div>
        </div>
      ))}
    </div>
  );
}
