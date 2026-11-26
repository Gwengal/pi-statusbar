import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

/** Minimum gap between the left and right part. */
const GAP = 2;

/**
 * Puts `left` at the start and `right` at the end of a line of exactly `width` columns.
 *
 * When both do not fit, the left part is truncated with an ellipsis: the right part (limits, model)
 * is more important. The result is never wider than `width`; ANSI codes are not counted.
 */
export function composeLine(left: string, right: string, width: number): string {
  if (width <= 0) return "";
  if (right === "") return truncateToWidth(left, width, "…");
  const rightWidth = visibleWidth(right);
  const room = width - GAP - rightWidth;
  // Not even a sliver of left fits next to the right part: show only the right part.
  if (room < 1) return truncateToWidth(right, width, "…");
  const fitted = visibleWidth(left) <= room ? left : truncateToWidth(left, room, "…");
  return fitted + " ".repeat(width - visibleWidth(fitted) - rightWidth) + right;
}

/**
 * Prepares an extension status for our right-aligned slot.
 *
 * pi-limits pads its status with a leading `ESC[0m` plus spaces / NBSPs so that Pi's default footer
 * right-aligns it. We align ourselves, so that padding must go. Control whitespace is collapsed like
 * Pi does.
 */
export function cleanStatus(text: string): string {
  // \s already covers NBSP in JavaScript.
  return (
    text
      // eslint-disable-next-line no-control-regex
      .replace(/^\x1b\[0m\s+/, "")
      .replace(/[\r\n\t]/g, " ")
      .replace(/ +/g, " ")
      .trim()
  );
}

/** Joins the statuses, sorted by key like Pi's footer does, separated by two spaces. */
export function joinStatuses(statuses: ReadonlyMap<string, string>): string {
  return [...statuses.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, text]) => cleanStatus(text))
    .filter((text) => text !== "")
    .join("  ");
}
