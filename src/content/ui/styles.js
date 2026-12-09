import { THEME_CSS } from './theme-styles.js';

/**
 * Styles for the overlay's shadow root. Facebook's CSS cannot reach inside the
 * shadow root, and `all: initial` on the host stops inherited page styles.
 * @param {{ buttonSizePx: number, panelWidthPx: number }} ui
 * @returns {string}
 */
export function buildStyles({ buttonSizePx, panelWidthPx }) {
  return `
:host { all: initial; }
/* Palette: "mực tím" school ink on ruled notebook paper ("vở ô ly").
   Keep in sync with src/options/options.css. */
:host {
  --gg-panel: #ffffff;
  --gg-paper: #fbfbfe;
  --gg-rule: #e3e5f1;
  --gg-margin: #eab3bb;
  --gg-ink: #1f1d2b;
  --gg-muted: #67647c;
  --gg-line: #e5e3ee;
  --gg-soft: #f3f2f8;
  --gg-accent: #5236c4;
  --gg-accent-soft: #efebfd;
  --gg-on-accent: #ffffff;
  --gg-ok: #1e7a4b;
  --gg-bad: #c2352b;
  --gg-shadow: 0 1px 2px rgba(31, 29, 43, 0.06), 0 12px 32px -8px rgba(31, 29, 43, 0.22);
  --gg-radius: 16px;
  --gg-radius-sm: 10px;
  --gg-font: "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", sans-serif;
  color-scheme: light;
}
:host([data-theme="dark"]) {
  --gg-panel: #1f1d27;
  --gg-paper: #25232f;
  --gg-rule: rgba(255, 255, 255, 0.06);
  --gg-margin: rgba(236, 128, 143, 0.35);
  --gg-ink: #edebf5;
  --gg-muted: #a9a5bc;
  --gg-line: rgba(255, 255, 255, 0.1);
  --gg-soft: #2b2836;
  --gg-accent: #b7a6ff;
  --gg-accent-soft: rgba(183, 166, 255, 0.14);
  --gg-on-accent: #1b1730;
  --gg-ok: #74d39a;
  --gg-bad: #ff8f85;
  --gg-shadow: 0 1px 2px rgba(0, 0, 0, 0.4), 0 16px 40px -8px rgba(0, 0, 0, 0.6);
  color-scheme: dark;
}
* { box-sizing: border-box; font-family: var(--gg-font); }
[hidden] { display: none !important; }
button, select, input { font: inherit; color: inherit; margin: 0; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--gg-accent); outline-offset: 2px; }

/* ---------- trigger ---------- */
.trigger {
  position: fixed; width: ${buttonSizePx}px; height: ${buttonSizePx}px; padding: 0;
  border-radius: 50%; border: 1px solid var(--gg-accent);
  background: var(--gg-panel); color: var(--gg-accent);
  font-size: 14px; line-height: 1; display: grid; place-items: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}
.trigger:hover { background: var(--gg-accent-soft); }
/* In the site's own icon row: flat like its neighbours. */
.trigger.inline { border-color: transparent; background: transparent; box-shadow: none; font-size: 15px; }
.trigger.inline:hover { background: var(--gg-soft); }

/* ---------- panel shell ---------- */
.panel {
  position: fixed; width: ${panelWidthPx}px; max-width: calc(100vw - 16px);
  overflow: auto; overscroll-behavior: contain; container-type: inline-size;
  background: var(--gg-panel); color: var(--gg-ink);
  border: 1px solid var(--gg-line); border-radius: var(--gg-radius); box-shadow: var(--gg-shadow);
  font-size: 14px; line-height: 1.45;
  display: flex; flex-direction: column;
}
.header {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 10px 10px 18px; border-bottom: 1px solid var(--gg-line);
}
.brand { font-weight: 700; font-size: 14px; color: var(--gg-accent); letter-spacing: -0.01em; }
.tabs { display: flex; gap: 2px; padding: 3px; background: var(--gg-soft); border-radius: 10px; }
.tab {
  border: none; background: transparent; border-radius: 8px; padding: 5px 16px;
  color: var(--gg-muted); font-size: 13px; font-weight: 500;
}
.tab:hover { color: var(--gg-ink); }
.tab[aria-selected="true"] { background: var(--gg-panel); color: var(--gg-ink); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12); }
.icon-btn {
  border: none; background: transparent; color: var(--gg-muted);
  width: 32px; height: 32px; border-radius: 8px; font-size: 15px; display: grid; place-items: center;
}
.header .icon-btn:first-of-type { margin-left: auto; }
.icon-btn:hover { background: var(--gg-soft); color: var(--gg-ink); }

/* One column: choices on top, suggestions below at full width. */
.content { display: flex; flex-direction: column; min-width: 0; }
.content > [role="tabpanel"] { padding: 14px 18px 16px; }
.header { position: sticky; top: 0; z-index: 2; background: var(--gg-bar, var(--gg-panel)); }

/* ---------- templates ---------- */
.tpl-list { display: flex; flex-direction: column; gap: 10px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip {
  display: inline-flex; align-items: center; gap: 6px; max-width: 100%;
  border: 1px solid var(--gg-line); background: var(--gg-panel); color: var(--gg-ink);
  border-radius: 999px; padding: 6px 14px; font-size: 13.5px; font-weight: 500; line-height: 1.2;
}
.chip:hover { border-color: var(--gg-accent); color: var(--gg-accent); }
.chip[aria-pressed="true"] { background: var(--gg-accent); border-color: var(--gg-accent); color: var(--gg-on-accent); font-weight: 600; }
.chip[aria-pressed="true"] .badge { color: inherit; }
.tpl-detail { margin: 0; font-size: 13px; color: var(--gg-muted); }
.tpl-detail strong { color: var(--gg-ink); font-weight: 600; }
.tpl-line { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 16px; }
.opts { border-top: 1px solid var(--gg-line); padding: 0 18px; }
.opts summary { cursor: pointer; padding: 8px 0; font-size: 12.5px; color: var(--gg-muted); list-style: none; display: flex; align-items: center; gap: 6px; }
.opts summary::-webkit-details-marker { display: none; }
.opts summary::before { content: "▸"; font-size: 10px; transition: rotate 0.12s; }
.opts[open] summary::before { rotate: 90deg; }
.opts summary:hover { color: var(--gg-ink); }
.opts-body .form { width: 100%; }
.opts-body { display: flex; flex-wrap: wrap; gap: 10px 22px; padding: 2px 0 12px; }
.options-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; padding-top: 10px; border-top: 1px solid var(--gg-line); }
.options-bar .switch { align-self: center; }
.badge {
  font-weight: 500; font-size: 11px; color: var(--gg-ok);
  border: 1px solid currentColor; border-radius: 999px; padding: 0 6px; line-height: 16px;
}

/* ---------- custom form ---------- */
.form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 12px; }
.field.span2 { grid-column: span 2; }
@container (max-width: 520px) { .form { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.field { display: flex; flex-direction: column; gap: 4px; color: var(--gg-muted); font-size: 12px; min-width: 0; }
.field.wide { grid-column: 1 / -1; }
.field-note { font-size: 11.5px; line-height: 1.35; color: var(--gg-muted); opacity: 0.85; }
.field select, .field input[type="text"], .field input[type="number"] {
  height: 34px; width: 100%; border: 1px solid var(--gg-line); border-radius: 8px;
  background: var(--gg-panel); color: var(--gg-ink); padding: 0 8px; font-size: 13px;
}
.field select:hover, .field input[type="text"]:hover, .field input[type="number"]:hover { border-color: var(--gg-muted); }
.field select:focus-visible, .field input[type="text"]:focus-visible, .field input[type="number"]:focus-visible { border-color: var(--gg-accent); outline: none; box-shadow: 0 0 0 3px var(--gg-accent-soft); }
/* Old Chrome: at least keep the native list readable in dark themes. */
.field option { background: var(--gg-panel); color: var(--gg-ink); }
/* Chrome 135+: a styled dropdown that follows the panel theme. */
@supports (appearance: base-select) {
  .field select, .field select::picker(select) { appearance: base-select; }
  .field select { display: flex; align-items: center; justify-content: space-between; gap: 6px; cursor: pointer; }
  .field select::picker-icon { color: var(--gg-muted); font-size: 10px; transition: rotate 0.15s ease; }
  .field select:open::picker-icon { rotate: 180deg; }
  .field select::picker(select) {
    margin-top: 4px; padding: 4px; max-height: min(440px, 60vh); scroll-padding-block: 4px; overflow-y: auto;
    border: 1px solid var(--gg-line); border-radius: var(--gg-radius-sm, 10px);
    background: var(--gg-panel); color: var(--gg-ink); box-shadow: var(--gg-shadow);
    backdrop-filter: blur(24px) saturate(1.6);
    font-family: var(--gg-font);
  }
  .field option {
    display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 6px;
    background: transparent; font-size: 13px; cursor: pointer;
  }
  .field option:hover, .field option:focus-visible { background: var(--gg-accent-soft); outline: none; }
  .field option:checked { color: var(--gg-accent); font-weight: 600; }
  .field option::checkmark { order: 1; margin-left: auto; color: var(--gg-accent); }
}
.check { display: flex; gap: 8px; align-items: center; color: var(--gg-muted); font-size: 12.5px; }
.check { cursor: pointer; }
.check:hover { color: var(--gg-ink); }
.check input {
  appearance: none; -webkit-appearance: none; flex: none; display: grid; place-content: center;
  width: 18px; height: 18px; margin: 0; cursor: pointer;
  border: 1.5px solid var(--gg-muted); border-radius: 5px; background: transparent;
  transition: background 0.12s, border-color 0.12s;
}
.check:hover input { border-color: var(--gg-accent); }
.check input:checked { background: var(--gg-accent); border-color: var(--gg-accent); }
.check input:checked::after {
  content: ""; width: 5px; height: 9px; margin-top: -2px;
  border: solid var(--gg-on-accent); border-width: 0 2px 2px 0; transform: rotate(45deg);
}
.check input:focus-visible { outline: 2px solid var(--gg-accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .check input { transition: none; } }
.row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.tpl-list > .row { padding-top: 4px; }

.btn {
  border: 1px solid var(--gg-line); background: var(--gg-panel); color: var(--gg-ink);
  border-radius: 999px; padding: 5px 14px; font-size: 13px; font-weight: 500;
}
.btn:hover { border-color: var(--gg-accent); color: var(--gg-accent); }
.btn.primary { background: var(--gg-accent); border-color: var(--gg-accent); color: var(--gg-on-accent); font-weight: 600; }
.btn.primary:hover { filter: brightness(1.08); color: var(--gg-on-accent); }
.btn:disabled { opacity: 0.5; cursor: default; }

/* ---------- suggestions on ruled paper ---------- */
.results {
  display: flex; flex-direction: column; gap: 12px; min-width: 0;
  padding: 14px 16px 16px; background: var(--gg-paper);
}
.content.split .results { border-top: 1px solid var(--gg-line); border-bottom-left-radius: calc(var(--gg-radius) - 1px); border-bottom-right-radius: calc(var(--gg-radius) - 1px); }
.occasion { align-self: flex-start; font-size: 12px; color: var(--gg-muted); }
.sheet {
  position: relative; display: flex; flex-direction: column;
  background-image: linear-gradient(to bottom, transparent 25px, var(--gg-rule) 25px);
  background-size: 100% 26px;
  border-top: 1px solid var(--gg-rule);
}
.sheet::before {
  content: ""; position: absolute; top: 0; bottom: 0; left: 16px; width: 1px; background: var(--gg-margin);
}
.option-row { position: relative; }
.option-row + .option-row { margin-top: 26px; }
.option {
  position: relative; display: block; width: 100%; text-align: left; border: none; background: transparent; color: var(--gg-ink);
  padding: 0 64px 0 28px; font-size: 15px; line-height: 26px; white-space: pre-wrap;
  border-radius: 0;
}
.votes {
  position: absolute; top: 1px; right: 4px; display: flex; gap: 2px;
  opacity: 0; transition: opacity 0.12s;
}
.option-row:hover .votes, .option-row:focus-within .votes, .option-row.voted .votes { opacity: 1; }
.vote {
  width: 26px; height: 24px; padding: 0; border: none; border-radius: 6px; background: transparent;
  font-size: 13px; line-height: 1; filter: grayscale(1); opacity: 0.6;
}
.vote:hover { background: var(--gg-soft); opacity: 1; }
.vote[aria-pressed="true"] { filter: none; opacity: 1; background: var(--gg-accent-soft); }
.option:hover, .option:focus-visible { background: var(--gg-accent-soft); outline-offset: -2px; }
.option::before {
  content: ""; position: absolute; top: 4px; bottom: 4px; left: 15px; width: 3px; border-radius: 2px;
  background: var(--gg-accent); opacity: 0;
}
.option:hover::before, .option:focus-visible::before { opacity: 1; }
.skeleton { height: 52px; margin: 0 12px 26px 28px; border-radius: 6px; background: var(--gg-soft); animation: pulse 1.2s ease-in-out infinite; }
.skeleton:last-child { margin-bottom: 0; }
@keyframes pulse { 50% { opacity: 0.45; } }
@media (prefers-reduced-motion: reduce) { .skeleton { animation: none; } .votes { transition: none; } }
.hint { margin: 0; font-size: 12px; color: var(--gg-muted); }
.results-foot {
  position: sticky; bottom: 0; z-index: 1; display: flex; flex-direction: column; gap: 8px;
  margin: 0 -16px -16px; padding: 10px 16px 12px; background: var(--gg-bar, var(--gg-paper)); border-top: 1px solid var(--gg-line);
}
.send-controls { display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 4px 14px; }
.switch { position: relative; display: inline-flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 500; cursor: pointer; align-self: flex-start; }
.switch input { position: absolute; opacity: 0; width: 34px; height: 20px; margin: 0; cursor: pointer; }
.switch-track {
  position: relative; flex: none; width: 34px; height: 20px; border-radius: 999px;
  background: var(--gg-muted); transition: background 0.15s;
}
.switch-track::after {
  content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
  background: #ffffff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); transition: transform 0.15s;
}
.switch input:checked + .switch-track { background: var(--gg-accent); }
.switch input:checked + .switch-track::after { transform: translateX(14px); }
.switch input:focus-visible + .switch-track { outline: 2px solid var(--gg-accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .switch-track, .switch-track::after { transition: none; } }

/* ---------- notices ---------- */
.notice { margin: 0; font-size: 12.5px; color: var(--gg-muted); padding: 0 16px 12px; }
.results .notice, .setup .notice { padding: 0; }
.panel > .notice { padding-top: 0; }
.notice:empty { display: none; }
.notice.error { color: var(--gg-bad); }
.notice.success { color: var(--gg-ok); }
.setup { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }

/* ---------- theme picker ---------- */
.theme-bar { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 16px; border-bottom: 1px solid var(--gg-line); }
.theme-chip {
  display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--gg-line);
  background: var(--gg-panel); color: var(--gg-ink); border-radius: 999px; padding: 3px 10px 3px 4px; font-size: 12px;
}
.theme-chip:hover { border-color: var(--gg-accent); }
.theme-chip[aria-pressed="true"] { border-color: var(--gg-accent); color: var(--gg-accent); font-weight: 600; }
.theme-dot {
  width: 18px; height: 18px; border-radius: 50%;
  background: linear-gradient(135deg, var(--sw-bg) 50%, var(--sw-accent) 50%);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
}
.icon-btn[aria-expanded="true"] { background: var(--gg-soft); color: var(--gg-accent); }
${THEME_CSS}`;
}
