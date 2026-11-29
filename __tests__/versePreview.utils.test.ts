import {
  VERSE_PREVIEW_ELLIPSIS,
  fitVersePreviewText,
  withRtlEllipsis,
} from '../src/utils/versePreview.utils';

const ELLIPSIS_UNITS = VERSE_PREVIEW_ELLIPSIS.length;

const fitsWithin = (maxUnits: number) => (value: string) => {
  // RLM is zero-width; dots and letters count as one unit each.
  const units = value.replace(/\u200F/g, '').length;
  return units <= maxUnits;
};

describe('withRtlEllipsis', () => {
  it('appends three dots and a trailing RLM so the dots stay at the RTL end', () => {
    expect(withRtlEllipsis('فتلقى')).toBe(`فتلقى${VERSE_PREVIEW_ELLIPSIS}\u200F`);
  });

  it('strips trailing space and harakat before the dots', () => {
    expect(withRtlEllipsis('فتلقىَ  ')).toBe(
      `فتلقى${VERSE_PREVIEW_ELLIPSIS}\u200F`,
    );
  });
});

describe('fitVersePreviewText', () => {
  it('returns a short string unchanged, without dots', () => {
    expect(fitVersePreviewText('الٓمٓ', fitsWithin(20))).toBe('الٓمٓ');
  });

  it('appends ... when the verse is longer than the available width', () => {
    const verse =
      'فَتَلَقَّىٰٓ ءَادَمُ مِن رَّبِّهِۦ كَلِمَـٰتٍۢ فَتَابَ عَلَيْهِ';
    const fitted = fitVersePreviewText(verse, fitsWithin(12));
    expect(fitted.startsWith(verse)).toBe(false);
    expect(fitted.endsWith(`${VERSE_PREVIEW_ELLIPSIS}\u200F`)).toBe(true);
    expect(fitted.includes(VERSE_PREVIEW_ELLIPSIS)).toBe(true);
    expect(fitted.replace(/\u200F/g, '').length).toBeLessThanOrEqual(12);
    expect(fitted.length).toBeGreaterThan(ELLIPSIS_UNITS);
  });

  it('picks the longest prefix that still fits with the ellipsis', () => {
    const fitted = fitVersePreviewText('abcdefghij', fitsWithin(8));
    expect(fitted).toBe(`abcde${VERSE_PREVIEW_ELLIPSIS}\u200F`);
  });

  it('returns only the ellipsis when nothing else fits', () => {
    expect(fitVersePreviewText('abcdefghij', fitsWithin(3))).toBe(
      `${VERSE_PREVIEW_ELLIPSIS}\u200F`,
    );
  });
});
