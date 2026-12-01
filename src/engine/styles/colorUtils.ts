import type { Atmosphere } from '../../../shared/types';

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixHex(c1: string, c2: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  return rgbToHex(r1 + (r2 - r1) * ratio, g1 + (g2 - g1) * ratio, b1 + (b2 - b1) * ratio);
}

export function shadeHex(hex: string, amount: number): string {
  if (amount < 0) {
    return mixHex(hex, '#14111d', clamp(-amount, 0, 1));
  }
  return mixHex(hex, '#fffdf9', clamp(amount, 0, 1));
}

export function hexLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function saturateHex(hex: string, boost = 0.25): string {
  const [r, g, b] = hexToRgb(hex);
  const avg = (r + g + b) / 3;
  return rgbToHex(
    avg + (r - avg) * (1 + boost),
    avg + (g - avg) * (1 + boost),
    avg + (b - avg) * (1 + boost)
  );
}

export function seededRand(seed: number, index: number): number {
  const x = Math.sin(seed * 9301 + index * 49297 + 233) * 10000;
  return x - Math.floor(x);
}

export const ATMOSPHERE_PALETTES: Record<
  Atmosphere,
  { top: string; mid: string; bot: string; glow: string; accent: string }
> = {
  moonlight: { top: '#0c1328', mid: '#1a2748', bot: '#2e3e66', glow: '#dbeafe', accent: '#93c5fd' },
  sakura: { top: '#3c243b', mid: '#7d4666', bot: '#e7a9be', glow: '#ffe4ef', accent: '#fbcfe8' },
  fire_embers: { top: '#1a0a0d', mid: '#4b1616', bot: '#9a3412', glow: '#fdba74', accent: '#fb923c' },
  snow: { top: '#102135', mid: '#264463', bot: '#7fa4c2', glow: '#e0f2fe', accent: '#bae6fd' },
  lightning: { top: '#0d1024', mid: '#1f234d', bot: '#3b3d7a', glow: '#93c5fd', accent: '#60a5fa' },
  mystic_aura: { top: '#130b29', mid: '#2d1857', bot: '#562980', glow: '#d8b4fe', accent: '#c084fc' },
  forest_light: { top: '#0d2219', mid: '#1e4631', bot: '#467a53', glow: '#d9f99d', accent: '#86efac' },
  night_stars: { top: '#070a18', mid: '#141b3d', bot: '#29295c', glow: '#e0e7ff', accent: '#a5b4fc' },
  ink_clouds: { top: '#d9d4c7', mid: '#ebe6dc', bot: '#c8c1b1', glow: '#ffffff', accent: '#6b655a' },
  cyber_neon: { top: '#0a081c', mid: '#1a1040', bot: '#31135e', glow: '#22d3ee', accent: '#f43f5e' },
  warm_studio: { top: '#2b211c', mid: '#4a372c', bot: '#7d5f4c', glow: '#fde68a', accent: '#f59e0b' },
  crimson_mist: { top: '#14060a', mid: '#3a0d17', bot: '#6e1624', glow: '#fda4af', accent: '#e11d48' },
};

