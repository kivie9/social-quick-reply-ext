// Extra looks for the ✨ panel, layered over the base styles in styles.js.
// The host carries data-style="<theme id>" and, on dark pages, data-theme="dark".
// "gogium" is the base look and needs nothing here.

const NOT_BASE = ':host([data-style]:not([data-style="gogium"]))';

export const THEME_CSS = `
/* ===== shared: suggestions as cards instead of ruled notebook lines ===== */
${NOT_BASE} .sheet { background-image: none; border-top: none; gap: 10px; }
${NOT_BASE} .sheet::before { display: none; }
${NOT_BASE} .option-row + .option-row { margin-top: 0; }
${NOT_BASE} .option { padding: 10px 64px 10px 14px; line-height: 1.55; border-radius: var(--gg-radius-sm); }
${NOT_BASE} .option::before { top: 12px; bottom: 12px; left: 0; }
${NOT_BASE} .votes { top: 7px; }
${NOT_BASE} .skeleton { margin: 0; height: 58px; border-radius: var(--gg-radius-sm); }

/* ===== Minimalism ===== */
:host([data-style="minimal"]) {
  --gg-panel: #ffffff; --gg-paper: #ffffff; --gg-ink: #111111; --gg-muted: #707070;
  --gg-line: #ebebeb; --gg-soft: #f5f5f5; --gg-accent: #111111; --gg-accent-soft: #f3f3f3;
  --gg-on-accent: #ffffff; --gg-ok: #1f7a4a; --gg-bad: #c0392b;
  --gg-shadow: 0 0 0 1px rgba(0, 0, 0, 0.07), 0 24px 48px -24px rgba(0, 0, 0, 0.28);
  --gg-radius: 12px; --gg-radius-sm: 6px;
  color-scheme: light;
}
:host([data-style="minimal"][data-theme="dark"]) {
  --gg-panel: #111111; --gg-paper: #111111; --gg-ink: #f2f2f2; --gg-muted: #8c8c8c;
  --gg-line: #262626; --gg-soft: #1c1c1c; --gg-accent: #f2f2f2; --gg-accent-soft: #1d1d1d;
  --gg-on-accent: #111111; --gg-ok: #6fcf97; --gg-bad: #ff7b72;
  --gg-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 24px 48px -24px rgba(0, 0, 0, 0.9);
  color-scheme: dark;
}
:host([data-style="minimal"]) .panel { border: none; }
:host([data-style="minimal"]) .brand { color: var(--gg-ink); font-weight: 600; letter-spacing: 0.02em; }
:host([data-style="minimal"]) .tabs { background: none; padding: 0; gap: 18px; }
:host([data-style="minimal"]) .tab { padding: 4px 0; border-radius: 0; border-bottom: 1.5px solid transparent; }
:host([data-style="minimal"]) .tab[aria-selected="true"] { background: none; box-shadow: none; border-bottom-color: var(--gg-ink); }
:host([data-style="minimal"]) .tpl[aria-pressed="true"] .tpl-address { color: var(--gg-ink); }
:host([data-style="minimal"]) .tpl::before { border-width: 1px; }
:host([data-style="minimal"]) .tpl[aria-pressed="true"]::before { border-width: 4px; }
:host([data-style="minimal"]) .results { background: var(--gg-panel); }
:host([data-style="minimal"]) .sheet { gap: 0; }
:host([data-style="minimal"]) .option-row + .option-row { border-top: 1px solid var(--gg-line); }
:host([data-style="minimal"]) .option { padding: 12px 64px 12px 12px; }
:host([data-style="minimal"]) .option::before { display: none; }
:host([data-style="minimal"]) .option:hover, :host([data-style="minimal"]) .option:focus-visible { background: var(--gg-soft); }
:host([data-style="minimal"]) .skeleton { margin-bottom: 10px; }
:host([data-style="minimal"]) .btn { border-radius: var(--gg-radius-sm); }
:host([data-style="minimal"]) .btn:hover { border-color: var(--gg-ink); color: var(--gg-ink); }
:host([data-style="minimal"]) .btn.primary:hover { color: var(--gg-on-accent); }
:host([data-style="minimal"]) .trigger { border-color: var(--gg-line); color: var(--gg-ink); }

/* ===== Neumorphism ===== */
:host([data-style="neu"]) {
  --gg-panel: #e6e9ef; --gg-paper: #e6e9ef; --gg-ink: #2d3340; --gg-muted: #687083;
  --gg-line: rgba(45, 51, 64, 0.08); --gg-soft: #e6e9ef; --gg-accent: #5468ff; --gg-accent-soft: #e6e9ef;
  --gg-on-accent: #ffffff; --gg-ok: #2f8f5b; --gg-bad: #d04a3d;
  --neu-hi: #ffffff; --neu-lo: #b6bdcb;
  --gg-shadow: 14px 14px 32px rgba(140, 150, 170, 0.55), -10px -10px 26px rgba(255, 255, 255, 0.9);
  --gg-radius: 26px; --gg-radius-sm: 16px;
  --gg-font: "Nunito", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  color-scheme: light;
}
:host([data-style="neu"][data-theme="dark"]) {
  --gg-panel: #2b2f37; --gg-paper: #2b2f37; --gg-ink: #e3e6ee; --gg-muted: #9098a8;
  --gg-line: rgba(255, 255, 255, 0.05); --gg-soft: #2b2f37; --gg-accent: #8c9bff; --gg-accent-soft: #2b2f37;
  --gg-on-accent: #161a24; --gg-ok: #74d39a; --gg-bad: #ff8f85;
  --neu-hi: #363b45; --neu-lo: #1d2026;
  --gg-shadow: 14px 14px 32px rgba(0, 0, 0, 0.6), -8px -8px 22px rgba(62, 68, 80, 0.45);
  color-scheme: dark;
}
:host([data-style="neu"]) {
  --neu-out: 6px 6px 14px var(--neu-lo), -6px -6px 14px var(--neu-hi);
  --neu-out-sm: 3px 3px 7px var(--neu-lo), -3px -3px 7px var(--neu-hi);
  --neu-in: inset 3px 3px 7px var(--neu-lo), inset -3px -3px 7px var(--neu-hi);
}
:host([data-style="neu"]) .panel { border: none; }
:host([data-style="neu"]) .header { border-bottom: none; padding: 14px 14px 8px 22px; }
:host([data-style="neu"]) .tabs { background: var(--gg-panel); box-shadow: var(--neu-in); border-radius: 14px; padding: 4px; }
:host([data-style="neu"]) .tab { border-radius: 10px; }
:host([data-style="neu"]) .tab[aria-selected="true"] { background: var(--gg-panel); box-shadow: var(--neu-out-sm); color: var(--gg-accent); }
:host([data-style="neu"]) .icon-btn { border-radius: 50%; }
:host([data-style="neu"]) .icon-btn:hover { background: var(--gg-panel); box-shadow: var(--neu-out-sm); }
:host([data-style="neu"]) .tpl-list { gap: 8px; }
:host([data-style="neu"]) .tpl { padding-top: 8px; padding-bottom: 8px; }
:host([data-style="neu"]) .tpl::before { top: 11px; border: none; box-shadow: var(--neu-in); width: 14px; height: 14px; }
:host([data-style="neu"]) .tpl:hover { background: var(--gg-panel); box-shadow: var(--neu-out-sm); }
:host([data-style="neu"]) .tpl[aria-pressed="true"] { background: var(--gg-panel); box-shadow: var(--neu-in); }
:host([data-style="neu"]) .tpl[aria-pressed="true"]::before { border: none; background: var(--gg-accent); box-shadow: 0 0 8px var(--gg-accent); }
:host([data-style="neu"]) .content.split .results { border-left: none; border-top: none; }
:host([data-style="neu"]) .sheet { gap: 14px; padding: 4px; }
:host([data-style="neu"]) .option { background: var(--gg-panel); box-shadow: var(--neu-out-sm); transition: box-shadow 0.15s; }
:host([data-style="neu"]) .option::before { display: none; }
:host([data-style="neu"]) .option:hover, :host([data-style="neu"]) .option:focus-visible { background: var(--gg-panel); box-shadow: var(--neu-out); color: var(--gg-accent); }
:host([data-style="neu"]) .option:active { box-shadow: var(--neu-in); }
:host([data-style="neu"]) .skeleton { background: var(--gg-panel); box-shadow: var(--neu-in); }
:host([data-style="neu"]) .btn { border: none; background: var(--gg-panel); box-shadow: var(--neu-out-sm); padding: 7px 16px; }
:host([data-style="neu"]) .btn:hover { color: var(--gg-accent); }
:host([data-style="neu"]) .btn:active { box-shadow: var(--neu-in); }
:host([data-style="neu"]) .btn.primary { background: var(--gg-accent); color: var(--gg-on-accent); }
:host([data-style="neu"]) .field select, :host([data-style="neu"]) .field input[type="text"] { border: none; box-shadow: var(--neu-in); border-radius: 12px; }
:host([data-style="neu"]) .switch-track { background: var(--gg-panel); box-shadow: var(--neu-in); }
:host([data-style="neu"]) .switch input:checked + .switch-track { background: var(--gg-accent); }
:host([data-style="neu"]) .send-controls { border-top: none; }
:host([data-style="neu"]) .vote:hover, :host([data-style="neu"]) .vote[aria-pressed="true"] { background: var(--gg-panel); box-shadow: var(--neu-out-sm); }
:host([data-style="neu"]) .trigger { border: none; box-shadow: var(--neu-out-sm); }
:host([data-style="neu"]) .theme-bar { border-bottom: none; }
:host([data-style="neu"]) .theme-chip { border: none; box-shadow: var(--neu-out-sm); }
:host([data-style="neu"]) .theme-chip[aria-pressed="true"] { box-shadow: var(--neu-in); }

/* ===== Terminal / CLI (always dark) ===== */
:host([data-style="terminal"]) {
  --gg-panel: #0b0f0c; --gg-paper: #0b0f0c; --gg-ink: #b8f5c8; --gg-muted: #5f8a6c;
  --gg-line: #1f3a28; --gg-soft: #112016; --gg-accent: #39ff88; --gg-accent-soft: rgba(57, 255, 136, 0.1);
  --gg-on-accent: #04140a; --gg-ok: #39ff88; --gg-bad: #ff5f56;
  --gg-shadow: 0 20px 50px -10px rgba(0, 0, 0, 0.75), 0 0 40px -12px rgba(57, 255, 136, 0.3);
  --gg-radius: 6px; --gg-radius-sm: 3px;
  --gg-font: ui-monospace, "Cascadia Code", "JetBrains Mono", Consolas, "Courier New", monospace;
  color-scheme: dark;
}
:host([data-style="terminal"]) .panel {
  font-size: 13px;
  background-image: repeating-linear-gradient(to bottom, rgba(57, 255, 136, 0.035) 0 1px, transparent 1px 3px);
}
:host([data-style="terminal"]) .header { border-bottom-style: dashed; }
:host([data-style="terminal"]) .brand { text-transform: lowercase; text-shadow: 0 0 8px rgba(57, 255, 136, 0.55); }
:host([data-style="terminal"]) .brand::before { content: "~/"; color: var(--gg-muted); text-shadow: none; }
:host([data-style="terminal"]) .brand::after { content: "\\258B"; margin-left: 3px; animation: gg-blink 1s steps(1) infinite; }
@keyframes gg-blink { 50% { opacity: 0; } }
:host([data-style="terminal"]) .tabs { background: none; border: 1px solid var(--gg-line); border-radius: 4px; }
:host([data-style="terminal"]) .tab { border-radius: 2px; font-size: 12px; }
:host([data-style="terminal"]) .tab[aria-selected="true"] { background: var(--gg-accent); color: var(--gg-on-accent); box-shadow: none; }
:host([data-style="terminal"]) .tpl { padding-left: 42px; }
:host([data-style="terminal"]) .tpl::before {
  content: "[ ]"; width: auto; height: auto; top: 6px; left: 10px; border: none; border-radius: 0;
  color: var(--gg-muted); font-size: 13px; line-height: 1.35;
}
:host([data-style="terminal"]) .tpl[aria-pressed="true"]::before { content: "[x]"; border: none; color: var(--gg-accent); }
:host([data-style="terminal"]) .tpl[aria-pressed="true"] { background: var(--gg-accent-soft); }
:host([data-style="terminal"]) .tpl-name { font-size: 13px; }
:host([data-style="terminal"]) .occasion::before { content: "# "; }
:host([data-style="terminal"]) .results { background: transparent; }
:host([data-style="terminal"]) .content.split .results { border-top-style: dashed; }
:host([data-style="terminal"]) .option { padding-left: 28px; font-size: 13.5px; }
:host([data-style="terminal"]) .option::before {
  content: ">"; background: none; width: auto; top: 10px; bottom: auto; left: 10px; border-radius: 0;
  color: var(--gg-accent); opacity: 0.45;
}
:host([data-style="terminal"]) .option:hover::before, :host([data-style="terminal"]) .option:focus-visible::before { opacity: 1; }
:host([data-style="terminal"]) .option:hover, :host([data-style="terminal"]) .option:focus-visible { color: var(--gg-accent); }
:host([data-style="terminal"]) .btn { border-radius: 3px; background: transparent; font-size: 12.5px; padding: 4px 10px; }
:host([data-style="terminal"]) .btn::before { content: "[ "; color: var(--gg-muted); }
:host([data-style="terminal"]) .btn::after { content: " ]"; color: var(--gg-muted); }
:host([data-style="terminal"]) .btn:hover { background: var(--gg-accent-soft); }
:host([data-style="terminal"]) .btn.primary { background: var(--gg-accent); }
:host([data-style="terminal"]) .btn.primary::before, :host([data-style="terminal"]) .btn.primary::after { color: inherit; }
:host([data-style="terminal"]) .field select, :host([data-style="terminal"]) .field input[type="text"] { border-radius: 3px; background: #07100a; }
:host([data-style="terminal"]) .switch-track { border-radius: 3px; background: var(--gg-soft); box-shadow: inset 0 0 0 1px var(--gg-line); }
:host([data-style="terminal"]) .switch-track::after { border-radius: 2px; background: var(--gg-ink); box-shadow: none; }
:host([data-style="terminal"]) .switch input:checked + .switch-track::after { background: var(--gg-on-accent); }
:host([data-style="terminal"]) .send-controls { border-top-style: dashed; }
:host([data-style="terminal"]) .trigger { border-radius: 6px; box-shadow: 0 0 10px rgba(57, 255, 136, 0.35); }
:host([data-style="terminal"]) .theme-chip { border-radius: 3px; }
@media (prefers-reduced-motion: reduce) { :host([data-style="terminal"]) .brand::after { animation: none; } }

/* ===== Retro ===== */
:host([data-style="retro"]) {
  --gg-panel: #fff6e5; --gg-paper: #fff6e5; --gg-ink: #1d1a16; --gg-muted: #6e6253;
  --gg-line: #1d1a16; --gg-soft: #ffe9c2; --gg-accent: #ff6b35; --gg-accent-soft: #ffd8a8;
  --gg-on-accent: #1d1a16; --gg-ok: #2a7d4f; --gg-bad: #c8331f;
  --retro-head: #ffc93c; --retro-dot: #f2dcb4;
  --gg-shadow: 6px 6px 0 #1d1a16;
  --gg-radius: 14px; --gg-radius-sm: 10px;
  --gg-font: "Trebuchet MS", "Segoe UI", system-ui, sans-serif;
  color-scheme: light;
}
:host([data-style="retro"][data-theme="dark"]) {
  --gg-panel: #24203a; --gg-paper: #24203a; --gg-ink: #fff3dc; --gg-muted: #bfb29b;
  --gg-line: #fff3dc; --gg-soft: #332d52; --gg-accent: #ff8a5b; --gg-accent-soft: #4a3a5c;
  --gg-on-accent: #1d1a16; --gg-ok: #7ee2a8; --gg-bad: #ff8f85;
  --retro-head: #3d3466; --retro-dot: #2f2a4b;
  --gg-shadow: 6px 6px 0 #ff8a5b;
  color-scheme: dark;
}
:host([data-style="retro"]) .panel { border: 2.5px solid var(--gg-line); }
:host([data-style="retro"]) .header { border-bottom: 2.5px solid var(--gg-line); background: var(--retro-head); }
:host([data-style="retro"]) .brand { color: var(--gg-ink); font-weight: 800; font-style: italic; text-transform: uppercase; letter-spacing: 0.04em; }
:host([data-style="retro"]) .tabs { background: var(--gg-panel); border: 2px solid var(--gg-line); border-radius: 999px; }
:host([data-style="retro"]) .tab { border-radius: 999px; font-weight: 700; color: var(--gg-ink); }
:host([data-style="retro"]) .tab[aria-selected="true"] { background: var(--gg-ink); color: var(--gg-panel); box-shadow: none; }
:host([data-style="retro"]) .icon-btn { color: var(--gg-ink); }
:host([data-style="retro"]) .icon-btn:hover { background: var(--gg-panel); box-shadow: inset 0 0 0 2px var(--gg-line); }
:host([data-style="retro"]) .tpl { border: 2px solid transparent; }
:host([data-style="retro"]) .tpl::before { border: 2px solid var(--gg-line); }
:host([data-style="retro"]) .tpl[aria-pressed="true"] { background: var(--gg-accent-soft); border-color: var(--gg-line); box-shadow: 3px 3px 0 var(--gg-line); }
:host([data-style="retro"]) .tpl[aria-pressed="true"]::before { border: 2px solid var(--gg-line); background: var(--gg-accent); }
:host([data-style="retro"]) .tpl[aria-pressed="true"] .tpl-address { color: var(--gg-ink); font-weight: 600; }
:host([data-style="retro"]) .badge { border-width: 2px; }
:host([data-style="retro"]) .results {
  background-color: var(--gg-paper);
  background-image: radial-gradient(var(--retro-dot) 1.3px, transparent 1.3px); background-size: 14px 14px;
}
:host([data-style="retro"]) .content.split .results { border-left: 2.5px solid var(--gg-line); }
@container (max-width: 600px) { :host([data-style="retro"]) .content.split .results { border-left: none; border-top: 2.5px solid var(--gg-line); } }
:host([data-style="retro"]) .sheet { gap: 12px; padding: 0 4px 4px 0; }
:host([data-style="retro"]) .option {
  background: var(--gg-panel); border: 2px solid var(--gg-line); box-shadow: 3px 3px 0 var(--gg-line);
  transition: transform 0.1s, box-shadow 0.1s;
}
:host([data-style="retro"]) .option::before { display: none; }
:host([data-style="retro"]) .option:hover, :host([data-style="retro"]) .option:focus-visible {
  background: var(--gg-accent-soft); transform: translate(-1px, -1px); box-shadow: 5px 5px 0 var(--gg-line);
}
:host([data-style="retro"]) .option:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--gg-line); }
:host([data-style="retro"]) .votes { top: 8px; }
:host([data-style="retro"]) .skeleton { border: 2px solid var(--gg-line); background: var(--gg-soft); }
:host([data-style="retro"]) .btn {
  border: 2px solid var(--gg-line); font-weight: 700; box-shadow: 3px 3px 0 var(--gg-line);
  transition: transform 0.1s, box-shadow 0.1s;
}
:host([data-style="retro"]) .btn:hover { color: var(--gg-ink); border-color: var(--gg-line); background: var(--gg-soft); transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--gg-line); }
:host([data-style="retro"]) .btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--gg-line); }
:host([data-style="retro"]) .btn.primary { background: var(--gg-accent); color: var(--gg-on-accent); border-color: var(--gg-line); }
:host([data-style="retro"]) .btn.primary:hover { filter: none; color: var(--gg-on-accent); }
:host([data-style="retro"]) .field select, :host([data-style="retro"]) .field input[type="text"] { border: 2px solid var(--gg-line); }
:host([data-style="retro"]) .switch-track { background: var(--gg-soft); box-shadow: 0 0 0 2px var(--gg-line); }
:host([data-style="retro"]) .switch-track::after { background: var(--gg-ink); box-shadow: none; }
:host([data-style="retro"]) .switch input:checked + .switch-track { background: var(--gg-accent); }
:host([data-style="retro"]) .send-controls { border-top: 2px dashed var(--gg-line); }
:host([data-style="retro"]) .trigger { border: 2px solid var(--gg-line); box-shadow: 2px 2px 0 var(--gg-line); background: var(--retro-head); color: var(--gg-ink); }
:host([data-style="retro"]) .theme-bar { border-bottom: 2.5px solid var(--gg-line); }
:host([data-style="retro"]) .theme-chip { border: 2px solid var(--gg-line); font-weight: 700; }
:host([data-style="retro"]) .theme-chip[aria-pressed="true"] { background: var(--gg-accent-soft); color: var(--gg-ink); box-shadow: 2px 2px 0 var(--gg-line); }
@media (prefers-reduced-motion: reduce) { :host([data-style="retro"]) .option, :host([data-style="retro"]) .btn { transition: none; } }

/* ===== Liquid Glass ===== */
:host([data-style="glass"]) {
  --gg-panel: rgba(255, 255, 255, 0.5); --gg-paper: transparent; --gg-ink: #14161c; --gg-muted: #555b6b;
  --gg-line: rgba(20, 30, 60, 0.1); --gg-soft: rgba(255, 255, 255, 0.45); --gg-accent: #0a6cff; --gg-accent-soft: rgba(10, 108, 255, 0.12);
  --gg-on-accent: #ffffff; --gg-ok: #14804a; --gg-bad: #d23a2e;
  --gg-bar: rgba(244, 248, 255, 0.94);
  --glass-edge: rgba(255, 255, 255, 0.75); --glass-fill: rgba(255, 255, 255, 0.4); --glass-field: rgba(255, 255, 255, 0.72);
  --glass-sheen: linear-gradient(135deg, rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.05) 55%, rgba(200, 220, 255, 0.25));
  --gg-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 24px 60px -14px rgba(20, 30, 60, 0.4), 0 0 0 0.5px rgba(0, 0, 0, 0.08);
  --gg-radius: 26px; --gg-radius-sm: 18px;
  --gg-font: "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif;
  color-scheme: light;
}
:host([data-style="glass"][data-theme="dark"]) {
  --gg-panel: rgba(28, 30, 38, 0.55); --gg-ink: #f3f5fa; --gg-muted: #a6acbb;
  --gg-line: rgba(255, 255, 255, 0.1); --gg-soft: rgba(255, 255, 255, 0.08); --gg-accent: #5aa8ff; --gg-accent-soft: rgba(90, 168, 255, 0.18);
  --gg-on-accent: #06142b; --gg-ok: #74d39a; --gg-bad: #ff8f85;
  --gg-bar: rgba(30, 32, 42, 0.95);
  --glass-edge: rgba(255, 255, 255, 0.2); --glass-fill: rgba(255, 255, 255, 0.07); --glass-field: rgba(255, 255, 255, 0.14);
  --glass-sheen: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0) 55%, rgba(120, 160, 255, 0.08));
  --gg-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 24px 60px -12px rgba(0, 0, 0, 0.65), 0 0 0 0.5px rgba(255, 255, 255, 0.1);
  color-scheme: dark;
}
:host([data-style="glass"]) .panel {
  background: var(--glass-sheen), var(--gg-panel);
  -webkit-backdrop-filter: blur(28px) saturate(180%); backdrop-filter: blur(28px) saturate(180%);
  border: 1px solid var(--glass-edge);
}
:host([data-style="glass"]) .header, :host([data-style="glass"]) .results-foot { -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); }
:host([data-style="glass"]) .brand { background: linear-gradient(90deg, #0a6cff, #a259ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
:host([data-style="glass"][data-theme="dark"]) .brand { background-image: linear-gradient(90deg, #5aa8ff, #c69bff); }
:host([data-style="glass"]) .tabs { background: var(--glass-fill); box-shadow: inset 0 0 0 1px var(--glass-edge); border-radius: 999px; }
:host([data-style="glass"]) .tab { border-radius: 999px; }
:host([data-style="glass"]) .tab[aria-selected="true"] { background: var(--glass-field); box-shadow: 0 2px 10px rgba(20, 30, 60, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.7); }
:host([data-style="glass"]) .icon-btn { border-radius: 50%; }
:host([data-style="glass"]) .icon-btn:hover { background: var(--glass-fill); }
:host([data-style="glass"]) .tpl { border-radius: 16px; }
:host([data-style="glass"]) .tpl:hover { background: var(--glass-fill); }
:host([data-style="glass"]) .tpl[aria-pressed="true"] { background: var(--gg-accent-soft); border-color: var(--glass-edge); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5); }
:host([data-style="glass"]) .results { background: transparent; }
:host([data-style="glass"]) .option {
  background: var(--glass-fill); border: 1px solid var(--glass-edge);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 6px 18px -10px rgba(20, 30, 60, 0.35);
  transition: background 0.15s, transform 0.15s;
}
:host([data-style="glass"]) .option::before { display: none; }
:host([data-style="glass"]) .option:hover, :host([data-style="glass"]) .option:focus-visible { background: var(--glass-field); transform: translateY(-1px); }
:host([data-style="glass"]) .skeleton { background: var(--glass-fill); }
:host([data-style="glass"]) .btn { background: var(--glass-fill); border-color: var(--glass-edge); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5); }
:host([data-style="glass"]) .btn:hover { background: var(--glass-field); border-color: var(--glass-edge); }
:host([data-style="glass"]) .btn.primary { background: linear-gradient(180deg, #3d8bff, #0a6cff); border-color: transparent; color: #ffffff; }
:host([data-style="glass"]) .btn.primary:hover { color: #ffffff; }
:host([data-style="glass"]) .field select, :host([data-style="glass"]) .field input[type="text"] { background: var(--glass-field); border-color: var(--glass-edge); border-radius: 12px; }
:host([data-style="glass"]) .switch-track { background: rgba(120, 120, 128, 0.32); }
:host([data-style="glass"]) .switch input:checked + .switch-track { background: #34c759; }
:host([data-style="glass"]) .trigger {
  background: var(--gg-panel); border-color: var(--glass-edge);
  -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
}
:host([data-style="glass"]) .theme-chip { background: var(--glass-fill); border-color: var(--glass-edge); }
@media (prefers-reduced-motion: reduce) { :host([data-style="glass"]) .option { transition: none; } }
`;
