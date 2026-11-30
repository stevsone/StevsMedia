export const theme = {
  bg: '#07080a',
  surface: '#0f1014',
  panel: '#14161b',
  panel2: '#1b1d23',
  glass: 'rgba(20, 22, 27, 0.86)',
  glassLight: 'rgba(255, 255, 255, 0.07)',
  glassBorder: 'rgba(255, 255, 255, 0.11)',
  glassBorderStrong: 'rgba(255, 255, 255, 0.2)',
  line: 'rgba(255, 255, 255, 0.08)',
  white: '#f5f6f8',
  platinum: '#e4e6eb',
  silver: '#c5c8d1',
  muted: '#989ba5',
  dim: '#6c6f79',
  danger: '#ff8f96',
};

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
