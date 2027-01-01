// How much frame.html shrinks the app on Windows, where the default 125% display scaling would draw it 25% larger than
// designed. This takes off 10%, about half of that, so text stays close to other Windows apps. Every scaling above 100% shrinks by
// the same share, so people who chose larger text still get it.
const SHRINK = 0.9; // 0.8 would match the Mac at 125%

// pixelRatio is the display scaling times the browser's own zoom. Zoom narrows the page (inner) but not the window (outer), so
// their ratio takes it out again: zooming in has to keep working. outer is 0 where the browser doesn't say.
export function frameScale(pixelRatio, outer, inner) {
  const scaling = outer ? (pixelRatio * inner) / outer : pixelRatio;
  return scaling > 1.12 ? SHRINK : 1; // not 1.25: window borders and Edge's side bar take a little off the page too
}
