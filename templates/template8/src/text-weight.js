// Chrome and Edge thicken text on Windows, light letters on a dark ground most. On the Mac, app.css turns that off
// (-webkit-font-smoothing), but Windows ignores the setting, so here the font's weight comes down until the letters cover as
// much of the screen as designed. Measured, not looked up: it depends on the display's scaling and the PC's ClearType settings.
import { token } from './ui.js';

const FLOOR = 300; // below this the ink still matches, but at 100% scaling the letters look faint
const LARGE = 300; // px. Over 256 the browser fills letters as plain shapes, with no thickening: the true amount of ink
const SAMPLE = 'Hamburgefonstiv 0123';
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

// How much ink SAMPLE takes at a size, per square px of that size, so sizes compare. thicken, if given, maps each pixel's
// 0-255 coverage to 0-1: test/text-weight.html uses it to act out Windows on a Mac.
export function ink(weight, px, color, thicken) {
  const font = `${weight} ${px}px Geist`;
  pen.font = font;
  pen.canvas.width = Math.ceil(pen.measureText(SAMPLE).width + px);
  pen.canvas.height = Math.ceil(px * 1.6);
  Object.assign(pen, { font, fillStyle: color, textRendering: 'geometricPrecision' }); // resizing resets them. The last turns off the Mac's own thickening
  pen.fillText(SAMPLE, px / 2, px * 1.2);
  const { data } = pen.getImageData(0, 0, pen.canvas.width, pen.canvas.height);
  let sum = 0;
  for (let i = 3; i < data.length; i += 4) sum += thicken ? thicken[data[i]] : data[i] / 255;
  return sum / (px * px);
}

// The weight that gives the designed ink at this size. Never above the design: black on white comes out a little thin, and stays.
export function matchWeight(weight, px, color, thicken) {
  const target = ink(weight, LARGE, color);
  if (ink(weight, px, color, thicken) <= target) return weight;
  let low = FLOOR, high = weight;
  while (high - low > 2) {
    const mid = (low + high) / 2;
    if (ink(mid, px, color, thicken) > target) high = mid; else low = mid;
  }
  return Math.round(low);
}

const contrast = matchMedia('(forced-colors: active)');

function fit() {
  const { style } = document.documentElement;
  for (const [ground, color] of [['light', 'black'], ['dark', 'white']]) {
    for (const name of ['regular', 'semibold']) {
      const key = `--weight-${name}-on-${ground}`;
      style.removeProperty(key); // back to the design's, which token() then reads
      if (!contrast.matches) style.setProperty(key, matchWeight(token(key), token('--text-body-sm') * devicePixelRatio, color)); // a contrast theme is for legibility: leave it
    }
  }
}

// Runs again when the scaling changes: another monitor, a new Windows setting, or zoom.
function follow() {
  fit();
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', follow, { once: true });
}

export async function fitTextWeights() {
  if (!/Windows/.test(navigator.userAgent)) return;
  const loaded = await document.fonts.load('15px Geist').catch(() => []);
  if (!loaded.length) return; // measuring a stand-in font would give the wrong weights
  follow();
  contrast.addEventListener('change', fit);
}
