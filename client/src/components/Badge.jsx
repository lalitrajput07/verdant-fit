export function SimulatedBadge({ isSimulated, label }) {
  if (isSimulated) {
    return (
      <span className="badge badge-simulated" title="Auto-generated wearable baseline for demonstration">
        {label || 'Simulated Demo'}
      </span>
    );
  }
  return <span className="badge badge-emerald">{label || 'User Logged'}</span>;
}

export function DietBadge({ type }) {
  if (type === 'Vegetarian') {
    return <span className="badge badge-emerald">Veg</span>;
  }
  if (type === 'Non-Vegetarian') {
    return <span className="badge badge-nonveg">Non-Veg</span>;
  }
  return <span className="badge badge-muted">{type}</span>;
}

export function DifficultyBadge({ level }) {
  const cls =
    level === 'Advanced'
      ? 'badge badge-warning'
      : level === 'Intermediate'
      ? 'badge badge-emerald'
      : 'badge badge-muted';
  return <span className={cls}>{level}</span>;
}
