/**
 * Helpers for the one-line Amiri Quran preview on a memorization range row.
 *
 * Android's numberOfLines + ellipsizeMode="tail" often drops or misplaces the
 * ellipsis for RTL Uthmani text, so we truncate in JS and append "..." ourselves.
 * A trailing RLM keeps the dots at the visual end (the left, in RTL).
 */

export const VERSE_PREVIEW_FONT_SIZE = 15;
export const VERSE_PREVIEW_LINE_HEIGHT = 40;

// Amiri Quran typo ascent 1815 / descent 634 / unitsPerEm 1000, at size 15:
// typo mid is 8.86px above the baseline, while the letter-body mid (ink
// without combining marks, ~2.7px above baseline) sits ~6px below the typo
// mid. After typo-centering the 40px line box, shift the badge and «من»/«إلى»
// label down by this amount so they line up with the glyph body. The verse
// itself is not shifted, so tall tashkeel still fit in the line box.
export const VERSE_PREVIEW_OPTICAL_NUDGE_Y = 6;

export const VERSE_PREVIEW_ELLIPSIS = '...';
const RLM = '\u200F';

const TRAILING_NOISE =
  /[\s\u0640\u064B-\u065F\u0670\u06D6-\u06ED]+$/u;

export function withRtlEllipsis(prefix: string): string {
  const clean = prefix.replace(TRAILING_NOISE, '');
  if (clean.length === 0) {
    return `${VERSE_PREVIEW_ELLIPSIS}${RLM}`;
  }
  return `${clean}${VERSE_PREVIEW_ELLIPSIS}${RLM}`;
}

/**
 * Step-by-step search for the longest prefix of a too-long verse that fits on
 * one line once the RTL ellipsis is appended. Each step either finishes or
 * asks for one new candidate to be measured.
 *
 * `withRtlEllipsis` strips trailing spaces and harakat, so neighbouring prefix
 * lengths often produce the *same* candidate string. Measuring on screen means
 * rendering the candidate and waiting for onTextLayout, and React (correctly)
 * skips a render when the string hasn't changed — so asking for an identical
 * candidate would wait forever. Every measured candidate is remembered and
 * reused, so a step only ever asks for a string that hasn't been measured.
 */
export interface VerseFitSearch {
  text: string;
  lo: number;
  hi: number;
  measured: Map<string, boolean>;
}

export type VerseFitStep =
  | {done: true; value: string}
  | {done: false; probe: string};

export function startVerseFitSearch(text: string): VerseFitSearch {
  return {text, lo: 0, hi: text.length, measured: new Map()};
}

export function recordVerseFit(
  search: VerseFitSearch,
  probe: string,
  fits: boolean,
): void {
  search.measured.set(probe, fits);
}

export function nextVerseFitStep(search: VerseFitSearch): VerseFitStep {
  while (search.lo < search.hi) {
    const mid = Math.ceil((search.lo + search.hi) / 2);
    const probe = withRtlEllipsis(search.text.slice(0, mid));
    const fits = search.measured.get(probe);
    if (fits === undefined) {
      return {done: false, probe};
    }
    if (fits) {
      search.lo = mid;
    } else {
      search.hi = mid - 1;
    }
  }
  return {done: true, value: withRtlEllipsis(search.text.slice(0, search.lo))};
}

/**
 * Longest prefix of `text` that still fits once the RTL ellipsis is appended.
 * `fits` should return true when its argument paints on a single line inside
 * the available width (the full original text is tested first, without dots).
 */
export function fitVersePreviewText(
  text: string,
  fits: (value: string) => boolean,
): string {
  if (text.length === 0 || fits(text)) {
    return text;
  }
  const search = startVerseFitSearch(text);
  for (;;) {
    const step = nextVerseFitStep(search);
    if (step.done) {
      return step.value;
    }
    recordVerseFit(search, step.probe, fits(step.probe));
  }
}
