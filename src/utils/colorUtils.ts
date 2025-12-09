/**
 * Color utilities for consistent category color schemes
 * Adapted from maic-website/src/components/learning-tree/colorUtils.ts
 */

import type { ColorScheme } from "../types";

// CSS color name to hex mapping for consistent color handling
const colorHexMap: Record<string, string> = {
  red: "#ef4444",
  orange: "#f97316",
  yellow: "#eab308",
  limegreen: "#84cc16",
  lime: "#a3e635",
  green: "#22c55e",
  teal: "#14b8a6",
  cyan: "#06b6d4",
  blue: "#3b82f6",
  indigo: "#6366f1",
  violet: "#8b5cf6",
  purple: "#a855f7",
  pink: "#ec4899",
  gray: "#6b7280",
  brown: "#a16207",
  beige: "#d4b896",
  black: "#1f2937",
  white: "#f9fafb",
  olive: "#84cc16",
};

/**
 * Get a color scheme for a given category color
 */
export function getColorScheme(colorName: string): ColorScheme {
  const baseColor = colorHexMap[colorName.toLowerCase()] || colorHexMap.gray;

  // Generate gradient colors (lighter and darker variants)
  const gradientTop = adjustBrightness(baseColor, 20);
  const gradientBottom = adjustBrightness(baseColor, -20);

  // Determine text color based on luminance
  const textColor = getLuminance(baseColor) > 0.5 ? "#1f2937" : "#f9fafb";

  return {
    baseColor,
    gradientTop,
    gradientBottom,
    textColor,
  };
}

/**
 * Adjust color brightness
 */
function adjustBrightness(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, Math.max(0, (num >> 16) + amt));
  const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}

/**
 * Calculate relative luminance of a color
 */
function getLuminance(hex: string): number {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = ((num >> 16) & 0xff) / 255;
  const g = ((num >> 8) & 0xff) / 255;
  const b = (num & 0xff) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Get all available category colors
 */
export function getAvailableColors(): string[] {
  return Object.keys(colorHexMap);
}

/**
 * Convert color name to hex
 */
export function colorToHex(colorName: string): string {
  return colorHexMap[colorName.toLowerCase()] || colorHexMap.gray;
}

/**
 * Get contrasting text color for a background
 */
export function getContrastColor(backgroundColor: string): string {
  const hex = colorHexMap[backgroundColor.toLowerCase()] || backgroundColor;
  return getLuminance(hex) > 0.5 ? "#1f2937" : "#f9fafb";
}
