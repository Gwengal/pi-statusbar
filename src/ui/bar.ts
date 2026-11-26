/** Severity of the context fill, mapped to a theme color by the caller. */
export type Severity = "normal" | "warning" | "error";

/** Matches Pi's own footer: warning above 70 %, error above 90 %. */
export function severity(percent: number): Severity {
  if (percent > 90) return "error";
  if (percent > 70) return "warning";
  return "normal";
}

/**
 * Renders a fixed-width progress bar such as `━━──────`.
 *
 * @param percent - Fill in percent; clamped to 0-100. NaN renders empty.
 * @param width - Number of cells.
 */
export function renderBar(percent: number, width = 8): string {
  const clamped = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  const filled = Math.ceil((clamped / 100) * width);
  return "━".repeat(filled) + "─".repeat(width - filled);
}
