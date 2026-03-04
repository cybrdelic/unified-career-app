const STORAGE_KEY = 'uca_debug_mode_v1';
const THEME_OVERLAY_STORAGE_KEY = 'uca_theme_overlay_v1';
const THEME_PARAMS_STORAGE_KEY = 'uca_theme_params_v1';
// Default matches the current design token --bg-840 in styles-lab.css.
const DEFAULT_BASE_HEX = '#eeeff3';
const THEME_DEFAULTS = Object.freeze({
  baseHex: DEFAULT_BASE_HEX,
  accentHex: '#0a84ff',
  secondaryHex: '#06b6d4',
  tertiaryHex: '#7c3aed',
  saturation: 100,
  warmth: 0,
  hue: 0,
  contrast: 100,
  brightness: 100
});
const THEME_URL_PARAM = 'theme';
const THEME_URL_KEYS = Object.freeze({
  baseHex: ['baseHex', 'base', 'basehex'],
  accentHex: ['accentHex', 'accent', 'accenthex'],
  secondaryHex: ['secondaryHex', 'secondary', 'secondaryhex', 'sec', 'secHex', 'sechex'],
  tertiaryHex: ['tertiaryHex', 'tertiary', 'tertiaryhex', 'ter', 'terHex', 'terhex'],
  saturation: ['saturation', 'sat'],
  warmth: ['warmth', 'warm'],
  hue: ['hue', 'h'],
  contrast: ['contrast', 'con'],
  brightness: ['brightness', 'bright']
});
const THEME_SLIDER_CONFIG = Object.freeze([
  { key: 'saturation', label: 'Saturation', min: 50,  max: 180, step: 1 },
  { key: 'warmth',     label: 'Warmth',     min: -50, max: 50,  step: 1 },
  { key: 'hue',        label: 'Hue',        min: -180, max: 180, step: 1 },
  { key: 'contrast',   label: 'Contrast',   min: 70,  max: 140, step: 1 },
  { key: 'brightness', label: 'Brightness', min: 70,  max: 130, step: 1 },
]);
const CHART_SELECTOR_CANDIDATES = [
  '.analytics-chart',
  '.analytics-chart-container',
  '.analytics-donut-chart',
  '.analytics-bar-chart',
  '.analytics-line-chart',
  '.analytics-progress-chart',
  '.analytics-funnel-chart',
  '.dash-mini-funnel',
  '[data-debug-kind="chart"]',
  '[aria-label*="chart" i]',
  '[aria-label*="timeline" i]',
  '[id*="chart"]'
].join(', ');
const AUTO_LABEL_SKIP_TAGS = new Set([
  'script',
  'style',
  'meta',
  'link',
  'title',
  'noscript',
  'template',
  'defs',
  'mask',
  'clippath',
  'stop',
  'path',
  'circle',
  'line',
  'polyline',
  'polygon'
]);
const AUTO_LABEL_TAGS = new Set([
  'header',
  'nav',
  'main',
  'section',
  'article',
  'aside',
  'footer',
  'form',
  'fieldset',
  'legend',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'td',
  'th',
  'ul',
  'ol',
  'li',
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  'details',
  'summary',
  'svg',
  'canvas'
]);
const INTERACTIVE_TAGS = new Set([
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  'summary'
]);
const AUTO_LABEL_CLASS_RE =
  /(topbar|status|workspace|viewport|panel|card|surface|shell|layout|section|module|container|grid|list|item|row|col|table|chart|funnel|kpi|legend|tabs?|tab|form|field|input|button|btn|menu|nav|header|footer|content)/i;
let labelRefreshRaf = 0;
let themeOverlayEl = null;
let historyHooksInstalled = false;
let themeDiagRaf = 0;

function readCssVar(el, name) {
  try {
    return (getComputedStyle(el).getPropertyValue(name) || '').trim();
  } catch {
    return '';
  }
}

function readProp(el, name) {
  try {
    return (getComputedStyle(el)[name] || '').trim();
  } catch {
    return '';
  }
}

function scheduleThemeDiagnostics(expectedVars) {
  if (themeDiagRaf) return;
  themeDiagRaf = window.requestAnimationFrame(() => {
    themeDiagRaf = 0;
    if (!document.body) return;
    if (!document.body.classList.contains('page-dashboard')) return;

    const card = document.querySelector('.dash-card.surface') || document.querySelector('.dash-kpi') || null;
    const root = document.documentElement;
    const body = document.body;
    const target = card || body;

    const snap = {
      devThemeOn: body.classList.contains('dev-theme-on'),
      root_surface_900: readCssVar(root, '--surface-900'),
      root_shadow_sm: readCssVar(root, '--shadow-sm'),
      body_surface_900: readCssVar(body, '--surface-900'),
      target_surface_900: readCssVar(target, '--surface-900'),
      target_bg: readProp(target, 'backgroundColor'),
      target_bgImg: readProp(target, 'backgroundImage'),
      target_boxShadow: readProp(target, 'boxShadow')
    };

    if (expectedVars && expectedVars['--surface-900']) {
      snap.expected_surface_900 = String(expectedVars['--surface-900']);
    }

    // Intentionally concise: one object per theme update.
    console.debug('[uca theme diag]', snap, { target });
  });
}

function parseBoolish(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return null;
  if (v === '1' || v === 'true' || v === 'on' || v === 'yes') return true;
  if (v === '0' || v === 'false' || v === 'off' || v === 'no') return false;
  return null;
}

function parseNumberOrNull(value) {
  if (value == null) return null;
  const n = Number(String(value).trim());
  if (!Number.isFinite(n)) return null;
  return n;
}

function readThemeParamsFromUrl() {
  try {
    const qs = new URLSearchParams(window.location.search);
    const out = {};

    const isHexKey = (k) => k === 'baseHex' || k === 'accentHex' || k === 'secondaryHex' || k === 'tertiaryHex';

    for (const [key, aliases] of Object.entries(THEME_URL_KEYS)) {
      let raw = null;
      for (const a of aliases) {
        if (qs.has(a)) {
          raw = qs.get(a);
          break;
        }
      }
      if (raw == null) continue;

      if (isHexKey(key)) {
        const hex = normalizeHexColor(raw);
        if (hex) out[key] = hex;
        continue;
      }

      const n = parseNumberOrNull(raw);
      if (n != null) out[key] = n;
    }

    // Support: ?theme=<hex> as shorthand for baseHex.
    const themeRaw = (qs.get(THEME_URL_PARAM) || '').trim();
    const themeHex = normalizeHexColor(themeRaw);
    if (themeHex) out.baseHex = themeHex;

    return out;
  } catch {
    return {};
  }
}

function readThemeModeFromUrl() {
  try {
    const qs = new URLSearchParams(window.location.search);
    const raw = (qs.get(THEME_URL_PARAM) || '').trim();
    if (!raw) return 'auto';

    if (raw.toLowerCase() === 'o') return 'off';

    const boolish = parseBoolish(raw);
    if (boolish === true) return 'on';
    if (boolish === false) return 'off';

    // Convenience: "default" disables overrides.
    if (raw.toLowerCase() === 'default') return 'off';

    // Any other non-empty value means "on" (including theme=<hex>).
    return 'on';
  } catch {
    return 'auto';
  }
}

function computeEffectiveThemeParams({ debugAllowed } = {}) {
  const mode = readThemeModeFromUrl();
  const urlOverrides = readThemeParamsFromUrl();
  const hasOverrides = Object.keys(urlOverrides).length > 0;

  if (mode === 'off') {
    return { mode, params: { ...THEME_DEFAULTS }, hasOverrides };
  }

  const baseline = debugAllowed ? readStoredThemeParams() : { ...THEME_DEFAULTS };
  const merged = hasOverrides ? { ...baseline, ...urlOverrides } : baseline;
  return { mode, params: normalizeThemeParams(merged), hasOverrides };
}

function installUrlChangeHooks(onChange) {
  if (historyHooksInstalled) return;
  historyHooksInstalled = true;

  const handler = () => {
    try {
      onChange();
    } catch {
      // ignore
    }
  };

  window.addEventListener('popstate', handler);
  window.addEventListener('hashchange', handler);

  const { pushState, replaceState } = window.history;
  if (typeof pushState === 'function') {
    window.history.pushState = function (...args) {
      const ret = pushState.apply(this, args);
      handler();
      return ret;
    };
  }
  if (typeof replaceState === 'function') {
    window.history.replaceState = function (...args) {
      const ret = replaceState.apply(this, args);
      handler();
      return ret;
    };
  }
}

function clamp(n, min, max) {
  const v = Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function clamp01(n) {
  return clamp(n, 0, 1);
}

// ── Physics / interpolation primitives ──

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Attempt at quintic smoothstep (Ken Perlin's improved version) — flatter
// at the endpoints, steeper through the middle, giving a more physical
// transition between regimes.
function smootherstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

// Power-curve bias: bends a 0→1 value toward one end.
// bias < 1 → pulls toward 0, bias > 1 → pulls toward 1.
function bias(x, b) {
  return Math.pow(clamp01(x), Math.log(clamp(b, 0.01, 100)) / Math.log(0.5));
}

function normalizeHexColor(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const hex = raw.startsWith('#') ? raw : `#${raw}`;
  const m = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(hex);
  if (!m) return null;
  const body = m[1];
  if (body.length === 3) {
    const r = body[0];
    const g = body[1];
    const b = body[2];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return `#${body}`.toLowerCase();
}

function hexToRgb(hex) {
  const norm = normalizeHexColor(hex);
  if (!norm) return null;
  const h = norm.slice(1);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return { r, g, b };
}

function rgbToHex({ r, g, b }) {
  const to = (n) => clamp(Math.round(Number(n) || 0), 0, 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/* ── OKLCH perceptual color math (Björn Ottosson) ──
   Conversion chain: sRGB ↔ Linear RGB ↔ OKLAB ↔ OKLCH
   OKLCH preserves perceptual luminance during hue / chroma changes,
   which is the core property that prevents the "washed-out tint" problem
   of HSL-based or CSS-filter-based theming.
*/

function srgbToLinear(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c) {
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(clamp(s, 0, 1) * 255);
}

function rgbToOklab({ r, g, b }) {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2220049874 * lg + 0.6896925507 * lb;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return {
    L: 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
  };
}

function oklabToRgb({ L, a, b }) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return { r: linearToSrgb(lr), g: linearToSrgb(lg), b: linearToSrgb(lb) };
}

function rgbToOklch({ r, g, b }) {
  const lab = rgbToOklab({ r, g, b });
  const C = Math.sqrt(lab.a * lab.a + lab.b * lab.b);
  let h = Math.atan2(lab.b, lab.a) * (180 / Math.PI);
  if (h < 0) h += 360;
  return { L: lab.L, C, h };
}

function oklchToRgb({ L, C, h }) {
  const hRad = h * (Math.PI / 180);
  return oklabToRgb({ L, a: C * Math.cos(hRad), b: C * Math.sin(hRad) });
}

function oklchInGamut(L, C, h) {
  const { r, g, b } = oklchToRgb({ L, C, h });
  return r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255;
}

function oklchClamp(L, C, h) {
  if (oklchInGamut(L, C, h)) return { L, C, h };
  let lo = 0;
  let hi = C;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (oklchInGamut(L, mid, h)) lo = mid;
    else hi = mid;
  }
  return { L, C: lo, h };
}

function oklchHex(L, C, h) {
  const clamped = oklchClamp(clamp01(L), Math.max(0, C), ((h % 360) + 360) % 360);
  return rgbToHex(oklchToRgb(clamped));
}

function oklchRgba(L, C, h, a) {
  const clamped = oklchClamp(clamp01(L), Math.max(0, C), ((h % 360) + 360) % 360);
  return rgba(oklchToRgb(clamped), a);
}

function rgba({ r, g, b }, a) {
  const aa = clamp(Number(a) || 0, 0, 1);
  return `rgba(${clamp(Math.round(r), 0, 255)}, ${clamp(Math.round(g), 0, 255)}, ${clamp(Math.round(b), 0, 255)}, ${aa.toFixed(3)})`;
}

function rgbTriplet({ r, g, b }) {
  return `${clamp(Math.round(r), 0, 255)}, ${clamp(Math.round(g), 0, 255)}, ${clamp(Math.round(b), 0, 255)}`;
}

function rgbTripletSpace({ r, g, b }) {
  return `${clamp(Math.round(r), 0, 255)} ${clamp(Math.round(g), 0, 255)} ${clamp(Math.round(b), 0, 255)}`;
}

// ── WCAG 2.x contrast helpers ──────────────────────────────────────
// Relative luminance (Y) per WCAG 2.x using sRGB transfer function.
function relLum({ r, g, b }) {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}
// Contrast ratio: always ≥ 1.0.  WCAG AA normal text ≥ 4.5, large ≥ 3.
function wcagCR(y1, y2) {
  const hi = Math.max(y1, y2), lo = Math.min(y1, y2);
  return (hi + 0.05) / (lo + 0.05);
}

function deriveBaseTokens(baseHex, opts) {
  /* ═══════════════════════════════════════════════════════════════════
     Physically-motivated Global Illumination surface color model.
     ═══════════════════════════════════════════════════════════════════

     The UI is modeled as a diorama lit by a single environment light.
     baseHex = the color/intensity of that light.

     Every design token is derived from continuous physical quantities:

       t  (illuminance)  : 0 → pitch dark ... 1 → full bright
       headUp / headDn   : available L-space above/below base
       bounce            : GI fill light proportional to illuminance
       atten             : depth falloff steepness (inverse of bounce)

     Physical principles:

       1. Energy conservation — no surface brighter than incident light
          plus a Fresnel specular bonus (capped at 0.995).
       2. Square-ish falloff — deeper recessses receive quadratically
          less light, softened by the bounce-light term.
       3. Ambient occlusion — where surfaces meet, light is blocked.
          AO visibility scales with illuminance (bright → visible AO,
          dark → AO compresses toward zero).
       4. Fresnel rim — at low illuminance, edge definition comes from
          specular rim catch, not shadow. The AO→rim crossfade is a
          smooth Perlin quintic transition, not a boolean flip.
       5. Color bleeding — environment hue tints every neutral surface.
          Tint strength = neutralC, proportional to source chroma × sat.
       6. Shadow chromaticity — shadow color carries environment hue at
          reduced chroma (colored light → colored shadows).
       7. Shadow opacity — inversely proportional to bounce light;
          dark scenes have dense, punchy shadows.
       8. Specular–diffuse balance — metals/glass shift from diffuse-
          dominated (bright) to specular-dominated (dark) continuously.
       9. Aerial perspective — atmosphere scatter is proportional to
          path length × illuminance. Fades out in dark scenes.
      10. Ink polarity — text (emissive in a UI) targets the opposite
          L-pole from bg, with a smooth cosine-mapped hierarchy ramp.

     Semantic data colors (good/danger/warn/cyan/purple/pink) are NEVER
     modified — only the neutral ramp, accent ramp, and material tokens.
  ═══════════════════════════════════════════════════════════════════ */

  // ── Slider extraction ──
  const o = opts && typeof opts === 'object' ? opts : {};
  const sat = (numOrDefault(o.saturation, 100)) / 100;   // 0.5–1.8
  const warm = numOrDefault(o.warmth, 0);                 // -50 – 50
  const hueOff = numOrDefault(o.hue, 0);                  // -180 – 180
  const con = (numOrDefault(o.contrast, 100)) / 100;      // 0.7–1.4
  const bri = (numOrDefault(o.brightness, 100)) / 100;    // 0.7–1.3

  const accentHex = normalizeHexColor(o.accentHex);
  const secondaryHex = normalizeHexColor(o.secondaryHex);
  const tertiaryHex = normalizeHexColor(o.tertiaryHex);

  const baseRgb = hexToRgb(baseHex) || hexToRgb(DEFAULT_BASE_HEX);
  const baseLch = rgbToOklch(baseRgb);

  // ── Scene globals ──

  // Environment illuminance (brightness slider = dimmer switch).
  // Allow near-black themes; downstream math already guards with clamp01/cL.
  const baseL = clamp(baseLch.L * bri, 0.005, 0.995);

  // Environment light hue (warmth biases toward amber/blue, hue rotates).
  const rawH = baseLch.C > 0.003 ? baseLch.h : 0;
  const baseH = ((rawH + warm * 0.6 + hueOff) % 360 + 360) % 360;

  // Environment color bleeding (saturation = gel intensity).
  // neutralC = the chroma budget available to every neutral surface.
  // Physical rule: if you light a white room with red light, surfaces
  // ARE red — not grey-with-a-hint-of-red.  The input chroma IS the
  // environment signal; the per-token cMul (0.15–1.0) handles material
  // reflectance, and oklchClamp handles per-lightness gamut limits.
  // No hard cap — saturated inputs produce saturated environments.
  const neutralC = baseLch.C * sat;

  // ── Illuminance model ──
  // t: perceptual illuminance normalized 0→1 across the usable L range.
  const t = clamp01((baseL - 0.05) / 0.90);

  // Headroom: how far we can push toward white / black before clipping.
  const headUp = Math.max(0.995 - baseL, 0.005);
  const headDn = Math.max(baseL - 0.005, 0.005);

  // GI bounce-light: in bright scenes, indirect bounces fill shadows.
  // In dark scenes bounce → 0, shadows are absolute.
  const bounce = t * t * 0.55;                 // quadratic onset
  const atten  = 1.0 - bounce;                 // depth darkness coupling

  // Contrast slider modulates the key-to-fill ratio:
  // high con = harsh directional light, low con = soft overcast.
  const spread = con * atten;   // effective depth multiplier

  // Accent ramps (primary/secondary/tertiary): derived from explicit color picks.
  // When a pick is absent (older stored params), fall back to base hue behavior.
  const isChromatic = baseLch.C > 0.008;
  const fallbackPrimaryHue = isChromatic ? baseH : 250;
  const fallbackSecondaryHue = 190;
  const fallbackTertiaryHue = 290;

  const accentBase = lerp(0.68, 0.50, smoothstep(0.2, 0.8, t));

  const buildRamp = (hex, fallbackHue) => {
    const rgb = hex ? (hexToRgb(hex) || null) : null;
    const lch = rgb ? rgbToOklch(rgb) : null;
    const chromaOk = lch && lch.C > 0.008;
    const h = chromaOk ? lch.h : fallbackHue;
    // Keep chroma in a “UI accent” band; scale by saturation slider.
    const C = chromaOk
      ? clamp(lch.C * 1.4 * sat, 0.12, 0.25)
      : 0.21;

    return {
      c700: oklchHex(accentBase - 0.14, C, h),
      c600: oklchHex(accentBase - 0.08, C, h),
      c500: oklchHex(accentBase, C, h),
      c450: oklchHex(accentBase - 0.04, C, h),
      c400: oklchHex(accentBase + 0.10, Math.min(C, 0.15), h),
      c100: oklchHex(accentBase + 0.32, Math.min(C, 0.10), h)
    };
  };

  const primaryRamp = buildRamp(accentHex, fallbackPrimaryHue);
  const secondaryRamp = buildRamp(secondaryHex, fallbackSecondaryHue);
  const tertiaryRamp = buildRamp(tertiaryHex, fallbackTertiaryHue);

  // ── Helpers ──
  const cL    = (L) => clamp(L, 0.005, 0.995);
  const n     = (L, cMul = 1) => oklchHex(cL(L), neutralC * cMul, baseH);
  const nRgba = (L, cMul, a) => oklchRgba(cL(L), neutralC * cMul, baseH, a);
  const nRgb  = (L, cMul)    => oklchToRgb(oklchClamp(cL(L), neutralC * cMul, baseH));

  // ── Energy budget ──
  // The total light energy available for surface differentiation.
  // In a dark scene (t→0), there is almost no light to redistribute —
  // surfaces compress toward bg, metals go dark, atmosphere vanishes.
  // In a bright scene (t→1), full headroom is available.
  // Uses smoothstep for a gradual onset (not linear—light doesn't
  // spread linearly) with a tiny floor so hierarchy is never zero.
  const energy = lerp(0.035, 1.0, smoothstep(0.0, 0.90, t));

  // ══════════════════════════════════════════════════════════════════
  //  BACKGROUND (the back wall — receives direct illumination)
  // ══════════════════════════════════════════════════════════════════
  // bg840  = wall. bg880/bg900 = subtly angled planes catching a hair
  // more light. Step size is proportional to available upward headroom
  // AND energy — in the dark, even angled planes are similarly dark.
  const bgStep = headUp * 0.12 * con * energy;
  const bg840 = n(baseL);
  const bg880 = n(baseL + bgStep * 0.45);
  const bg900 = n(baseL + bgStep * 0.85);

  // ══════════════════════════════════════════════════════════════════
  //  SURFACES (elevated cards — closer to the light)
  // ══════════════════════════════════════════════════════════════════
  // Cards float above the wall, intercepting more direct light.
  // Energy conservation: total lift = headroom × contrast × energy.
  // At t=0 energy≈0.035, so surfaces are barely above bg (dark room).
  // At t=1 energy=1.0, full headroom is usable (bright room).
  //
  // Chroma: a white card in a red room reflects red light — surfaces
  // carry the environment chroma at near-full strength. As L increases
  // toward 1.0, the sRGB gamut naturally narrows (no saturated white
  // exists), and oklchClamp handles this per-lightness reduction
  // automatically. We apply only a gentle material reflectance dip
  // (0.90→0.80) so elevated surfaces are very slightly less saturated
  // than the back wall — modeling specular dilution on glossy cards.
  const surfElev = headUp * con * energy;
  const surface800 = n(baseL + surfElev * 0.14, 0.90);
  const surface850 = n(baseL + surfElev * 0.32, 0.85);
  const surface900 = n(baseL + surfElev * 0.55, 0.80);

  // Shared reference surface for contrast enforcement.
  // Keep this defined before any enforcement helpers (lines, ink, etc).
  const surfRefL = cL(baseL + surfElev * 0.55);
  const surfRefY = relLum(nRgb(surfRefL, 0.80));

  // ══════════════════════════════════════════════════════════════════
  //  LINES / BORDERS (ambient-occlusion ↔ Fresnel-rim crossfade)
  // ══════════════════════════════════════════════════════════════════
  // At high illuminance: lines = contact shadows (AO) → darker than bg.
  // At low illuminance: no AO is visible, edges catch specular rim light.
  // The transition uses a quintic smootherstep (Perlin) centered at t≈0.38
  // so there is never a visible "snap" between regimes.
  const rimFrac = 1 - smootherstep(0.22, 0.55, t);   // 1 at dark, 0 at bright
  const aoFrac  = smootherstep(0.22, 0.55, t);        // 0 at dark, 1 at bright
  // AO depth: proportional to available darkness × illuminance (need light to occlude)
  const aoDepth  = headDn * t * con;
  // Rim brightness: proportional to headroom × energy — no light, no rim.
  const rimLift = headUp * 0.18 * energy * (1 - t);
  // Composite line lightness at a given "occlusion depth" d ∈ [0,1].
  const lineL = (d) => {
    const aoL  = baseL - d * aoDepth;       // contact shadow path
    const rimL = baseL + d * rimLift;       // specular rim path
    return aoFrac * aoL + rimFrac * rimL;   // weighted blend
  };
  // ── Line WCAG enforcement (SC 1.4.11 Non-text Contrast ≥ 3 : 1) ──
  // Borders / dividers are UI components — WCAG 2.1 SC 1.4.11 requires
  // at least 3 : 1 against adjacent color (surface900 for card borders,
  // bg840 for section dividers — surface900 is the harder reference).
  // Enforcement direction follows the physics: AO lines push darker,
  // rim lines push lighter — never crossing the surface L.
  const enforceLineCR = (rawL, minCR = 3.0) => {
    const refY = surfRefY;  // primary reading surface
    const testY = (tl) => relLum(nRgb(tl, 0.5));
    if (wcagCR(refY, testY(rawL)) >= minCR) return rawL;
    const darker = rawL < surfRefL;
    let lo = darker ? 0.005 : rawL;
    let hi = darker ? rawL : 0.995;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (wcagCR(refY, testY(mid)) >= minCR) {
        if (darker) lo = mid; else hi = mid;
      } else {
        if (darker) hi = mid; else lo = mid;
      }
    }
    return darker ? lo : hi;
  };
  const line700 = n(enforceLineCR(lineL(0.30)), 0.5);
  const line650 = n(enforceLineCR(lineL(0.40)), 0.5);
  const line600 = n(enforceLineCR(lineL(0.55)), 0.5);
  const line300 = n(enforceLineCR(lineL(0.85)), 0.5);

  // ══════════════════════════════════════════════════════════════════
  //  INK / TEXT — WCAG AA enforced
  // ══════════════════════════════════════════════════════════════════
  // Ink must be readable on the card surfaces it appears on.  We
  // enforce WCAG AA: ≥ 4.5 : 1 for normal text, ≥ 3 : 1 for muted.
  //
  // Primary enforcement surface: surface900 (the brightest card).
  // Most reading happens on cards; bg840 is secondary (section headers
  // which are large text ≥ 18 px, needing only 3 : 1).
  //
  // For highly saturated colors (e.g. red), WCAG relative luminance
  // is very low despite medium perceptual L — no ink color can reach
  // 4.5 : 1 against the raw bg.  This is a known limitation of the
  // CIE luminous-efficiency–weighted WCAG formula.  We guarantee
  // compliance on cards and best-effort on bg.
  const inkC = neutralC * 0.25;

  // Determine which pole achieves AA on cards
  const darkProbeY  = relLum(nRgb(0.05, 0.25));
  const lightProbeY = relLum(nRgb(0.97, 0.25));
  const darkPoleCR  = wcagCR(surfRefY, darkProbeY);
  const lightPoleCR = wcagCR(surfRefY, lightProbeY);
  // Prefer the pole that passes 4.5; break ties by magnitude.
  const useDarkInk = (darkPoleCR >= 4.5 && lightPoleCR >= 4.5)
    ? darkPoleCR >= lightPoleCR
    : darkPoleCR >= 4.5 ? true
    : lightPoleCR >= 4.5 ? false
    : darkPoleCR >= lightPoleCR;  // neither reaches AA — best effort

  // Pole and hierarchy
  const inkPole = useDarkInk ? 0.06 : 0.96;
  const inkMid  = lerp(inkPole, 0.50, 0.65);
  const inkAt   = (frac) => lerp(inkPole, inkMid, 0.5 - 0.5 * Math.cos(Math.PI * frac));

  // WCAG enforcement: binary-search ink L toward pole until CR is met
  // against surface900 (the primary reading surface).
  const enforceInk = (L, minCR) => {
    const check = (testL) => {
      const y = relLum(nRgb(testL, 0.25));
      return wcagCR(surfRefY, y);
    };
    if (check(L) >= minCR) return L;
    // Binary search toward the ink pole
    let lo = useDarkInk ? 0.005 : L;
    let hi = useDarkInk ? L : 0.995;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (check(mid) >= minCR) {
        // passes — try to stay closer to the original L
        if (useDarkInk) lo = mid; else hi = mid;
      } else {
        // fails — push further toward pole
        if (useDarkInk) hi = mid; else lo = mid;
      }
    }
    return useDarkInk ? lo : hi;
  };

  // ink-100/200/600 = primary & body text → 4.5 : 1
  // ink-300         = secondary text      → 4.5 : 1
  // ink-400/500     = muted / captions     → 3.0 : 1  (large-text AA)
  const ink100 = oklchHex(enforceInk(inkAt(0.00), 4.5), inkC, baseH);
  const ink200 = oklchHex(enforceInk(inkAt(0.15), 4.5), inkC, baseH);
  const ink300 = oklchHex(enforceInk(inkAt(0.50), 4.5), inkC, baseH);
  const ink400 = oklchHex(enforceInk(inkAt(0.65), 3.0), inkC, baseH);
  const ink500 = oklchHex(enforceInk(inkAt(0.82), 3.0), inkC, baseH);
  const ink600 = oklchHex(enforceInk(inkAt(0.05), 4.5), inkC, baseH);

  // ══════════════════════════════════════════════════════════════════
  //  METAL / GLASS (specular–diffuse balance via Fresnel estimate)
  // ══════════════════════════════════════════════════════════════════
  // Metal reflects the environment. At high illuminance (bright scene),
  // specular highlights approach near-white (Ld → 0.99). At low illuminance
  // (dark scene), specular peaks at the environment's own L with a small
  // boost. The Fresnel term always gives metal rims some edge pop.
  //
  // R_schlick ≈ R0 + (1-R0)(1-cosθ)^5 — we use 't' as a proxy for cosθ.
  const R0 = 0.04;  // dielectric base reflectance
  const schlick = R0 + (1 - R0) * Math.pow(1 - t, 5);  // brighter in dark

  // Specular peak: multiplicative — reflection can only redistribute
  // light that exists. A perfect mirror in a dark room is still dark.
  // The peak is baseL scaled up by reflectance, not an additive boost.
  const specPeak = Math.min(baseL * (1.0 + schlick * 3.0), 0.995);
  // Diffuse metal body: sits below base, proportional to available light.
  const metalBody = baseL * lerp(0.35, 0.80, t);

  const metalEdge       = nRgba(lerp(metalBody, specPeak, 0.70), 0.5, 0.72);
  const metalEdgeStrong = nRgba(lerp(metalBody, specPeak, 0.60), 0.5, 0.82);
  const metalHi         = nRgba(specPeak, 0.2, 0.70);
  const metalLo         = nRgba(baseL * lerp(0.06, 0.12, t), 0.3, 0.08);
  const metalRim        = nRgba(specPeak * lerp(0.65, 1.0, t), 0.2, 0.18);

  // ══════════════════════════════════════════════════════════════════
  //  SHADOW SYSTEM (umbra/penumbra with GI fill)
  // ══════════════════════════════════════════════════════════════════
  // Shadows are always the darkest element. Their absolute L is:
  //   - near 0 in dark scenes (no bounce light to lift the umbra)
  //   - slightly lifted in bright scenes (bounce fills the shadow)
  // Shadow COLOR carries the environment hue at reduced chroma,
  // modeling colored-light → tinted-shadow. Shadow OPACITY scales
  // inversely with bounce: less fill → denser, punchier shadows.
  const shadowC   = neutralC * lerp(0.70, 0.35, t); // more tint in dark
  const shadowL   = lerp(0.015, 0.09, bounce);      // bounce lifts floor
  const shadowLch = oklchClamp(shadowL, shadowC, baseH);
  const shadowRgb = oklchToRgb(shadowLch);
  const shadowCss = (a) => `rgb(var(--shadow-rgb) / ${Number(a)})`;
  // Shadow opacity multiplier: punchy in dark, softer in bright.
  const shadowPunch = lerp(1.55, 0.92, t * t);

  // ══════════════════════════════════════════════════════════════════
  //  OVERLAY (most-elevated surface — popup/modal)
  // ══════════════════════════════════════════════════════════════════
  // Overlay is the closest surface to the viewer/light. Its L is the
  // maximum card elevation: bg + full surfElev, but never exceeding
  // the energy budget.
  const overlayL   = cL(baseL + surfElev * 0.72);
  const overlayRgb = oklchToRgb(oklchClamp(overlayL, neutralC * 0.3, baseH));
  const overlay900    = rgba(overlayRgb, 0.96);
  const overlayShadow = `0 2px 10px ${shadowCss(0.10 * shadowPunch)}, 0 18px 42px ${shadowCss(0.16 * shadowPunch)}`;

  // ══════════════════════════════════════════════════════════════════
  //  ATMOSPHERE (aerial perspective — Rayleigh-like scatter)
  // ══════════════════════════════════════════════════════════════════
  // Scatter is visible when there is light to scatter. As illuminance
  // drops, the atmosphere fades — like twilight to night.
  // atmo-hi: bright scatter (like sky light washing over distant objects)
  // atmo-lo: dark vignette (shadow-side aerial occlusion)
  const scatterIntensity = t * t; // quadratic falloff into dark
  const atmoHiL = lerp(baseL + 0.01, Math.min(baseL + 0.06, 0.97), scatterIntensity);
  const atmoLoL = lerp(Math.max(baseL - 0.03, 0.005), baseL * 0.10, scatterIntensity);
  const atmoHiRgb = oklchToRgb(oklchClamp(atmoHiL, neutralC * 0.15, baseH));
  const atmoLoRgb = oklchToRgb(oklchClamp(atmoLoL, neutralC * 0.25, baseH));
  // Atmosphere alpha also scales with t — invisible in dark scenes.
  const atmoHiAlpha1 = lerp(0.05, 0.42, scatterIntensity);
  const atmoHiAlpha2 = lerp(0.03, 0.30, scatterIntensity);
  const atmoLoAlpha1 = lerp(0.01, 0.03, scatterIntensity);

  // ══════════════════════════════════════════════════════════════════
  //  RECESS (etching highlights + AO grooves)
  // ══════════════════════════════════════════════════════════════════
  // An etched groove has two micro-faces: the lit shelf (facing the
  // light) catches a specular glint, and the shadowed shelf (facing
  // away) sits in ambient occlusion.
  //
  // Highlight (hiL): specular catch on the lit lip of the etch.
  //   The groove sits ON the card surface (surfRefL), not on the
  //   back wall (baseL).  Anchoring to surfRefL ensures that CSS
  //   patterns which blend hiRgb at high alpha (0.50–0.85) never
  //   DARKEN the card — the lightest hi equals the card surface
  //   in a dark scene (no specular energy), and rises above the
  //   card only in bright scenes with available energy.
  //
  //   cMul 0.60: high enough to carry the environment tint so
  //   high-alpha blends don't desaturate the card surface, but low
  //   enough that bright-mode catches are mostly specular-white
  //   (natural gamut narrowing at high L handles the rest).
  //
  // Shadow (loL): AO groove floor.
  //   AO is the *absence* of light — it is always deep.
  //   Only indirect bounce slightly lifts the floor.  Dark scenes have
  //   virtually no bounce (hard occlusion → near-black).  Bright scenes
  //   get gentle fill from scattered light.
  const hiL = lerp(surfRefL, Math.min(surfRefL + headUp * 0.35, 0.995), energy * t);
  const loL = lerp(0.005, baseL * 0.14, bounce);  // always dark; bounce lifts gently
  const hiRgb = nRgb(hiL, 0.60);
  const loRgb = nRgb(loL, 0.25);

  // ══════════════════════════════════════════════════════════════════
  //  ACCENT PALETTES
  // ══════════════════════════════════════════════════════════════════
  // Primary (`--blue-*`) is the main interactive accent.
  // Secondary (`--cyan-*`) supports data/UI grouping.
  // Tertiary (`--purple-*`) supports additional grouping.

  // ══════════════════════════════════════════════════════════════════
  //  TOKEN MAP
  // ══════════════════════════════════════════════════════════════════
  return {
    '--bg-900': bg900,
    '--bg-880': bg880,
    '--bg-840': bg840,
    '--surface-900': surface900,
    '--surface-850': surface850,
    '--surface-800': surface800,
    '--ink-100': ink100,
    '--ink-200': ink200,
    '--ink-300': ink300,
    '--ink-400': ink400,
    '--ink-500': ink500,
    '--ink-600': ink600,
    '--line-700': line700,
    '--line-650': line650,
    '--line-600': line600,
    '--line-300': line300,
    '--blue-500': primaryRamp.c500,
    '--blue-450': primaryRamp.c450,
    '--blue-600': primaryRamp.c600,
    '--blue-400': primaryRamp.c400,
    '--cyan-500': secondaryRamp.c500,
    '--cyan-400': secondaryRamp.c400,
    '--cyan-600': secondaryRamp.c600,
    '--cyan-700': secondaryRamp.c700,
    '--cyan-100': secondaryRamp.c100,
    '--purple-500': tertiaryRamp.c500,
    '--purple-400': tertiaryRamp.c400,
    '--purple-600': tertiaryRamp.c600,
    '--overlay-900': overlay900,
    '--overlay-shadow': overlayShadow,
    '--atmo-hi-1': rgba(atmoHiRgb, atmoHiAlpha1),
    '--atmo-hi-2': rgba(atmoHiRgb, atmoHiAlpha2),
    '--atmo-lo-1': rgba(atmoLoRgb, atmoLoAlpha1),
    '--metal-edge': metalEdge,
    '--metal-edge-strong': metalEdgeStrong,
    '--metal-hi': metalHi,
    '--metal-lo': metalLo,
    '--metal-rim': metalRim,
    '--recess-rgb-hi': rgbTriplet(hiRgb),
    '--recess-rgb-lo': rgbTriplet(loRgb),
    '--ctl-hi-rgb': rgbTriplet(hiRgb),
    '--ctl-lo-rgb': rgbTriplet(loRgb),
    '--shadow-rgb': rgbTripletSpace(shadowRgb),
    '--shadow-xs': `0 1px 0 ${shadowCss(0.02 * shadowPunch)}`,
    '--shadow-sm': `0 1px 2px ${shadowCss(0.08 * shadowPunch)}`,
    '--shadow-md': `0 8px 20px ${shadowCss(0.12 * shadowPunch)}`,
    '--shadow-lg': `0 14px 30px ${shadowCss(0.14 * shadowPunch)}`,
    '--shadow-xl': `0 18px 45px ${shadowCss(0.16 * shadowPunch)}`
  };
}

function readStoredThemeOverlayOpen() {
  try {
    return localStorage.getItem(THEME_OVERLAY_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function storeThemeOverlayOpen(open) {
  try {
    localStorage.setItem(THEME_OVERLAY_STORAGE_KEY, open ? '1' : '0');
  } catch {
    // ignore
  }
}

function numOrDefault(val, def) {
  if (val === undefined || val === null || val === '') return def;
  const n = Number(val);
  return Number.isFinite(n) ? n : def;
}

function normalizeThemeParams(input) {
  const src = input && typeof input === 'object' ? input : {};
  return {
    baseHex: normalizeHexColor(src.baseHex ?? THEME_DEFAULTS.baseHex) || THEME_DEFAULTS.baseHex,
    accentHex: normalizeHexColor(src.accentHex ?? THEME_DEFAULTS.accentHex) || THEME_DEFAULTS.accentHex,
    secondaryHex: normalizeHexColor(src.secondaryHex ?? THEME_DEFAULTS.secondaryHex) || THEME_DEFAULTS.secondaryHex,
    tertiaryHex: normalizeHexColor(src.tertiaryHex ?? THEME_DEFAULTS.tertiaryHex) || THEME_DEFAULTS.tertiaryHex,
    saturation: clamp(numOrDefault(src.saturation, THEME_DEFAULTS.saturation), 50, 180),
    warmth: clamp(Math.round(numOrDefault(src.warmth, THEME_DEFAULTS.warmth)), -50, 50),
    hue: clamp(Math.round(numOrDefault(src.hue, THEME_DEFAULTS.hue)), -180, 180),
    contrast: clamp(numOrDefault(src.contrast, THEME_DEFAULTS.contrast), 70, 140),
    brightness: clamp(numOrDefault(src.brightness, THEME_DEFAULTS.brightness), 70, 130)
  };
}

function readStoredThemeParams() {
  try {
    const raw = localStorage.getItem(THEME_PARAMS_STORAGE_KEY);
    if (!raw) return { ...THEME_DEFAULTS };
    const parsed = JSON.parse(raw);
    return normalizeThemeParams(parsed);
  } catch {
    return { ...THEME_DEFAULTS };
  }
}

function storeThemeParams(params) {
  try {
    localStorage.setItem(THEME_PARAMS_STORAGE_KEY, JSON.stringify(normalizeThemeParams(params)));
  } catch {
    // ignore
  }
}

function isThemeDefault(params) {
  const p = normalizeThemeParams(params);
  return String(p.baseHex).toLowerCase() === String(THEME_DEFAULTS.baseHex).toLowerCase()
    && String(p.accentHex).toLowerCase() === String(THEME_DEFAULTS.accentHex).toLowerCase()
    && String(p.secondaryHex).toLowerCase() === String(THEME_DEFAULTS.secondaryHex).toLowerCase()
    && String(p.tertiaryHex).toLowerCase() === String(THEME_DEFAULTS.tertiaryHex).toLowerCase()
    && p.saturation === THEME_DEFAULTS.saturation
    && p.warmth === THEME_DEFAULTS.warmth
    && p.hue === THEME_DEFAULTS.hue
    && p.contrast === THEME_DEFAULTS.contrast
    && p.brightness === THEME_DEFAULTS.brightness;
}

function applyThemeParams(params) {
  const body = document.body;
  const root = document.documentElement;
  if (!body || !root) return;
  const normalized = normalizeThemeParams(params);
  const isDefault = isThemeDefault(normalized);

  // When theme params are default/off, remove ALL inline vars so the
  // stylesheet defaults drive the look — no leftover overrides.
  if (isDefault) {
    const keys = Object.keys(deriveBaseTokens(DEFAULT_BASE_HEX));
    keys.forEach((k) => {
      root.style.removeProperty(k);
      body.style.removeProperty(k);
    });
    body.classList.remove('dev-theme-on');
    scheduleThemeDiagnostics(null);

    try {
      window.dispatchEvent(new CustomEvent('uca-theme-updated', {
        detail: { on: false, params: { ...THEME_DEFAULTS }, vars: null }
      }));
    } catch {
      // ignore
    }
    return;
  }

  // Token-only application: rebind every design token from the OKLCH palette.
  // No CSS filter, no hue-rotate, no post-process shader.
  const baseVars = deriveBaseTokens(normalized.baseHex, normalized);
  Object.entries(baseVars).forEach(([k, v]) => {
    root.style.setProperty(k, String(v), 'important');
    body.style.setProperty(k, String(v), 'important');
  });

  body.classList.add('dev-theme-on');
  scheduleThemeDiagnostics(baseVars);

  try {
    window.dispatchEvent(new CustomEvent('uca-theme-updated', {
      detail: { on: true, params: normalized, vars: baseVars }
    }));
  } catch {
    // ignore
  }
}

function formatSliderValue(key, value) {
  if (key === 'warmth') return (value > 0 ? '+' : '') + String(Math.round(value));
  if (key === 'hue') return (value > 0 ? '+' : '') + String(Math.round(value)) + '°';
  return String(Math.round(value)) + '%';
}

function ensureThemeOverlay(initialParams) {
  const existing = document.querySelector('[data-debug-control="theme-overlay"]');
  if (existing) return existing;

  const overlay = document.createElement('div');
  overlay.dataset.debugControl = 'theme-overlay';
  overlay.className = 'dev-theme-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Theme dev overlay');

  const head = document.createElement('div');
  head.className = 'dev-theme-head';
  head.innerHTML = `
    <div class="dev-theme-title">Theme</div>
    <div class="dev-theme-sub">Pick a color — everything derives from it</div>
  `;

  const content = document.createElement('div');
  content.className = 'dev-theme-body';

  const colorPickers = [
    { key: 'baseHex', label: 'Base Color', aria: 'Base color' },
    { key: 'accentHex', label: 'Accent', aria: 'Accent color' },
    { key: 'secondaryHex', label: 'Secondary', aria: 'Secondary color' },
    { key: 'tertiaryHex', label: 'Tertiary', aria: 'Tertiary color' },
  ];

  colorPickers.forEach(cfg => {
    const row = document.createElement('div');
    row.className = 'dev-theme-row dev-theme-row-color';
    row.innerHTML = `
      <div class="dev-theme-row-meta">
        <div class="dev-theme-row-label">${cfg.label}</div>
        <div class="dev-theme-row-value" data-theme-value="${cfg.key}"></div>
      </div>
      <input class="dev-theme-color" type="color" data-theme-key="${cfg.key}" aria-label="${cfg.aria}" />
    `;
    content.appendChild(row);
  });

  // ── Slider rows (fine-tuning on top of the base color) ──
  THEME_SLIDER_CONFIG.forEach(cfg => {
    const row = document.createElement('div');
    row.className = 'dev-theme-row dev-theme-row-slider';
    row.innerHTML = `
      <div class="dev-theme-row-meta">
        <div class="dev-theme-row-label">${cfg.label}</div>
        <div class="dev-theme-row-value" data-theme-value="${cfg.key}"></div>
      </div>
      <input class="dev-theme-slider" type="range"
        data-theme-key="${cfg.key}"
        min="${cfg.min}" max="${cfg.max}" step="${cfg.step}"
        aria-label="${cfg.label}" />
    `;
    content.appendChild(row);
  });

  const footer = document.createElement('div');
  footer.className = 'dev-theme-foot';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn dev-theme-reset';
  resetBtn.dataset.debugControl = 'theme-reset';
  resetBtn.textContent = 'Reset';
  resetBtn.title = 'Reset theme params to defaults';

  footer.appendChild(resetBtn);

  overlay.appendChild(head);
  overlay.appendChild(content);
  overlay.appendChild(footer);
  document.body.appendChild(overlay);

  let params = normalizeThemeParams(initialParams || readStoredThemeParams());
  try {
    applyThemeParams(params);
  } catch (err) {
    console.warn('[uca debug] applyThemeParams failed while opening overlay', err);
  }

  const updateAllUi = ({ persist = true } = {}) => {
    params = normalizeThemeParams(params);
    try {
      applyThemeParams(params);
    } catch (err) {
      console.warn('[uca debug] applyThemeParams failed while updating overlay', err);
    }
    if (persist) storeThemeParams(params);

    ['baseHex', 'accentHex', 'secondaryHex', 'tertiaryHex'].forEach((key) => {
      const input = overlay.querySelector(`input[type="color"][data-theme-key="${key}"]`);
      const valueEl = overlay.querySelector(`[data-theme-value="${key}"]`);
      const v = String(params[key] || THEME_DEFAULTS[key]);
      if (input) input.value = v;
      if (valueEl) valueEl.textContent = v;
    });

    // Sync all sliders.
    overlay.querySelectorAll('input[type="range"][data-theme-key]').forEach(slider => {
      const key = slider.dataset.themeKey;
      slider.value = String(params[key] ?? THEME_DEFAULTS[key]);
      const valueEl = overlay.querySelector(`[data-theme-value="${key}"]`);
      if (valueEl) valueEl.textContent = formatSliderValue(key, params[key] ?? THEME_DEFAULTS[key]);
    });
  };

  // Allow external callers (e.g. URL param changes) to sync the overlay.
  overlay._ucaThemeUpdate = (nextParams, { persist = false } = {}) => {
    params = normalizeThemeParams(nextParams || THEME_DEFAULTS);
    updateAllUi({ persist });
  };

  overlay.querySelectorAll('input[type="color"][data-theme-key]').forEach((input) => {
    const key = input.dataset.themeKey;
    if (!key) return;
    input.value = String(params[key] || THEME_DEFAULTS[key]);
    input.addEventListener('input', () => {
      const nextHex = normalizeHexColor(input.value) || THEME_DEFAULTS[key];
      params = { ...params, [key]: nextHex };
      const valueEl = overlay.querySelector(`[data-theme-value="${key}"]`);
      if (valueEl) valueEl.textContent = String(nextHex);
      try {
        applyThemeParams(params);
      } catch (err) {
        console.warn('[uca debug] applyThemeParams failed for color input', { key, err });
      }
      storeThemeParams(params);
    });
  });

  // ── Slider input handlers ──
  overlay.querySelectorAll('input[type="range"][data-theme-key]').forEach(slider => {
    const key = slider.dataset.themeKey;
    slider.value = String(params[key] ?? THEME_DEFAULTS[key]);
    const valueEl = overlay.querySelector(`[data-theme-value="${key}"]`);
    if (valueEl) valueEl.textContent = formatSliderValue(key, params[key] ?? THEME_DEFAULTS[key]);
    slider.addEventListener('input', () => {
      params = { ...params, [key]: Number(slider.value) };
      if (valueEl) valueEl.textContent = formatSliderValue(key, params[key]);
      applyThemeParams(params);
      storeThemeParams(params);
    });
  });

  resetBtn.addEventListener('click', () => {
    params = { ...THEME_DEFAULTS };
    updateAllUi({ persist: true });
  });

  // Initialize displayed values.
  updateAllUi({ persist: false });
  return overlay;
}

function isDebugUiAllowed() {
  const body = document.body;
  if (!body) return false;
  try {
    const qs = new URLSearchParams(window.location.search);
    const flag = (qs.get('debug') || '').trim().toLowerCase();
    if (flag === '1' || flag === 'true' || flag === 'on') return true;
    if (flag === '0' || flag === 'false' || flag === 'off') return false;
  } catch {
    // ignore
  }
  // Default to all app-shell pages so debug/copy layout is available site-wide.
  return body.classList.contains('app-shell');
}

function readStoredEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function storeEnabled(enabled) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

function setButtonState(btn, enabled) {
  if (!btn) return;
  btn.classList.toggle('is-on', enabled);
  btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  btn.textContent = 'Debug';
  btn.title = enabled ? 'Debug mode is ON' : 'Debug mode is OFF';
}

function inferAriaLabel(el, fallback = null) {
  try {
    if (!(el instanceof Element)) return fallback;
    const direct = el.getAttribute('aria-label')?.trim();
    if (direct) return direct;
    const closest = el.closest('[aria-label]')?.getAttribute('aria-label')?.trim();
    if (closest) return closest;
    return fallback;
  } catch {
    return fallback;
  }
}

function firstElement(selectors) {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) return el;
  }
  return null;
}

function buildLabelCounts() {
  const counts = new Map();
  document.querySelectorAll('[data-debug-label]').forEach((el) => {
    if (!(el instanceof Element)) return;
    const label = (el.dataset.debugLabel || '').trim();
    if (!label) return;
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  return counts;
}

function nextUniqueLabel(baseLabel, counts) {
  const base = String(baseLabel || 'component').trim() || 'component';
  const current = counts.get(base) || 0;
  if (!current) {
    counts.set(base, 1);
    return base;
  }

  let n = current + 1;
  let candidate = `${base} [${n}]`;
  while (counts.has(candidate)) {
    n += 1;
    candidate = `${base} [${n}]`;
  }
  counts.set(base, n);
  counts.set(candidate, 1);
  return candidate;
}

function firstMeaningfulClassToken(el) {
  if (!(el instanceof Element)) return null;
  const skip = /^(surface|panel|btn|active|hidden|open|selected|expanded|collapsed|is-|js-)/i;
  for (const token of Array.from(el.classList || [])) {
    if (!token) continue;
    if (skip.test(token)) continue;
    return token;
  }
  return null;
}

function inferDebugKindFromElement(el) {
  if (!(el instanceof Element)) return 'layout';

  const tag = el.tagName.toLowerCase();
  const aria = (inferAriaLabel(el, '') || '').toLowerCase();
  const cls = (safeClassName(el) || '').toLowerCase();
  const id = (el.id || '').toLowerCase();
  const role = (el.getAttribute('role') || '').toLowerCase();

  if (
    tag === 'table' ||
    tag === 'thead' ||
    tag === 'tbody' ||
    tag === 'tfoot' ||
    tag === 'tr' ||
    tag === 'td' ||
    tag === 'th' ||
    cls.includes('table')
  ) {
    return 'table';
  }

  if (
    tag === 'svg' ||
    tag === 'canvas' ||
    id.includes('chart') ||
    cls.includes('chart') ||
    cls.includes('funnel') ||
    aria.includes('chart') ||
    aria.includes('timeline') ||
    role === 'graphics-document'
  ) {
    return 'chart';
  }

  if (
    tag === 'header' ||
    tag === 'footer' ||
    tag === 'main' ||
    tag === 'nav' ||
    cls.includes('topbar') ||
    cls.includes('status-bar') ||
    cls.includes('workspace') ||
    cls.includes('viewport')
  ) {
    return 'shell';
  }

  if (
    tag === 'section' ||
    tag === 'article' ||
    tag === 'aside' ||
    cls.includes('panel') ||
    cls.includes('card')
  ) {
    return 'panel';
  }

  if (
    tag === 'button' ||
    tag === 'a' ||
    tag === 'input' ||
    tag === 'select' ||
    tag === 'textarea' ||
    tag === 'label' ||
    tag === 'summary' ||
    !!role
  ) {
    return 'component';
  }

  return 'layout';
}

function deriveDebugBaseLabel(el, kind) {
  if (!(el instanceof Element)) return 'component';

  const heading = el
    .querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6')
    ?.textContent?.replace(/\s+/g, ' ')
    ?.trim();
  const aria = inferAriaLabel(el);
  const title = el.getAttribute('title')?.trim();
  const name = el.getAttribute('name')?.trim();
  const idPart = el.id ? `#${el.id}` : null;
  const classPart = firstMeaningfulClassToken(el);
  const text = textSnippet(el, 48);
  const descriptor = aria || heading || title || name || idPart || classPart || text || el.tagName.toLowerCase();

  if (kind === 'table') return `table: ${descriptor}`;
  if (kind === 'chart') return `chart: ${descriptor}`;
  if (kind === 'panel') return `panel: ${descriptor}`;
  if (kind === 'shell') return `shell: ${descriptor}`;
  if (kind === 'component') return `component: ${descriptor}`;
  return `layout: ${descriptor}`;
}

function shouldAutoLabel(el) {
  if (!(el instanceof Element)) return false;
  if (el.dataset.debugLabel) return false;
  if (el.closest('[data-debug-control], .chart-tooltip, .chart-detail-content, .chart-drilldown')) return false;

  const tag = el.tagName.toLowerCase();
  if (AUTO_LABEL_SKIP_TAGS.has(tag)) return false;
  if (el.hidden) return false;

  const cls = safeClassName(el) || '';
  const style = window.getComputedStyle(el);
  const display = (style?.display || '').toLowerCase();
  const visibility = (style?.visibility || '').toLowerCase();
  if (display === 'none' || visibility === 'hidden') return false;
  if (display === 'contents') return false;

  const rect = getRect(el);
  if (!rect.width && !rect.height) return false;

  const interactive =
    INTERACTIVE_TAGS.has(tag) ||
    el.hasAttribute('role') ||
    el.tabIndex >= 0 ||
    el.hasAttribute('aria-label');

  // Skip purely inline non-interactive leaf nodes; they generate noisy labels and can cause visual jitter.
  if (display.startsWith('inline') && !interactive && !AUTO_LABEL_CLASS_RE.test(cls) && !el.id) {
    return false;
  }

  if (AUTO_LABEL_TAGS.has(tag)) return true;
  if (el.hasAttribute('role')) return true;
  if (el.hasAttribute('aria-label')) return true;
  if (el.hasAttribute('name')) return true;
  if (el.hasAttribute('data-testid')) return true;
  if (el.id) return true;

  return AUTO_LABEL_CLASS_RE.test(cls);
}

function autoLabelComponents(labelCounts) {
  const root = document.body;
  if (!root) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode();
  while (node) {
    if (node instanceof Element && shouldAutoLabel(node)) {
      const kind = inferDebugKindFromElement(node);
      const baseLabel = deriveDebugBaseLabel(node, kind);
      node.dataset.debugLabel = nextUniqueLabel(baseLabel, labelCounts);
      node.dataset.debugKind = node.dataset.debugKind || kind;
    }
    node = walker.nextNode();
  }
}

function ensureDebugLabels() {
  const labelCounts = buildLabelCounts();

  const set = (selector, label, kind) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (!el || !(el instanceof Element)) return;
      if (!el.dataset.debugLabel) el.dataset.debugLabel = nextUniqueLabel(label, labelCounts);
      if (kind && !el.dataset.debugKind) el.dataset.debugKind = kind;
    });
  };

  set('.topbar', 'topbar', 'shell');
  set('.page-headline', 'headline', 'shell');
  set('.viewport', 'viewport', 'shell');
  set('.workspace', 'workspace', 'shell');
  set('.status-bar', 'statusbar', 'shell');

  set('.dash-layer-primary', 'layer: primary', 'layout');
  set('.dash-layer-diagnostics', 'layer: diagnostics', 'layout');
  set('.dash-layer-actions', 'layer: actions', 'layout');

  set('.dash-narrative', 'narrative', 'layout');
  set('.dash-sidebar', 'sidebar', 'layout');

  document.querySelectorAll('.surface.panel').forEach((panelEl) => {
    if (!panelEl || !(panelEl instanceof Element)) return;
    if (panelEl.dataset.debugLabel) return;

    const title = panelEl.querySelector('.panel-title')?.textContent?.trim();
    const aria = inferAriaLabel(panelEl);
    const label = aria || title || 'panel';
    panelEl.dataset.debugLabel = nextUniqueLabel(`panel: ${label}`, labelCounts);
    panelEl.dataset.debugKind = panelEl.dataset.debugKind || 'panel';
  });

  document.querySelectorAll(CHART_SELECTOR_CANDIDATES).forEach((el) => {
    if (!el || !(el instanceof Element)) return;
    const aria = inferAriaLabel(el);
    if (!el.dataset.debugLabel) {
      if (aria) el.dataset.debugLabel = nextUniqueLabel(`chart: ${aria}`, labelCounts);
      else if (el.id) el.dataset.debugLabel = nextUniqueLabel(`chart: ${el.id}`, labelCounts);
      else el.dataset.debugLabel = nextUniqueLabel('chart', labelCounts);
    }
    el.dataset.debugKind = el.dataset.debugKind || 'chart';
  });

  // Tables: label by aria-label when available so selectors are stable in dumps.
  document.querySelectorAll('table').forEach((tableEl) => {
    if (!tableEl || !(tableEl instanceof Element)) return;
    if (tableEl.dataset.debugLabel) return;
    const label = inferAriaLabel(tableEl, 'table');
    tableEl.dataset.debugLabel = nextUniqueLabel(`table: ${label}`, labelCounts);
    tableEl.dataset.debugKind = tableEl.dataset.debugKind || 'table';
  });

  autoLabelComponents(labelCounts);
}

function setDebugEnabled(enabled) {
  document.body.classList.toggle('debug-mode', enabled);
  document.body.dataset.debugMode = enabled ? '1' : '0';
  if (enabled) ensureDebugLabels();
}

function getRect(el) {
  const r = el.getBoundingClientRect();
  return {
    x: Math.round(r.x),
    y: Math.round(r.y),
    top: Math.round(r.top),
    left: Math.round(r.left),
    right: Math.round(r.right),
    bottom: Math.round(r.bottom),
    width: Math.round(r.width),
    height: Math.round(r.height)
  };
}

function safeClassName(el) {
  try {
    if (!(el instanceof Element)) return null;
    // SVG elements can have `className` as an object (SVGAnimatedString).
    const raw = el.getAttribute('class');
    if (typeof raw === 'string') return raw || null;
    if (typeof el.className === 'string') return el.className || null;
    return null;
  } catch {
    return null;
  }
}

function stableSelector(el) {
  if (!(el instanceof Element)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  const label = el.dataset.debugLabel;
  if (label) return `[data-debug-label="${label.replace(/\"/g, '\\"')}"]`;
  const cls = Array.from(el.classList || []).filter(Boolean);
  if (cls.length) return `.${cls.map((c) => CSS.escape(c)).join('.')}`;
  return el.tagName.toLowerCase();
}

function textSnippet(el, maxLen = 80) {
  try {
    const raw = (el?.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) return null;
    if (raw.length <= maxLen) return raw;
    return `${raw.slice(0, Math.max(0, maxLen - 1))}…`;
  } catch {
    return null;
  }
}

function collectElementNodes(rootEl, options = {}) {
  const {
    maxNodes = 500,
    includeZeroSize = false,
    filter = null
  } = options;

  const nodes = [];
  let truncated = false;

  if (!(rootEl instanceof Element)) {
    return { nodes, truncated };
  }

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT);

  // Include root itself first.
  const pushNode = (el) => {
    if (!(el instanceof Element)) return;
    if (filter && !filter(el)) return;

    const rect = getRect(el);
    if (!includeZeroSize && (!rect.width || !rect.height)) return;

    nodes.push({
      tag: el.tagName.toLowerCase(),
      selector: stableSelector(el),
      id: el.id || null,
      className: safeClassName(el),
      text: textSnippet(el),
      rect
    });
  };

  pushNode(rootEl);

  while (nodes.length < maxNodes) {
    const next = walker.nextNode();
    if (!next) break;
    pushNode(next);
  }

  if (walker.nextNode()) truncated = true;
  return { nodes, truncated };
}

function chartHostFor(chartEl) {
  if (!(chartEl instanceof Element)) return chartEl;
  return (
    chartEl.closest(
      '.dash-perf-chartwrap, .dash-match-chart, .analytics-chart-container, .dash-mini-funnel, .analytics-donut-chart, .analytics-bar-chart, .analytics-line-chart, .analytics-progress-chart, .analytics-funnel-chart, [data-debug-kind="chart"]'
    ) ||
    chartEl.parentElement ||
    chartEl
  );
}

function collectChartElements(maxCharts) {
  const seen = new Set();
  const chartEls = [];
  const tooltipContainerSelector = '.chart-tooltip, .chart-detail-content, .chart-drilldown';

  document.querySelectorAll(CHART_SELECTOR_CANDIDATES).forEach((el) => {
    if (!(el instanceof Element)) return;
    if (seen.has(el)) return;
    if (el.closest(tooltipContainerSelector)) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const aria = (inferAriaLabel(el, '') || '').toLowerCase();
    const id = (el.id || '').toLowerCase();
    const cls = (safeClassName(el) || '').toLowerCase();
    const isChartLike =
      el.dataset.debugKind === 'chart' ||
      id.includes('chart') ||
      cls.includes('chart') ||
      aria.includes('chart') ||
      aria.includes('timeline');

    if (!isChartLike) return;

    seen.add(el);
    chartEls.push(el);
  });

  return chartEls.slice(0, maxCharts);
}

function collectChartsExpanded(limits) {
  const maxCharts = limits?.maxCharts ?? 12;
  const maxNodesPerChart = limits?.maxNodesPerChart ?? 700;

  const charts = [];
  const chartEls = collectChartElements(maxCharts);
  const seenHosts = new Set();

  const svgTags = new Set([
    'svg',
    'g',
    'path',
    'rect',
    'circle',
    'line',
    'polyline',
    'polygon',
    'text',
    'foreignobject'
  ]);

  for (const chartEl of chartEls) {
    const hostEl = chartHostFor(chartEl);
    if (seenHosts.has(hostEl)) continue;
    seenHosts.add(hostEl);
    const { nodes, truncated } = collectElementNodes(hostEl, {
      maxNodes: maxNodesPerChart,
      includeZeroSize: false,
      filter: (el) => {
        const tag = el.tagName.toLowerCase();
        if (svgTags.has(tag)) return true;
        // Include legend + table-ish/label elements around charts.
        if (el.matches('.chart-legend, .chart-legend *')) return true;
        if (el.matches('.dash-perf-legend, .dash-perf-legend *')) return true;
        if (el.matches('.dash-kpi, .dash-kpi *')) return true;
        if (el.matches('.dash-mini-funnel, .dash-mini-funnel *')) return true;
        // Keep the chart containers themselves.
        if (el.dataset?.debugKind === 'chart') return true;
        const cls = (safeClassName(el) || '').toLowerCase();
        if (cls.includes('chart')) return true;
        // Keep a small amount of structural context.
        if (el === hostEl) return true;
        return false;
      }
    });

    charts.push({
      label: chartEl.dataset.debugLabel || 'chart',
      selector: stableSelector(chartEl),
      hostSelector: stableSelector(hostEl),
      rect: getRect(chartEl),
      hostRect: getRect(hostEl),
      truncated,
      nodes
    });
  }

  return charts;
}

function collectTablesExpanded(limits) {
  const maxTables = limits?.maxTables ?? 20;
  const maxRowsPerTable = limits?.maxRowsPerTable ?? 50;
  const maxCellsPerRow = limits?.maxCellsPerRow ?? 12;

  const tables = [];
  const tableEls = Array.from(document.querySelectorAll('table'))
    .filter((el) => el instanceof HTMLTableElement)
    .slice(0, maxTables);

  for (const tableEl of tableEls) {
    const label = inferAriaLabel(tableEl) || tableEl.dataset.debugLabel || 'table';

    const rows = [];
    const allRows = Array.from(tableEl.querySelectorAll('tr'));
    const rowCount = allRows.length;
    const takeRows = allRows.slice(0, maxRowsPerTable);
    let truncated = rowCount > takeRows.length;

    for (const tr of takeRows) {
      const cells = Array.from(tr.children)
        .filter((c) => c instanceof HTMLElement)
        .slice(0, maxCellsPerRow)
        .map((cell) => ({
          tag: cell.tagName.toLowerCase(),
          selector: stableSelector(cell),
          text: textSnippet(cell, 120),
          rect: getRect(cell)
        }));
      if (tr.children.length > cells.length) truncated = true;

      rows.push({
        selector: stableSelector(tr),
        rect: getRect(tr),
        cells
      });
    }

    tables.push({
      label,
      selector: stableSelector(tableEl),
      id: tableEl.id || null,
      className: safeClassName(tableEl),
      rect: getRect(tableEl),
      rowCount,
      truncated,
      limits: { maxRowsPerTable, maxCellsPerRow },
      rows
    });
  }

  return tables;
}

async function writeClipboard(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

async function copyDebugPositions() {
  ensureDebugLabels();

  const body = document.body;
  const cs = body ? window.getComputedStyle(body) : null;
  const readVar = (name) => {
    try {
      return cs ? (cs.getPropertyValue(name) || '').trim() || null : null;
    } catch {
      return null;
    }
  };

  const workspaceEl = firstElement(['.workspace', '.dashboard-workspace', '.viewport']);
  const analyticsEl = firstElement([
    '.dashboard-analytics',
    '.dashboard-viewport',
    '.workspace > .surface.panel',
    '.workspace > .panel',
    '.workspace'
  ]);
  const viewportEl = firstElement(['.viewport', 'main']);

  const items = Array.from(document.querySelectorAll('[data-debug-label]'))
    .filter((el) => el instanceof Element)
    .map((el) => {
      const label = el.dataset.debugLabel || '';
      const kind = el.dataset.debugKind || '';
      return {
        label,
        kind,
        selector: stableSelector(el),
        id: el.id || null,
        className: el.className || null,
        rect: getRect(el)
      };
    });

  const limits = {
    maxCharts: 12,
    maxNodesPerChart: 700,
    maxTables: 20,
    maxRowsPerTable: 50,
    maxCellsPerRow: 12
  };

  const chartsExpanded = collectChartsExpanded(limits);
  const tablesExpanded = collectTablesExpanded(limits);

  const payload = {
    ts: new Date().toISOString(),
    page: window.location.pathname,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio || 1
    },
    dash: {
      tier: body?.dataset?.dashTier || null
    },
    cssVars: {
      '--gutter': readVar('--gutter'),
      '--panel-gap': readVar('--panel-gap'),
      '--dash-primary-row': readVar('--dash-primary-row'),
      '--dash-diag-row': readVar('--dash-diag-row'),
      '--dash-actions-h': readVar('--dash-actions-h'),
      '--dash-chart-pad': readVar('--dash-chart-pad'),
      '--topbar-h': readVar('--topbar-h'),
      '--statusbar-h': readVar('--statusbar-h')
    },
    clients: {
      workspace: workspaceEl
        ? { width: workspaceEl.clientWidth, height: workspaceEl.clientHeight }
        : null,
      analytics: analyticsEl
        ? { width: analyticsEl.clientWidth, height: analyticsEl.clientHeight }
        : null,
      viewport: viewportEl
        ? { width: viewportEl.clientWidth, height: viewportEl.clientHeight }
        : null
    },
    limits,
    chartsExpanded,
    tablesExpanded,
    items
  };

  const ok = await writeClipboard(JSON.stringify(payload, null, 2));
  return ok;
}

function ensureControls(initialThemeParams) {
  if (!isDebugUiAllowed()) return;
  if (document.querySelector('[data-debug-control="toggle"]')) return;

  let actions = document.querySelector('.top-actions');
  if (!actions) {
    actions = document.querySelector('[data-debug-control="dock"]');
  }
  if (!actions) {
    actions = document.createElement('div');
    actions.dataset.debugControl = 'dock';
    actions.style.position = 'fixed';
    actions.style.top = '8px';
    actions.style.right = '8px';
    actions.style.display = 'flex';
    actions.style.gap = '8px';
    actions.style.zIndex = '30000';
    document.body.appendChild(actions);
  }

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'btn debug-toggle';
  toggleBtn.dataset.debugControl = 'toggle';
  toggleBtn.setAttribute('aria-pressed', 'false');
  toggleBtn.title = 'Toggle debug outlines';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn debug-copy';
  copyBtn.dataset.debugControl = 'copy';
  copyBtn.textContent = 'Copy layout';
  copyBtn.title = 'Copy debug element bounds to clipboard (JSON)';

  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.className = 'btn dev-theme-toggle';
  themeBtn.dataset.debugControl = 'theme-toggle';
  themeBtn.textContent = 'Theme';
  themeBtn.title = 'Toggle theme dev overlay';

  const enabled = readStoredEnabled();
  setButtonState(toggleBtn, enabled);

  toggleBtn.addEventListener('click', () => {
    const next = !document.body.classList.contains('debug-mode');
    storeEnabled(next);
    setDebugEnabled(next);
    setButtonState(toggleBtn, next);
  });

  copyBtn.addEventListener('click', async () => {
    const prev = copyBtn.textContent;
    copyBtn.disabled = true;
    copyBtn.textContent = 'Copying…';

    const ok = await copyDebugPositions();
    copyBtn.textContent = ok ? 'Copied' : 'Copy failed';

    window.setTimeout(() => {
      copyBtn.textContent = prev;
      copyBtn.disabled = false;
    }, 900);
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(copyBtn);
  actions.appendChild(themeBtn);

  // If header layout/CSS makes the injected buttons effectively invisible,
  // fall back to a fixed-position dock so the Theme picker stays reachable.
  window.requestAnimationFrame(() => {
    const buttons = [toggleBtn, copyBtn, themeBtn].filter(Boolean);
    const anyInvisible = buttons.some((btn) => {
      try {
        const rects = btn.getClientRects();
        const r = rects && rects.length ? rects[0] : btn.getBoundingClientRect();
        return !r || r.width < 2 || r.height < 2;
      } catch {
        return false;
      }
    });

    if (!anyInvisible) return;

    let dock = document.querySelector('[data-debug-control="dock"]');
    if (!dock) {
      dock = document.createElement('div');
      dock.dataset.debugControl = 'dock';
      dock.style.position = 'fixed';
      dock.style.top = '8px';
      dock.style.right = '8px';
      dock.style.display = 'flex';
      dock.style.gap = '8px';
      dock.style.zIndex = '30000';
      document.body.appendChild(dock);
    }

    buttons.forEach((btn) => dock.appendChild(btn));
  });

  const overlay = ensureThemeOverlay(initialThemeParams);
  if (overlay) themeOverlayEl = overlay;
  const syncOverlayOpen = (open) => {
    if (!overlay) return;
    overlay.classList.toggle('is-open', open);
    storeThemeOverlayOpen(open);
  };

  syncOverlayOpen(readStoredThemeOverlayOpen());

  themeBtn.addEventListener('click', () => {
    const liveOverlay = overlay || ensureThemeOverlay(initialThemeParams);
    if (liveOverlay) themeOverlayEl = liveOverlay;
    const next = !(liveOverlay && liveOverlay.classList.contains('is-open'));
    if (liveOverlay) {
      liveOverlay.classList.toggle('is-open', next);
      storeThemeOverlayOpen(next);
    }
  });
}

function scheduleDebugLabelRefresh() {
  if (labelRefreshRaf) return;
  labelRefreshRaf = window.requestAnimationFrame(() => {
    labelRefreshRaf = 0;
    if (!document.body.classList.contains('debug-mode')) return;
    ensureDebugLabels();
  });
}

function init() {
  const allowed = isDebugUiAllowed();
  const initial = computeEffectiveThemeParams({ debugAllowed: allowed });
  if (allowed) ensureControls(initial.params);
  try {
    applyThemeParams(initial.params);
  } catch (err) {
    // Keep debug/theme controls usable even if theme derivation blows up.
    console.warn('[uca debug] applyThemeParams failed during init', err);
  }

  // React to URL theme param changes (back/forward and programmatic navigation).
  installUrlChangeHooks(() => {
    const next = computeEffectiveThemeParams({ debugAllowed: allowed });
    try {
      applyThemeParams(next.params);
    } catch (err) {
      console.warn('[uca debug] applyThemeParams failed on URL change', err);
    }
    if (themeOverlayEl && typeof themeOverlayEl._ucaThemeUpdate === 'function') {
      themeOverlayEl._ucaThemeUpdate(next.params, { persist: false });
    }
  });

  setDebugEnabled(allowed ? readStoredEnabled() : false);

  // If the page changes DOM after load, keep labels fresh.
  const mo = new MutationObserver(() => {
    if (!document.body.classList.contains('debug-mode')) return;
    scheduleDebugLabelRefresh();
  });
  mo.observe(document.documentElement, { subtree: true, childList: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
