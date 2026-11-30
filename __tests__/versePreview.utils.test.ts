import {
  VERSE_PREVIEW_ELLIPSIS,
  fitVersePreviewText,
  nextVerseFitStep,
  recordVerseFit,
  startVerseFitSearch,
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

describe('step-by-step verse fit search (on-screen measuring)', () => {
  // Mirrors VersePreview: a candidate is only measured when the rendered
  // string changes (React skips identical state, so no new onTextLayout).
  function runOnScreen(text: string, fits: (value: string) => boolean) {
    let rendered = text;
    if (fits(rendered)) {
      return {value: text, measurements: 1};
    }
    const search = startVerseFitSearch(text);
    let measurements = 1;
    for (let guard = 0; guard < 200; guard += 1) {
      const step = nextVerseFitStep(search);
      if (step.done) {
        return {value: step.value, measurements};
      }
      if (step.probe === rendered) {
        // Would wait forever for a layout event that never comes.
        return {value: null, measurements};
      }
      rendered = step.probe;
      measurements += 1;
      recordVerseFit(search, rendered, fits(rendered));
    }
    return {value: null, measurements};
  }

  // Lots of trailing harakat/spaces: neighbouring prefix lengths collapse to
  // the same ellipsised candidate. The old search re-requested that same
  // string and stalled, leaving the ayah row blank.
  const verse =
    'إِنَّ ٱلَّذِينَ كَفَرُوا۟ سَوَآءٌ عَلَيْهِمْ ءَأَنذَرْتَهُمْ أَمْ لَمْ تُنذِرْهُمْ لَا يُؤْمِنُونَ';

  it.each([8, 12, 17, 23, 30, 41, 55])(
    'always finishes and matches the direct search (limit %i)',
    limit => {
      const fits = fitsWithin(limit);
      const {value} = runOnScreen(verse, fits);
      expect(value).not.toBeNull();
      expect(value).toBe(fitVersePreviewText(verse, fits));
    },
  );

  it('never asks to measure a candidate twice', () => {
    for (let limit = 4; limit < verse.length; limit += 1) {
      const fits = fitsWithin(limit);
      const asked = new Set<string>();
      const search = startVerseFitSearch(verse);
      for (;;) {
        const step = nextVerseFitStep(search);
        if (step.done) {
          break;
        }
        expect(asked.has(step.probe)).toBe(false);
        asked.add(step.probe);
        recordVerseFit(search, step.probe, fits(step.probe));
      }
    }
  });
});
