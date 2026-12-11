import { STATUS_LABEL } from '../utils/format';

// Filter status sebagai deretan tab. Nilai '' berarti semua status.
export default function StatusTabs({ value, onChange }) {
  const options = [['', 'Semua'], ...Object.entries(STATUS_LABEL)];
  return (
    <div className="status-tabs" role="tablist" aria-label="Filter status">
      {options.map(([key, label]) => (
        <button
          key={key || 'all'}
          type="button"
          role="tab"
          aria-selected={value === key}
          className={value === key ? 'active' : undefined}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
