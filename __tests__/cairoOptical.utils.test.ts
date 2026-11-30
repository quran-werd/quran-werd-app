import {cairoOpticalOffsetY} from '../src/utils/cairoOptical.utils';

describe('cairoOpticalOffsetY', () => {
  it('moves small Cairo labels up so the letters sit on the row centre', () => {
    // «٧ صفحة / أسبوع»: 9dp text in the default 28.8dp line on a 2.625x phone
    const offset = cairoOpticalOffsetY(9, 28.8, 2.625);
    expect(offset).toBeLessThan(-0.9);
    expect(offset).toBeGreaterThan(-1.6);
  });

  it('scales with the font size', () => {
    expect(cairoOpticalOffsetY(20, 40, 3)).toBeLessThan(
      cairoOpticalOffsetY(10, 20, 3),
    );
  });

  it('reflects the metric asymmetry when there is no extra leading', () => {
    // With no extra leading the gap is just the metric asymmetry:
    // (1.303 - 0.571) / 2 - 0.25 = 0.116em below centre.
    const offset = cairoOpticalOffsetY(100, 187.4, 1);
    expect(offset).toBeCloseTo(-11.6, 0);
  });
});
