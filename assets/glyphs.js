// FOCUS drawing language: hairline icons on a 24 px grid and the model glyphs used in diagrams.
// Shapes not listed here keep the bundled Lucide paths (see licenses.txt), drawn with a finer stroke.
const glyphFill = {fill: 'currentColor', stroke: 'none'};
Object.assign(symbols, {
  Video: [['rect', {x: 3, y: 5, width: 13, height: 14, rx: 2}], ['path', {d: 'm16 10 5-3v10l-5-3z'}]],
  Grid3x3: [['rect', {x: 3.5, y: 3.5, width: 17, height: 17, rx: 1.2}], ['path', {d: 'M9.17 3.5v17M14.83 3.5v17M3.5 9.17h17M3.5 14.83h17', 'stroke-opacity': '.55'}],
    ['rect', {x: 9.17, y: 9.17, width: 5.66, height: 5.66, fill: 'currentColor', 'fill-opacity': '.32', stroke: 'none'}]],
  Route: [['path', {d: 'M5.5 18.5v-6.5h6.5V5.5h4.2'}], ['circle', {cx: 5.5, cy: 18.5, r: 2, ...glyphFill}], ['circle', {cx: 18.4, cy: 5.5, r: 2.1, fill: 'none'}]],
  ArrowRight: [['path', {d: 'M3.5 12h16.2'}], ['path', {d: 'M16.4 8.7 19.7 12l-3.3 3.3'}]],
  ArrowUpRight: [['path', {d: 'M7.5 16.5l9-9'}], ['path', {d: 'M9.5 7.5h7v7'}]],
  Play: [['path', {d: 'M8.2 6.1v11.8c0 .5.5.8.9.5l9.3-5.9c.4-.3.4-.8 0-1.1L9.1 5.6c-.4-.3-.9 0-.9.5z', ...glyphFill}]],
  Pause: [['rect', {x: 7.2, y: 5.6, width: 3, height: 12.8, rx: .7, ...glyphFill}], ['rect', {x: 13.8, y: 5.6, width: 3, height: 12.8, rx: .7, ...glyphFill}]],
  SkipBack: [['path', {d: 'M6.5 6.5v11'}], ['path', {d: 'M17.5 7.1v9.8c0 .4-.5.7-.8.4l-6.9-4.9c-.3-.2-.3-.6 0-.8l6.9-4.9c.3-.3.8 0 .8.4z', ...glyphFill}]],
  SkipForward: [['path', {d: 'M17.5 6.5v11'}], ['path', {d: 'M6.5 7.1v9.8c0 .4.5.7.8.4l6.9-4.9c.3-.2.3-.6 0-.8L7.3 6.7c-.3-.3-.8 0-.8.4z', ...glyphFill}]],
  RotateCcw: [['path', {d: 'M5 12a7 7 0 1 0 2.05-4.95L5 9.1'}], ['path', {d: 'M5 5v4.1h4.1'}]],
  FileText: [['path', {d: 'M6.5 3.5h7.6l3.4 3.4v13.6h-11z'}], ['path', {d: 'M13.8 3.5v3.7h3.7'}], ['path', {d: 'M9 11.5h6M9 14.5h6M9 17.5h3.5', 'stroke-opacity': '.6'}]],
  Quote: [['path', {d: 'M9.2 4.5c-1.9 0-2.7.9-2.7 2.7v2.2c0 1.4-.7 2.2-2 2.6 1.3.4 2 1.2 2 2.6v2.2c0 1.8.8 2.7 2.7 2.7'}],
    ['path', {d: 'M14.8 4.5c1.9 0 2.7.9 2.7 2.7v2.2c0 1.4.7 2.2 2 2.6-1.3.4-2 1.2-2 2.6v2.2c0 1.8-.8 2.7-2.7 2.7'}]],
  Maximize2: [['path', {d: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'}]],
  Check: [['path', {d: 'M5 12.6l4.4 4.4L19 7.4'}]],
  X: [['path', {d: 'M6.8 6.8l10.4 10.4M17.2 6.8 6.8 17.2'}]],
  Menu: [['path', {d: 'M4 9h16M4 15h16'}]],
  Download: [['path', {d: 'M12 4v11'}], ['path', {d: 'M7.8 11 12 15.2 16.2 11'}], ['path', {d: 'M5 19.5h14'}]]
});
icon = function (name) {
  const elements = (symbols[name] || []).map(([tag, attrs]) => '<' + tag + ' ' + Object.entries(attrs).map(([k, v]) => k + '="' + v + '"').join(' ') + '></' + tag + '>').join('');
  return '<svg data-lucide="' + name + '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + elements + '</svg>';
};

// Diagram glyphs. Frozen weights are hatched; the LoRA path is the low-rank bottleneck A → r → B.
let glyphId = 0;
function glyph(name) {
  const id = 'g' + (++glyphId);
  if (name === 'llm') return '<svg class="g-llm" viewBox="0 0 92 56" aria-hidden="true">' +
    '<defs><pattern id="' + id + '" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V4" stroke="currentColor" stroke-width=".9" stroke-opacity=".32"/></pattern></defs>' +
    '<rect class="w" x="3" y="5" width="48" height="46" rx="2.5" fill="url(#' + id + ')"/>' +
    '<path class="layers" d="M3 14.2h48M3 23.4h48M3 32.6h48M3 41.8h48"/>' +
    '<g class="pass"><rect x="3" y="41.8" width="48" height="9.2" rx="1"/></g>' +
    '<path class="plus" d="M56.5 28h5M59 25.5v5"/>' +
    '<path class="lora" d="M66 5h22l-8.2 19.5h-5.6z M74.2 31.5h5.6L88 51H66z"/>' +
    '<path class="rank" d="M77 24.5v7"/>' +
    '</svg>';
  if (name === 'loop') return '<svg class="g-loop" viewBox="0 0 64 56" aria-hidden="true">' +
    '<circle class="track" cx="32" cy="28" r="20"/>' +
    '<path class="arc" d="M32 8a20 20 0 1 1-18.8 13.2"/>' +
    '<path class="head" d="M10 22.9 13.5 20.4 14.6 24.5"/>' +
    '<g class="spinner"><circle class="bead" cx="32" cy="8" r="2.7"/></g>' +
    '<text x="31" y="33.5" class="f">f<tspan dx="1" dy="3.5">θ</tspan></text>' +
    '</svg>';
  if (name === 'field') {
    let dots = '';
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      const v = (Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1, s = 1.4 + Math.abs(v) * 2.2;
      dots += '<circle cx="' + (5 + c * 8) + '" cy="' + (5 + r * 8) + '" r="' + s.toFixed(2) + '" style="--k:' + ((r + c) % 6) + '"/>';
    }
    return '<svg class="g-field" viewBox="0 0 50 50" aria-hidden="true">' + dots + '</svg>';
  }
  return '';
}
// Fill any placeholder that names a glyph.
document.querySelectorAll('[data-glyph]').forEach(el => el.innerHTML = glyph(el.dataset.glyph));
