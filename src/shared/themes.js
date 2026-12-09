// Looks for the ✨ panel. Each id has CSS in src/content/ui/theme-styles.js.
// `swatch` colours draw the small previews in the panel and on the options page.

/** @typedef {{ id: string, label: string, hint: string, swatch: { bg: string, accent: string } }} ThemeInfo */

/** @type {readonly ThemeInfo[]} */
export const THEMES = Object.freeze([
  { id: 'gogium', label: 'Gõ Giùm', hint: 'Mực tím trên giấy vở ô ly', swatch: { bg: '#fbfbfe', accent: '#5236c4' } },
  { id: 'minimal', label: 'Minimalism', hint: 'Trắng đen, gọn, nhiều khoảng thở', swatch: { bg: '#ffffff', accent: '#111111' } },
  { id: 'neu', label: 'Neumorphism', hint: 'Nổi khối mềm, đổ bóng nhẹ', swatch: { bg: '#e6e9ef', accent: '#5468ff' } },
  { id: 'terminal', label: 'Terminal', hint: 'Chữ xanh trên nền đen, kiểu dòng lệnh', swatch: { bg: '#0b0f0c', accent: '#39ff88' } },
  { id: 'retro', label: 'Retro', hint: 'Viền đậm, bóng cứng, màu nắng', swatch: { bg: '#ffc93c', accent: '#ff6b35' } },
  { id: 'glass', label: 'Liquid Glass', hint: 'Kính mờ trong suốt, bo tròn', swatch: { bg: '#cfe3ff', accent: '#0a6cff' } },
]);

export const DEFAULT_THEME_ID = 'gogium';
