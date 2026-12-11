import { toMinutes } from '../utils/schedule';

// Bar waktu satu slot: bagian kosong, terisi, dan (opsional) jadwal yang sedang dipilih.
// Bagian yang tidak kosong dan tidak terisi (mis. jam yang sudah lewat hari ini) digambar arsir.
// Hanya tampilan: angka yang sama juga ditulis sebagai teks di luar komponen ini.
export default function SlotTimeline({ slot, selection }) {
  const start = toMinutes(slot.startTime);
  const end = toMinutes(slot.endTime);
  const span = Math.max(end - start, 1);
  const pos = (hhmm) => ((toMinutes(hhmm) - start) / span) * 100;
  const seg = (a, b) => ({ left: `${pos(a)}%`, width: `${pos(b) - pos(a)}%` });

  // Penanda jam bulat di dalam rentang, jika rentangnya tidak terlalu panjang.
  const ticks = [];
  if (span <= 8 * 60) {
    for (let t = Math.ceil(start / 60) * 60; t < end; t += 60) {
      if (t > start) ticks.push(t);
    }
  }

  return (
    <span className="slot-timeline" aria-hidden="true">
      <span className="slot-track">
        {(slot.free || []).map((f) => (
          <span key={`f${f.startTime}`} className="seg seg-free" style={seg(f.startTime, f.endTime)} />
        ))}
        {(slot.booked || []).map((b) => (
          <span key={`b${b.startTime}`} className="seg seg-booked" style={seg(b.startTime, b.endTime)} />
        ))}
        {selection && <span className="seg seg-picked" style={seg(selection.start, selection.end)} />}
        {ticks.map((t) => (
          <span key={t} className="tick" style={{ left: `${((t - start) / span) * 100}%` }} />
        ))}
      </span>
      <span className="slot-scale">
        <span>{slot.startTime}</span>
        {ticks.map((t) => (
          <span key={t} style={{ left: `${((t - start) / span) * 100}%` }}>
            {String(t / 60).padStart(2, '0')}
          </span>
        ))}
        <span>{slot.endTime}</span>
      </span>
    </span>
  );
}
