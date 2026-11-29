import {
  SURAH_CARD_TOGGLE_MS,
  shouldCommitMeasuredHeight,
  targetExpandHeight,
} from '../src/utils/expandableHeight.utils';

describe('targetExpandHeight', () => {
  it('is 0 when collapsed, even if content has been measured', () => {
    expect(targetExpandHeight(false, 240)).toBe(0);
  });

  it('is 0 when expanded but not yet measured', () => {
    expect(targetExpandHeight(true, 0)).toBe(0);
  });

  it('uses the measured height when expanded', () => {
    expect(targetExpandHeight(true, 240)).toBe(240);
  });
});

describe('shouldCommitMeasuredHeight', () => {
  it('rejects empty layouts', () => {
    expect(shouldCommitMeasuredHeight(0, 0)).toBe(false);
  });

  it('accepts the first real measurement and later growth (e.g. verse text loaded)', () => {
    expect(shouldCommitMeasuredHeight(0, 180)).toBe(true);
    expect(shouldCommitMeasuredHeight(180, 240)).toBe(true);
  });

  it('ignores sub-pixel noise', () => {
    expect(shouldCommitMeasuredHeight(240, 240.2)).toBe(false);
  });
});

describe('SURAH_CARD_TOGGLE_MS', () => {
  it('is 250ms so expand, collapse, and the chevron share one duration', () => {
    expect(SURAH_CARD_TOGGLE_MS).toBe(250);
  });
});
