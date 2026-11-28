import {PixelRatio} from 'react-native';
import {PAGE_WIDEST_LINE_EM} from './pageLineWidths';

/** Line slots on a full Mushaf page (surah header and basmala take two). */
export const MUSHAF_LINE_SLOTS = 15;

/**
 * Tallest ink of a QCF v1 line in em (median glyph extent -1047..2293 of a
 * 2048 unit em). The fonts' ascent/descent box is 1.91 em (2541 + 1378), but
 * only a few marks reach it, so a line slot may be shorter than that box:
 * RN centres the extra/negative leading and lets neighbouring boxes overlap.
 */
export const LINE_INK_EM = 1.65;

/** Safety margins so rounding in Android's text layout never clips a line. */
export const WIDTH_SAFETY = 0.975;
export const HEIGHT_SAFETY = 0.995;

/** Used for pages missing from the width table. */
export const DEFAULT_WIDEST_LINE_EM = 14.7;

/** Surah header frame: glyph spans the width at 1024/8240 em; plus margins. */
export const SURAH_HEADER_ASPECT = 1024 / 8240;
export const SURAH_HEADER_MARGIN = 8;
export const BASMALA_HEIGHT = 35;

export const getSurahHeaderHeight = (width: number): number =>
  Math.floor(width) * SURAH_HEADER_ASPECT + SURAH_HEADER_MARGIN;

export interface PageFitInput {
  pageNumber: number;
  /** Size of the area the lines are laid out in (dp). */
  width: number;
  height: number;
  /** Text lines on this page. */
  textLineCount: number;
  /** Surah headers and basmalas rendered between the text lines. */
  headerCount: number;
  basmalaCount: number;
  pixelRatio?: number;
}

export interface PageFit {
  fontSize: number;
  lineHeight: number;
}

/**
 * The two opening pages have short centred lines but are printed at the same
 * text size as the rest, so they are sized as if their widest line were a
 * normal one.
 */
export const OPENING_PAGES_MIN_LINE_EM = 14.2;

export const getPageWidestLineEm = (pageNumber: number): number => {
  const widest = PAGE_WIDEST_LINE_EM[pageNumber - 1] ?? DEFAULT_WIDEST_LINE_EM;
  return pageNumber <= 2 ? Math.max(widest, OPENING_PAGES_MIN_LINE_EM) : widest;
};

/**
 * Font size and line height that make a page fill its area: the font is as
 * large as the widest line allows without exceeding the width, capped so 15
 * line slots fit the height; the line height is the slot height, so the lines
 * are spread evenly over the full height. Returns null until the area has
 * been measured.
 */
export const computePageFit = ({
  pageNumber,
  width,
  height,
  textLineCount,
  headerCount,
  basmalaCount,
  pixelRatio = PixelRatio.get(),
}: PageFitInput): PageFit | null => {
  if (!(width > 0) || !(height > 0) || textLineCount < 1) {
    return null;
  }

  const headersHeight =
    headerCount * getSurahHeaderHeight(width) + basmalaCount * BASMALA_HEIGHT;
  const slot = Math.min(
    height / MUSHAF_LINE_SLOTS,
    (height - headersHeight) / textLineCount,
  );
  if (!(slot > 0)) {
    return null;
  }

  const fromWidth = (width * WIDTH_SAFETY) / getPageWidestLineEm(pageNumber);
  const fromHeight = (slot * HEIGHT_SAFETY) / LINE_INK_EM;
  const fontSize = Math.floor(Math.min(fromWidth, fromHeight) * 10) / 10;

  // RN rounds line heights up to whole pixels; land half a pixel under the
  // slot so 15 lines never add up to more than the available height.
  const slotPx = Math.floor(slot * pixelRatio * HEIGHT_SAFETY);
  const lineHeight = Math.max(1, slotPx - 0.5) / pixelRatio;

  return {fontSize, lineHeight};
};
