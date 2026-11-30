import {
  BASMALA_HEIGHT,
  computePageFit,
  getPageWidestLineEm,
  getSurahHeaderHeight,
  LINE_INK_EM,
  MUSHAF_LINE_SLOTS,
  WIDTH_SAFETY,
} from '../src/components/QuranPager/utils/pageFit';
import {PAGE_WIDEST_LINE_EM} from '../src/components/QuranPager/utils/pageLineWidths';

const base = {
  pageNumber: 50,
  width: 337,
  height: 590,
  textLineCount: 15,
  headerCount: 0,
  basmalaCount: 0,
  pixelRatio: 2.75,
};

describe('pageLineWidths', () => {
  it('has one plausible width per page', () => {
    expect(PAGE_WIDEST_LINE_EM).toHaveLength(604);
    PAGE_WIDEST_LINE_EM.forEach(width => {
      expect(width).toBeGreaterThan(5);
      expect(width).toBeLessThan(20);
    });
  });
});

describe('computePageFit', () => {
  it('waits for a measured area', () => {
    expect(computePageFit({...base, width: 0})).toBeNull();
    expect(computePageFit({...base, height: 0})).toBeNull();
    expect(computePageFit({...base, textLineCount: 0})).toBeNull();
  });

  it('fills the width when the height allows it', () => {
    const fit = computePageFit(base)!;
    const widestPx = fit.fontSize * getPageWidestLineEm(50);
    expect(widestPx).toBeLessThanOrEqual(base.width * WIDTH_SAFETY);
    expect(widestPx).toBeGreaterThan(base.width * WIDTH_SAFETY * 0.99);
  });

  it('is limited by the height on a short screen', () => {
    const fit = computePageFit({...base, height: 400})!;
    expect(fit.fontSize * LINE_INK_EM).toBeLessThanOrEqual(400 / 15);
    expect(fit.fontSize * getPageWidestLineEm(50)).toBeLessThan(base.width);
  });

  it('never lets 15 lines exceed the height, even after pixel rounding', () => {
    [337, 360, 411].forEach(width => {
      [480, 590, 633, 700].forEach(height => {
        const {lineHeight} = computePageFit({...base, width, height})!;
        const px = Math.ceil(lineHeight * 2.75);
        expect(px * MUSHAF_LINE_SLOTS).toBeLessThanOrEqual(height * 2.75);
      });
    });
  });

  it('makes room for the surah header and basmala', () => {
    const header = getSurahHeaderHeight(base.width) + BASMALA_HEIGHT;
    const fit = computePageFit({
      ...base,
      textLineCount: 13,
      headerCount: 1,
      basmalaCount: 1,
    })!;
    expect(fit.lineHeight * 13 + header).toBeLessThanOrEqual(base.height);
  });

  it('gives every page its own size from its widest line', () => {
    const wide = computePageFit({...base, pageNumber: 565})!;
    const normal = computePageFit({...base, pageNumber: 50})!;
    expect(wide.fontSize).toBeLessThan(normal.fontSize);
  });

  it('sizes the short opening pages like a normal page', () => {
    const opening = computePageFit({...base, pageNumber: 1, textLineCount: 7})!;
    const normal = computePageFit({...base, pageNumber: 50})!;
    expect(Math.abs(opening.fontSize - normal.fontSize)).toBeLessThan(1);
  });

  it('is stable for the same input', () => {
    expect(computePageFit(base)).toEqual(computePageFit(base));
  });
});
