export const theme = {
  bg: '#08090c',
  surface: '#111216',
  panel: '#16181e',
  panel2: '#1f222a',
  drawer: '#14151a',
  glass: 'rgba(18, 20, 26, 0.9)',
  glassLight: 'rgba(255, 255, 255, 0.075)',
  glassMid: 'rgba(255, 255, 255, 0.12)',
  glassBorder: 'rgba(255, 255, 255, 0.1)',
  glassBorderStrong: 'rgba(255, 255, 255, 0.2)',
  line: 'rgba(255, 255, 255, 0.08)',
  white: '#f5f6f8',
  platinum: '#e6e8ee',
  silver: '#c8ccd6',
  muted: '#9ca0ac',
  dim: '#6c707c',
  accentDefault: '#e11d48',
  verifiedGreen: '#86efac',
  danger: '#ff8f96',
};

export type AccentPreset = {
  id: string;
  label: string;
  hex: string;
};

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'crimson', label: 'Crimson', hex: '#e11d48' },
  { id: 'emerald', label: 'Emerald', hex: '#1ed760' },
  { id: 'chrome', label: 'Chrome', hex: '#f5f6f8' },
  { id: 'cobalt', label: 'Cobalt', hex: '#3b82f6' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'violet', label: 'Violet', hex: '#a855f7' },
];

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return `rgba(225, 29, 72, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function accentTextColor(hex: string): string {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return '#ffffff';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.62 ? '#08090c' : '#ffffff';
}

export function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function trackCountLabel(n: number): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return `${n} треков`;
  if (last === 1) return `${n} трек`;
  if (last >= 2 && last <= 4) return `${n} трека`;
  return `${n} треков`;
}

export function albumCountLabel(n: number): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return `${n} релизов`;
  if (last === 1) return `${n} релиз`;
  if (last >= 2 && last <= 4) return `${n} релиза`;
  return `${n} релизов`;
}

export function pluralizeListeners(n: number): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return 'слушателей';
  if (last === 1) return 'слушатель';
  if (last >= 2 && last <= 4) return 'слушателя';
  return 'слушателей';
}

export function formattedMetric(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatCompactListeners(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')} млн`;
  if (n >= 1_000) return `${Math.round(n / 1_000)} тыс.`;
  return String(n);
}
