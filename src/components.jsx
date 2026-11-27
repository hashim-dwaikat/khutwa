import { createContext, useContext, useEffect } from 'react';
import { X } from 'lucide-react';
export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function Logo({ size = 36, light = false }) {
  const { t } = useApp();
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill={light ? '#F5F1E8' : '#263D32'} />
        <path d="M9 30h8v-8h8v-8h8" stroke="#C6A15B" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="33" cy="14" r="2.6" fill="#C6A15B" />
      </svg>
      <span className="leading-none text-start">
        <span className="block text-xl font-bold">{t('brand') === 'خُطوة' ? 'خُطوة' : 'KHUTWA'}</span>
        <span className="block text-[11px] tracking-widest opacity-60 mt-0.5">{t('brand') === 'خُطوة' ? 'KHUTWA' : 'خُطوة'}</span>
      </span>
    </span>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-olive/50 p-3" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" className="card w-full max-w-lg max-h-[92vh] overflow-y-auto p-5" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="p-1 rounded-lg hover:bg-olive/5" onClick={onClose} aria-label="close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Field = ({ label, error, children }) => (
  <div><label className="label">{label}</label>{children}{error && <p className="text-clay text-xs mt-1">{error}</p>}</div>
);

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="card p-10 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-gold-100 text-gold grid place-items-center mb-4"><Icon size={26} /></div>
      <h3 className="font-bold text-lg">{title}</h3>
      <p className="text-sm opacity-60 mt-1 mb-5">{text}</p>
      {action}
    </div>
  );
}

export function Ring({ pct, size = 96 }) {
  const r = 38, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${pct}%`}>
      <circle cx="50" cy="50" r={r} stroke="#e3e9e4" strokeWidth="10" fill="none" />
      <circle cx="50" cy="50" r={r} stroke="#C6A15B" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 50 50)" />
      <text x="50" y="56" textAnchor="middle" fontSize="20" fontWeight="700" fill="#263D32">{pct}%</text>
    </svg>
  );
}

export const Bar = ({ pct }) => (
  <div className="h-2.5 rounded-full bg-olive/10 overflow-hidden"><div className="h-full bg-gold rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
);
