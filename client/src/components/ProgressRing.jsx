export default function ProgressRing({
  value = 0,
  max = 100,
  size = 112,
  strokeWidth = 9,
  label,
  sublabel,
  unit = '',
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const dashOffset = circumference * (1 - pct);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E7ECE9"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#087F5B"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <span className="tabular" style={{ fontSize: size > 100 ? 20 : 16, fontWeight: 700, color: '#18211E' }}>
            {Math.round(pct * 100)}%
          </span>
          {unit && (
            <span className="tabular" style={{ fontSize: 11, color: '#78847F', fontWeight: 500 }}>
              {value}
              {unit}
            </span>
          )}
        </div>
      </div>
      {label && (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#18211E' }}>{label}</div>
          {sublabel && <div style={{ fontSize: 12, color: '#78847F' }}>{sublabel}</div>}
        </div>
      )}
    </div>
  );
}
