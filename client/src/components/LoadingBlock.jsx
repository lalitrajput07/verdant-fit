export default function LoadingBlock({ text = 'Loading data...' }) {
  return (
    <div className="card" style={{ padding: 48, textAlign: 'center', color: '#78847F' }}>
      <p style={{ fontWeight: 500 }}>{text}</p>
    </div>
  );
}
