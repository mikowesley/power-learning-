// Battery chemistry curves, per cell: open-circuit voltage and internal resistance vs state of charge.
// Values are typical room-temperature numbers from datasheets (Energizer/Panasonic/Samsung style cells),
// rounded. Real cells vary with brand, age, temperature and how fast you drain them.

// [state of charge, volts] pairs, from empty to full.
const OCV = {
  alkaline: [[0, 0.9], [0.05, 1.0], [0.1, 1.05], [0.25, 1.15], [0.5, 1.25], [0.75, 1.35], [0.9, 1.45], [1, 1.58]],
  nimh: [[0, 1.0], [0.05, 1.15], [0.1, 1.2], [0.5, 1.25], [0.9, 1.32], [1, 1.4]],
  liion: [[0, 3.0], [0.05, 3.3], [0.1, 3.45], [0.2, 3.55], [0.3, 3.63], [0.4, 3.68], [0.5, 3.73], [0.6, 3.8], [0.7, 3.88], [0.8, 3.97], [0.9, 4.06], [1, 4.2]],
  lipo: [[0, 3.0], [0.05, 3.3], [0.1, 3.45], [0.2, 3.55], [0.3, 3.63], [0.4, 3.68], [0.5, 3.73], [0.6, 3.8], [0.7, 3.88], [0.8, 3.97], [0.9, 4.06], [1, 4.2]],
  lfp: [[0, 2.5], [0.05, 3.0], [0.1, 3.2], [0.2, 3.25], [0.5, 3.29], [0.8, 3.32], [0.9, 3.34], [0.97, 3.4], [1, 3.45]],
  lead: [[0, 1.93], [0.2, 1.98], [0.4, 2.02], [0.6, 2.06], [0.8, 2.09], [1, 2.12]],   // 12 V battery = 6 cells (11.6 .. 12.7 V)
  coin: [[0, 2.0], [0.05, 2.5], [0.1, 2.7], [0.5, 2.9], [0.9, 3.0], [1, 3.1]],          // CR2032 lithium
};
// Internal resistance in ohms per cell at full and at empty.
const RINT = {
  alkaline: [0.15, 0.6], nimh: [0.03, 0.08], liion: [0.035, 0.07], lipo: [0.02, 0.05],
  lfp: [0.004, 0.008], lead: [0.004, 0.012], coin: [15, 40],
};
function interp(table, x) {
  x = Math.max(0, Math.min(1.02, x));
  if (x >= 1) return table[table.length - 1][1] + (x - 1) * 2 * (table[table.length - 1][1] - table[table.length - 2][1]);
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i - 1], [x2, y2] = table[i];
    if (x <= x2) return y1 + (y2 - y1) * (x - x1) / (x2 - x1);
  }
  return table[table.length - 1][1];
}
// Above 100% a lithium cell's voltage climbs steeply (lithium plating, electrolyte breakdown): overcharge.
export const ocv = (chem, soc) => interp(OCV[chem] || OCV.alkaline, soc) + (soc > 1 && /li|lfp/.test(chem) ? (Math.min(soc, 1.04) - 1) * 40 : 0);
export function rint(chem, soc) {
  const [full, empty] = RINT[chem] || RINT.alkaline;
  const s = Math.max(0, Math.min(1, soc));
  return full + (empty - full) * Math.pow(1 - s, 2);
}
// State of charge from a resting voltage (for "what does this reading mean?").
