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
* { box-sizing: border-box; font-family: "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", sans-serif; }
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

/* ---------- panel shell ---------- */
.panel {
  position: fixed; width: ${panelWidthPx}px; max-width: calc(100vw - 16px);
  overflow: auto; overscroll-behavior: contain; container-type: inline-size;
  background: var(--gg-panel); color: var(--gg-ink);
  border: 1px solid var(--gg-line); border-radius: 16px; box-shadow: var(--gg-shadow);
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

/* Choices left, suggestions right; stacks on narrow screens. */
.content { display: grid; grid-template-columns: minmax(0, 1fr); align-items: stretch; }
.content > [role="tabpanel"] { padding: 14px 16px 16px; }
.content.split { grid-template-columns: 272px minmax(0, 1fr); }
@container (max-width: 600px) {
  .content.split { grid-template-columns: minmax(0, 1fr); }
  .content.split .results { border-left: none; border-top: 1px solid var(--gg-line); }
}

/* ---------- templates ---------- */
.tpl-list { display: flex; flex-direction: column; gap: 2px; }
.tpl {
  position: relative; text-align: left; border: 1px solid transparent; background: transparent;
  border-radius: 10px; padding: 6px 12px 6px 34px; display: flex; flex-direction: column; min-width: 0; line-height: 1.35;
}
.tpl::before {
  content: ""; position: absolute; left: 12px; top: 9px; width: 12px; height: 12px;
  border-radius: 50%; border: 1.5px solid var(--gg-muted); box-sizing: border-box;
}
.tpl:hover { background: var(--gg-soft); }
.tpl[aria-pressed="true"] { background: var(--gg-accent-soft); border-color: transparent; }
.tpl[aria-pressed="true"]::before { border: 4px solid var(--gg-accent); }
.tpl-name { display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 14px; }
.tpl-address { font-size: 13px; color: var(--gg-ink); }
.tpl[aria-pressed="true"] .tpl-address { color: var(--gg-accent); }
.tpl-tone { font-size: 12px; color: var(--gg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badge {
  font-weight: 500; font-size: 11px; color: var(--gg-ok);
  border: 1px solid currentColor; border-radius: 999px; padding: 0 6px; line-height: 16px;
}

/* ---------- custom form ---------- */
.form { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.field { display: flex; flex-direction: column; gap: 4px; color: var(--gg-muted); font-size: 12px; min-width: 0; }
.field.wide { grid-column: 1 / -1; }
.field select, .field input[type="text"] {
  height: 34px; width: 100%; border: 1px solid var(--gg-line); border-radius: 8px;
  background: var(--gg-panel); color: var(--gg-ink); padding: 0 8px; font-size: 13px;
}
.field select:hover, .field input[type="text"]:hover { border-color: var(--gg-muted); }
.check { display: flex; gap: 8px; align-items: center; color: var(--gg-muted); font-size: 12.5px; padding: 6px 2px 0; }
.check input { accent-color: var(--gg-accent); width: 15px; height: 15px; margin: 0; }
.row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.tpl-list > .row { padding-top: 6px; }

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
.content.split .results { border-left: 1px solid var(--gg-line); border-bottom-right-radius: 15px; }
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
.option {
  position: relative; text-align: left; border: none; background: transparent; color: var(--gg-ink);
  padding: 0 12px 0 28px; font-size: 15px; line-height: 26px; white-space: pre-wrap;
  border-radius: 0;
}
.option + .option { margin-top: 26px; }
.option:hover, .option:focus-visible { background: var(--gg-accent-soft); outline-offset: -2px; }
.option::before {
  content: ""; position: absolute; top: 4px; bottom: 4px; left: 15px; width: 3px; border-radius: 2px;
  background: var(--gg-accent); opacity: 0;
}
.option:hover::before, .option:focus-visible::before { opacity: 1; }
.skeleton { height: 52px; margin: 0 12px 26px 28px; border-radius: 6px; background: var(--gg-soft); animation: pulse 1.2s ease-in-out infinite; }
.skeleton:last-child { margin-bottom: 0; }
@keyframes pulse { 50% { opacity: 0.45; } }
@media (prefers-reduced-motion: reduce) { .skeleton { animation: none; } }
.hint { margin: 0; font-size: 12px; color: var(--gg-muted); }
.send-controls { display: flex; flex-direction: column; gap: 4px; padding-top: 10px; border-top: 1px solid var(--gg-line); }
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
.notice:empty { display: none; }
.notice.error { color: var(--gg-bad); }
.notice.success { color: var(--gg-ok); }
.setup { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
`;
}
