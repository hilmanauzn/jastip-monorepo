import { inputClass, labelClass } from './Bits';

export function OrderDateRange({ from, to, onChange }: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  return (
    <>
      <label className={`${labelClass} min-w-0 max-w-xs`}>
        Dari tanggal (WIB)
        <input type="date" value={from} max={to || undefined} className={inputClass} onChange={(e) => onChange({ from: e.target.value, to })} />
      </label>
      <label className={`${labelClass} min-w-0 max-w-xs`}>
        Sampai tanggal (WIB)
        <input type="date" value={to} min={from || undefined} className={inputClass} onChange={(e) => onChange({ from, to: e.target.value })} />
      </label>
      {from && to && from > to ? (
        <p role="alert" className="w-full text-sm text-danger-fg">Tanggal awal tidak boleh setelah tanggal akhir.</p>
      ) : null}
    </>
  );
}
