import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, subtitle, children }) {
  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#18211E' }}>{title}</h3>
            {subtitle && <p style={{ fontSize: 13, color: '#78847F', marginTop: 3 }}>{subtitle}</p>}
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
