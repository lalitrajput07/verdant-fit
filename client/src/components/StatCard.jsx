export default function StatCard({ icon: Icon, label, value, target, badge, accent = '#087F5B' }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 11,
            background: '#DDF5EA',
            color: accent,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {Icon && <Icon size={19} />}
        </div>
        {badge}
      </div>
      <div>
        <div style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>{label}</div>
        <div
          className="tabular"
          style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', color: '#18211E', marginTop: 2 }}
        >
          {value}
        </div>
        {target && <div style={{ fontSize: 12, color: '#78847F', marginTop: 4 }}>{target}</div>}
      </div>
    </div>
  );
}
