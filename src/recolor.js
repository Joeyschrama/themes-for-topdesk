/*
 * Colour translation engine.
 *
 * TOPdesk paints most of its interface with generated class names that change between
 * releases, so instead of targeting them this rewrites the colour *values* found in the
 * page's stylesheets and inline styles. Every replacement keeps the original colour as
 * its fallback, so removing the html[data-tdm] attribute restores the page instantly.
 */
'use strict';

globalThis.TDM = globalThis.TDM || (() => {
  const NAMED = {
    white: '#fff', black: '#000', whitesmoke: '#f5f5f5', silver: '#c0c0c0',
    grey: '#808080', gray: '#808080', lightgrey: '#d3d3d3', lightgray: '#d3d3d3',
    darkgrey: '#a9a9a9', darkgray: '#a9a9a9', dimgrey: '#696969', dimgray: '#696969',
    navy: '#000080', darkblue: '#00008b', blue: '#0000ff', red: '#ff0000'
  };
  const COLOR = `#[0-9a-f]{3,8}\\b|rgba?\\([^()]*\\)|\\b(?:${Object.keys(NAMED).join('|')})\\b`;
  // url(...) is matched first so that file names are never mistaken for colours.
  const IN_VALUE = new RegExp(`url\\([^)]*\\)|${COLOR}`, 'gi');

  const PROPERTIES = [
    ['color', 'fg'], ['fill', 'fg'], ['background-color', 'bg'], ['background-image', 'bg'],
    ['border-top-color', 'border'], ['border-right-color', 'border'],
    ['border-bottom-color', 'border'], ['border-left-color', 'border'],
    ['outline-color', 'border'], ['stroke', 'stroke'], ['box-shadow', 'shadow']
  ];

  function parse(text) {
    const value = NAMED[text.toLowerCase()] || text;
    if (value[0] === '#') {
      let hex = value.slice(1);
      if (hex.length < 5) hex = [...hex].map((c) => c + c).join('');
      if (hex.length !== 6 && hex.length !== 8) return null;
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return [r, g, b, hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : 1];
    }
    if (!/^rgba?\(/i.test(value)) return null;
    const [r, g, b, a = 1] = (value.match(/[\d.]+/g) || []).map(Number);
    return b === undefined ? null : [r, g, b, a > 1 ? a / 100 : a];
  }

  function hueOf(r, g, b, max, min) {
    if (max === min) return 0;
    const d = max - min;
    const h = max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d;
    return (h * 60 + 360) % 360;
  }

  // Too bright for light text on top (amber, green, orange).
  const isBright = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.45;
  const themed = (name, original) => `var(--tdm-${name}, ${original})`;
  // Colourful fills and lines keep their hue and take the preset's lightness and chroma, in
  // OKLCH: mixing into a blue-grey surface instead turns gold into olive mud. With the theme
  // off the variables are unset, so the channel keywords give back the original colour.
  const retoned = (lightness, chroma, original) =>
    `oklch(from ${original} min(l, var(--tdm-${lightness}-l, l)) min(c, var(--tdm-${chroma}-c, c)) h)`;

  /** Returns the themed replacement for one colour, or null to leave it alone. */
  function map(role, original) {
    const rgba = parse(original);
    if (!rgba) return null;
    const [r, g, b, a] = rgba;
    if (a === 0) return null;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const light = (max + min) / 510;
    const chroma = (max - min) / 255;
    const hue = hueOf(r, g, b, max, min);
    const blue = hue >= 180 && hue <= 250; // TOPdesk teal and the various link blues

    if (role === 'bg') {
      if (chroma < 0.04 || (chroma < 0.15 && light < 0.75)) {
        if (light < 0.2) return null; // black overlays stay black
        const name = light >= 0.99 ? 'surface'
          : light >= 0.955 ? 'bg'
          : light >= 0.9 ? 'surface-2'
          : light >= 0.65 ? 'surface-3'
          : light >= 0.45 ? 'mid'
          : 'shade';
        if (a === 1) return themed(name, original);
        if (light < 0.5) return null;
        return `color-mix(in srgb, ${themed(name, `rgb(${r}, ${g}, ${b})`)} ${Math.round(a * 100)}%, transparent)`;
      }
      if (a < 1) return null; // translucent tints already work on dark surfaces
      if (light >= 0.75) return retoned('tint', 'tint', original);
      if (light < 0.3) {
        if (!blue) return retoned('fill', 'fill', original);
        return themed(light < 0.15 ? 'nav-deep' : 'nav', original); // brand navigation
      }
      if (isBright(r, g, b)) return retoned('fill', 'fill', original); // deepen, keeping the hue
      return blue ? themed('accent-strong', original) : null;
    }

    if (role === 'fg') {
      if (chroma < 0.15) {
        if (light >= 0.75) return null; // already light: sits on a dark or coloured surface
        return themed(light <= 0.3 ? 'text' : 'text-2', original);
      }
      if (light >= 0.72) return null;
      if (blue) return themed('accent', original);
      // Dark originals need more of the light text colour to stay readable.
      const keep = light < 0.3 ? 'keep-dark' : 'keep';
      return `color-mix(in srgb, ${original} var(--tdm-${keep}, 100%), var(--tdm-text, ${original}))`;
    }

    if (role === 'border' || role === 'stroke') {
      if (a < 1) return null;
      if (chroma < 0.15) {
        return themed(light >= 0.99 ? 'surface' : light >= 0.8 ? 'border' : 'border-strong', original);
      }
      // A bright outline is deepened with its fill; strokes (chart lines) keep their colour.
      if (light >= 0.75 || (role === 'border' && !blue && isBright(r, g, b))) return retoned('line', 'fill', original);
      return blue ? themed('accent', original) : null;
    }

    // Shadows: light ones would glow on a dark background.
    if (chroma < 0.15) return light > 0.2 ? themed('shadow', original) : null;
    return blue ? themed('accent', original) : null;
  }

  /** Rewrites the colours of one CSSStyleDeclaration (a stylesheet rule or element.style). */
  function recolor(style) {
    for (const [property, role] of PROPERTIES) {
      const value = style.getPropertyValue(property);
      // var() means it is either already translated or driven by design system tokens.
      if (!value || value.includes('var(')) continue;
      let next;
      if (property === 'background-image' || property === 'box-shadow') {
        if (property === 'background-image' && !value.includes('gradient(')) continue;
        next = value.replace(IN_VALUE, (token) => (/^url\(/i.test(token) ? token : map(role, token) || token));
      } else {
        next = map(role, value.trim());
      }
      if (next && next !== value) style.setProperty(property, next, style.getPropertyPriority(property));
    }
  }

  const seenSheets = new WeakMap(); // stylesheet -> { count, imports, groups }
  const seenRules = new WeakSet(); // so appending a rule does not re-translate all the others

  // Collects what sheet() has to check again later: @imports, and the length of each nested rule
  // list (@media and the like). Every style rule has such a list too, for CSS nesting, but nearly
  // all are empty. Those are skipped to keep the check cheap, so the first rule nested in one
  // later is only found once something else in the sheet changes.
  function walk(rules, seen) {
    for (const rule of rules) {
      if ('href' in rule && 'styleSheet' in rule) seen.imports.push(rule);
      if (rule.style && !seenRules.has(rule)) {
        seenRules.add(rule);
        recolor(rule.style);
      }
      const nested = rule.cssRules;
      if (!nested || (rule.style && !nested.length)) continue;
      seen.groups.push({ rules: nested, count: nested.length });
      walk(nested, seen);
    }
  }

  function sheet(stylesheet) {
    let rules;
    try {
      rules = stylesheet.cssRules;
    } catch {
      return; // cross-origin or still loading
    }
    let seen = seenSheets.get(stylesheet);
    if (!seen || seen.count !== rules.length || seen.groups.some((group) => group.count !== group.rules.length)) {
      seen = { count: rules.length, imports: [], groups: [] };
      walk(rules, seen);
      seenSheets.set(stylesheet, seen);
    }
    // Checked every time: an @import can finish loading after its parent was processed.
    for (const rule of seen.imports) if (rule.styleSheet) sheet(rule.styleSheet);
  }

  // Editor content is saved back into tickets, also when it was first shown read-only.
  const EDITABLE = '[contenteditable], .cke_editable, .mce-content-body, .ck-editor__editable';
  const isEditor = (el) => el.isContentEditable || Boolean(el.closest?.(EDITABLE));

  function element(el) {
    if (!el.style || !['style', 'bgcolor', 'color', 'fill'].some((name) => el.hasAttribute(name))) return;
    if (isEditor(el)) return; // never write into editor content
    for (const [attribute, property, role] of [['bgcolor', 'background-color', 'bg'], ['color', 'color', 'fg']]) {
      const value = el.getAttribute(attribute); // HTML e-mail: <td bgcolor>, <font color>
      const next = value && !el.style.getPropertyValue(property) && map(role, value);
      if (next) el.style.setProperty(property, next);
    }
    const fill = el.getAttribute('fill'); // chart labels drawn as SVG text
    if (fill && (el.localName === 'text' || el.localName === 'tspan') && !el.style.fill) {
      const next = map('fg', fill);
      if (next) el.style.fill = next;
    }
    if (el.hasAttribute('style')) recolor(el.style);
  }

  const iconKinds = new Map(); // image URL -> '' | 'glyph' | 'tile'
  let context = null;

  /**
   * Classifies a small monochrome icon: dark glyphs on transparency are lightened, glyphs
   * on their own light plate are flipped. Anything with colour, and anything photo-like,
   * is left alone.
   */
  function classify(image) {
    const size = 24;
    if (!context) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      context = canvas.getContext('2d', { willReadFrequently: true });
    }
    try {
      context.clearRect(0, 0, size, size);
      context.drawImage(image, 0, 0, size, size);
    } catch {
      return null; // broken image: not remembered, so a later successful load is looked at
    }
    let data;
    try {
      data = context.getImageData(0, 0, size, size).data;
    } catch {
      context = null; // a cross-origin image taints the canvas for good
      return '';
    }
    let opaque = 0;
    let grey = 0;
    let dark = 0;
    let light = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      opaque++;
      const max = Math.max(data[i], data[i + 1], data[i + 2]);
      if (max - Math.min(data[i], data[i + 1], data[i + 2]) >= 60) continue;
      grey++;
      if (max < 160) dark++;
      else if (max >= 232) light++;
    }
    if (!opaque) return '';
    // Photos and avatars are (nearly) fully opaque, glyphs are mostly transparent.
    if (opaque < size * size * 0.75) return dark / opaque > 0.8 ? 'glyph' : '';
    return grey / opaque > 0.97 && light / opaque > 0.5 ? 'tile' : '';
  }

  function remember(src, kind) {
    if (kind === null) return '';
    if (iconKinds.size >= 500) iconKinds.clear(); // long sessions see many attachment URLs
    iconKinds.set(src, kind);
    return kind;
  }

  // The stylesheets apply the filter, so nothing is left behind when the theme is off.
  function label(el, kind) {
    if (kind) el.dataset.tdmIcon = kind;
    else if (el.dataset.tdmIcon !== undefined) delete el.dataset.tdmIcon;
  }

  /** Makes dark monochrome icons visible; coloured icons and pictures are never touched. */
  function icon(el) {
    const src = el.src;
    if (!src || isEditor(el)) return;
    const isImage = el.localName === 'img';
    // Not loaded yet (or lazy): content.js calls again on load. Never fetch on its behalf.
    if (isImage && !el.complete) return;
    const natural = isImage ? el.naturalWidth : 0;
    if (natural && natural <= 2) return; // tracking pixels and spacers
    // Hidden images report no rendered width; only clearly large ones are skipped then.
    if ((el.offsetWidth || (natural > 300 ? natural : 0)) > 48) return;

    if (iconKinds.has(src)) return label(el, iconKinds.get(src));
    if (isImage) return label(el, remember(src, classify(el)));

    // <input type="image"> cannot be drawn directly; load same-origin ones only.
    // el.src is already absolute unless it cannot be parsed. window.origin, unlike
    // location.origin, is the real origin in about:blank frames too.
    // Opaque origins all read 'null', so two of them never count as the same.
    if (!src.startsWith('data:') && !(URL.canParse(src) && window.origin !== 'null' && new URL(src).origin === window.origin)) return;
    const probe = new Image();
    probe.onload = () => {
      if (el.src === src) label(el, remember(src, classify(probe)));
    };
    probe.src = src;
  }

  // TOPdesk's report charts are pictures. This filter flips only their grey pixels (plot, grid,
  // labels) and lays the coloured ones back on top unchanged, so that red stays red. The mask is
  // each pixel's chroma, max(r, g, b) - min(r, g, b); a CSS filter function cannot do that.
  const channel = (row, name) => `<feColorMatrix in="SourceGraphic" result="${name}" values="${row} ${row} ${row} 0 0 0 0 1"/>`;
  const extreme = (mode, name) => `<feBlend mode="${mode}" in="r" in2="g" result="rg"/><feBlend mode="${mode}" in="rg" in2="b" result="${name}"/>`;
  const CHART_FILTER = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position: absolute">' +
    '<filter id="tdm-chart" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
    channel('1 0 0 0 0', 'r') + channel('0 1 0 0 0', 'g') + channel('0 0 1 0 0', 'b') +
    extreme('lighten', 'max') + extreme('darken', 'min') +
    '<feBlend mode="difference" in="max" in2="min" result="chroma"/>' +
    '<feColorMatrix in="chroma" result="mask" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 5 0 0 0 -0.4"/>' +
    // the same as invert(0.88): white paper becomes near black, black text near white
    '<feColorMatrix in="SourceGraphic" result="flipped" values="-0.76 0 0 0 0.88 0 -0.76 0 0 0.88 0 0 -0.76 0 0.88 0 0 0 1 0"/>' +
    '<feComposite in="SourceGraphic" in2="mask" operator="in" result="colours"/>' +
    '<feMerge><feMergeNode in="flipped"/><feMergeNode in="colours"/></feMerge>' +
    '</filter></svg>';

  // Report charts, the sparklines of dashboard KPI widgets, and the canvas charts of the Reporting
  // Hub dashboards. Keep in step with operator.css.
  const CHARTS = 'td.reportimage > img, img[mtype="imagearea"][guielement="image"][mangoinfobox], [_echarts_instance_] canvas';

  /** Adds the filter that styles/operator.css puts on charts to the chart's document. */
  function chart(el) {
    const doc = el.ownerDocument;
    if (!el.matches(CHARTS) || doc.getElementById('tdm-chart')) return;
    const svg = new DOMParser().parseFromString(CHART_FILTER, 'image/svg+xml').documentElement;
    doc.documentElement.append(doc.importNode(svg, true));
  }

  return { parse, map, recolor, sheet, element, icon, chart };
})();

if (typeof module === 'object') module.exports = globalThis.TDM;
