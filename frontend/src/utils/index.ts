import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const premiumPalette = [
  "#1e3a8a", // deep navy
  "#475569", // slate blue / neutral
  "#0f766e", // muted teal
  "#059669", // emerald
  "#0891b2", // deep cyan
  "#4338ca", // indigo
  "#d97706", // muted gold
  "#c2410c", // terracotta
  "#e11d48", // rose
  "#6d28d9", // violet
  "#65a30d", // olive
  "#0369a1", // ocean / steel blue
  "#b91c1c", // deep red
  "#1d4ed8", // royal blue
  "#86198f"
];

export function getColor(str?: string | null): string {
  let hash = 0;
  if (!str) return premiumPalette[0] as string;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return (premiumPalette[Math.abs(hash) % premiumPalette.length] || premiumPalette[0]) as string;
}

export * from './wilayahResolver';
export * from './wilayahLogo';
export * from './geometryCleaner';
export * from './html';

