/**
 * Battery status of the generic follow-up programmer: voltage scale from BOL (beginning of life)
 * through ERI (elective replacement indicator) to EOL (end of life) and the magnet rate. The
 * voltages and magnet rates are designed teaching values; real devices use their own
 * manufacturer-specific indicators.
 */
export const BATTERY_SCALE = Object.freeze({ bol: 3.0, eri: 2.6, eol: 2.4 });
export const MAGNET_RATE = Object.freeze({ normal: 100, eri: 85 });

/**
 * @param {{ voltage: number, monthsToEri: number }} battery
 * @returns {{ stage: 'bol'|'eri'|'eol', position: number, magnetRate: number, eriPosition: number }}
 *   position and eriPosition run from 0 (BOL) to 1 (EOL) for the gauge
 */
export function batteryStatus(battery) {
  const { bol, eri, eol } = BATTERY_SCALE;
  const at = (v) => Math.min(1, Math.max(0, (bol - v) / (bol - eol)));
  const stage = battery.voltage <= eol ? 'eol' : battery.voltage <= eri ? 'eri' : 'bol';
  return Object.freeze({ stage, position: at(battery.voltage), eriPosition: at(eri), magnetRate: stage === 'bol' ? MAGNET_RATE.normal : MAGNET_RATE.eri });
}
