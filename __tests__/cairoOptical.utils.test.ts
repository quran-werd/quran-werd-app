import {
  cairoInitialOffset,
  cairoOpticalOffsetY,
} from '../src/utils/cairoOptical.utils';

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

describe('cairoInitialOffset', () => {
  const PR = 2.625;

  it("puts each letter's ink centre on the box centre", () => {
    // Ink centre in px from the top of the box must equal half the box.
    const check = (letter: string, cyEm: number) => {
      const fontSize = 34;
      const lineHeight = Math.round(fontSize * 1.4);
      const {y} = cairoInitialOffset(letter, fontSize, lineHeight, PR);
      const sizePx = fontSize * PR;
      const ascent = Math.ceil(1.303 * sizePx);
      const descent = Math.ceil(0.571 * sizePx);
      const linePx = Math.ceil(lineHeight * PR);
      const baseline = ascent + Math.ceil((linePx - ascent - descent) / 2);
      const inkCentre = baseline - cyEm * sizePx + y * PR;
      expect(inkCentre).toBeCloseTo(linePx / 2, 5);
    };
    check('م', 0.085);
    check('أ', 0.498);
    check('س', 0.127);
  });

  it('moves a tall «أ» down more than a low «م»', () => {
    const m = cairoInitialOffset('م', 34, 48, PR);
    const alef = cairoInitialOffset('أ', 34, 48, PR);
    expect(alef.y).toBeGreaterThan(m.y);
  });

  it('falls back to the letter-body middle for unknown characters', () => {
    expect(cairoInitialOffset('★', 20, 28, PR)).toEqual({
      x: 0,
      y: cairoOpticalOffsetY(20, 28, PR),
    });
  });
});
