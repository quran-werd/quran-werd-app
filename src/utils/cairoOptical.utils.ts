import {PixelRatio} from 'react-native';

/**
 * Optical vertical centring for Cairo text.
 *
 * Cairo's line box is centred on its font metrics (ascent 1.303em, descent
 * 0.571em), but Arabic letter bodies (and the Latin x-height) are only 0.5em
 * tall and sit on the baseline. So the visible letters look ~1-2dp lower than
 * a sibling centred by `alignItems: 'center'` (e.g. the day circles).
 *
 * This mirrors how Android places the baseline: FontMetricsInt rounds ascent
 * and descent up to whole pixels, and RN's CustomLineHeightSpan pads a
 * `lineHeight` (ceil'd to px) by splitting the leftover leading, the larger
 * half on top.
 */
const CAIRO_ASCENT_EM = 1.303;
const CAIRO_DESCENT_EM = 0.571;
const CAIRO_BODY_MIDDLE_EM = 0.25;

/**
 * translateY (dp) that moves the letters' visual middle onto the centre of a
 * `lineHeight`-tall Cairo text box. Negative = move up.
 */
export function cairoOpticalOffsetY(
  fontSize: number,
  lineHeight: number,
  pixelRatio: number = PixelRatio.get(),
): number {
  const sizePx = fontSize * pixelRatio;
  const ascent = Math.ceil(CAIRO_ASCENT_EM * sizePx);
  const descent = Math.ceil(CAIRO_DESCENT_EM * sizePx);
  const linePx = Math.ceil(lineHeight * pixelRatio);
  const baseline = ascent + Math.ceil((linePx - ascent - descent) / 2);
  const bodyMiddle = baseline - CAIRO_BODY_MIDDLE_EM * sizePx;
  return (linePx / 2 - bodyMiddle) / pixelRatio;
}
