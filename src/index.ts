import { isAbsolute, relative, resolve, sep } from "node:path";
import type { Api, Model } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { renderBar, severity } from "./ui/bar.js";
import { GitDirty } from "./data/git.js";
import { composeLine, joinStatuses } from "./ui/layout.js";
import { autoCompactionEnabled } from "./data/settings.js";
import {
  computeStats,
  formatTokens,
  isSubscription,
  shouldShowCost,
  type EntryLike,
  type SessionStats,
} from "./data/stats.js";

/** How often the settings files are re-read for the auto-compaction flag. */
const SETTINGS_TTL_MS = 5000;

/** Replaces the home directory prefix with `~`, keeping the platform's separators (as Pi does). */
export function formatCwd(cwd: string, home: string | undefined): string {
  if (!home) return cwd;
  const rel = relative(resolve(home), resolve(cwd));
  if (rel === "") return "~";
  const outside = rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel);
  return outside ? cwd : `~${sep}${rel}`;
}

/**
 * pi-statusbar extension entry point: replaces Pi's footer with a compact two-line one.
 * Set `PI_STATUSBAR=off` to keep the built-in footer.
 *
 * @param pi - The Pi extension API.
 */
export default function piStatusbar(pi: ExtensionAPI): void {
  if (process.env.PI_STATUSBAR === "off") return;

  let ctx: ExtensionContext | undefined;
  let requestRender: (() => void) | undefined;

  pi.on("session_start", (_event, context) => {
    ctx = context;
    if (!context.hasUI) return;
    context.ui.setFooter((tui, theme, footerData) => {
      requestRender = () => tui.requestRender();
      const dirty = new GitDirty(() => tui.requestRender());
      // Usage totals scan the whole session; entries only change when the leaf moves.
      let statsKey = "";
      let stats: SessionStats | undefined;
      let autoCompact = true;
      let settingsReadAt = -Infinity;
      const unsubscribeBranch = footerData.onBranchChange(() => tui.requestRender());

      const dim = (text: string): string => theme.fg("dim", text);

      const topLine = (c: ExtensionContext, width: number): string => {
        const sm = c.sessionManager;
        let left = formatCwd(sm.getCwd(), process.env.HOME ?? process.env.USERPROFILE);
        const branch = footerData.getGitBranch();
        // Dirty state is asked only inside a repository.
        if (branch) left += ` (${branch}${dirty.get(sm.getCwd()) ? "*" : ""})`;
        const name = sm.getSessionName();
        if (name) left += ` • ${name}`;

        const model = c.model;
        let right = model?.id ?? "no-model";
        if (model?.reasoning) {
          const level = pi.getThinkingLevel();
          right += level === "off" ? " · thinking off" : ` · ${level}`;
        }
        return composeLine(dim(left), dim(right), width);
      };

      const bottomLine = (c: ExtensionContext, width: number): string => {
        const sm = c.sessionManager;
        const key = `${sm.getSessionId()}:${sm.getLeafId() ?? ""}`;
        if (key !== statsKey || !stats) {
          stats = computeStats(sm.getEntries() as EntryLike[]);
          statsKey = key;
        }
        if (Date.now() - settingsReadAt > SETTINGS_TTL_MS) {
          autoCompact = autoCompactionEnabled(sm.getCwd());
          settingsReadAt = Date.now();
        }

        const usage = c.getContextUsage();
        const window = usage?.contextWindow ?? c.model?.contextWindow ?? 0;
        const percent = usage?.percent ?? undefined;
        const color = severity(percent ?? 0);
        const bar = renderBar(percent ?? 0);
        const pct = percent === undefined ? "?" : String(Math.round(percent));
        const context =
          `${dim("ctx")} ${color === "normal" ? bar : theme.fg(color, bar)} ` +
          (color === "normal" ? `${pct}%` : theme.fg(color, `${pct}%`)) +
          ` / ${formatTokens(window)}` +
          (autoCompact ? dim(" (auto)") : "");

        const parts = [context, `${formatTokens(stats.input)}↑ ${formatTokens(stats.output)}↓`];
        if (stats.cacheHitRate !== undefined && (stats.cacheRead > 0 || stats.cacheWrite > 0)) {
          parts.push(`Cache ${Math.round(stats.cacheHitRate)}%`);
        }
        const model = c.model;
        const subscription = model
          ? isSubscription(model.provider, c.modelRegistry.isUsingOAuth(model as Model<Api>))
          : false;
        if (shouldShowCost(stats.cost, subscription)) parts.push(`$${stats.cost.toFixed(2)}`);

        const left = parts.join(dim(" · "));
        return composeLine(left, joinStatuses(footerData.getExtensionStatuses()), width);
      };

      return {
        render(width: number): string[] {
          const c = ctx;
          return c ? [topLine(c, width), bottomLine(c, width)] : [];
        },
        invalidate() {},
        dispose() {
          unsubscribeBranch();
          requestRender = undefined;
        },
      };
    });
  });

  // Model and thinking level are read on every render; just ask for one.
  const refresh = (_event: unknown, context: ExtensionContext): void => {
    ctx = context;
    requestRender?.();
  };
  pi.on("model_select", refresh);
  pi.on("thinking_level_select", refresh);

  pi.on("session_shutdown", (_event, context) => {
    ctx = undefined;
    if (context.hasUI) context.ui.setFooter(undefined);
  });
}
