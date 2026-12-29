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
      const {y} = cairoInitialOffset(letter, fontSize, lineHeight, PR, 'android');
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

// Jest runs as iOS by default, so the Android expectations pass 'android'.
const androidOptical = (
  fontSize: number,
  lineHeight: number,
  pixelRatio: number,
  middleEm?: number,
) =>
  cairoOpticalOffsetY(
    fontSize,
    lineHeight,
    pixelRatio,
    middleEm ?? 0.25,
    'android',
  );

// Baseline (pt from the top of the line box) as laid out by RN on iOS.
const iosBaseline = (fontSize: number, lineHeight: number) => {
  const fontLineHeight = (1.303 + 0.571) * fontSize;
  return lineHeight < fontLineHeight
    ? lineHeight - 0.571 * fontSize
    : 1.303 * fontSize + (lineHeight - fontLineHeight) / 2;
};

describe('cairoOpticalOffsetY on iOS', () => {
  it('moves avatar-sized text down when lineHeight is below the font line height', () => {
    // Settings avatar: 20pt, lineHeight 28 < 37.48.
    const offset = cairoOpticalOffsetY(20, 28, 3, 0.342, 'ios');
    const inkCentre = iosBaseline(20, 28) - 0.342 * 20 + offset;
    expect(inkCentre).toBeCloseTo(14, 6);
    expect(offset).toBeGreaterThan(4);
  });

  it('centres the letter body when lineHeight is at least the font line height', () => {
    // Plan day letters: 10pt, lineHeight 20 >= 18.74.
    const offset = cairoOpticalOffsetY(10, 20, 3, 0.25, 'ios');
    const bodyMiddle = iosBaseline(10, 20) - 0.25 * 10 + offset;
    expect(bodyMiddle).toBeCloseTo(10, 6);
    // Close to the Android value in this case.
    expect(Math.abs(offset - androidOptical(10, 20, 3))).toBeLessThan(0.05);
  });

  it('is continuous where lineHeight equals the font line height', () => {
    const fontLineHeight = (1.303 + 0.571) * 16;
    const below = cairoOpticalOffsetY(
      16,
      fontLineHeight - 1e-6,
      3,
      0.25,
      'ios',
    );
    const above = cairoOpticalOffsetY(
      16,
      fontLineHeight + 1e-6,
      3,
      0.25,
      'ios',
    );
    expect(below).toBeCloseTo(above, 4);
  });

  it('does not depend on the pixel ratio', () => {
    expect(cairoOpticalOffsetY(20, 28, 2, 0.342, 'ios')).toBe(
      cairoOpticalOffsetY(20, 28, 3, 0.342, 'ios'),
    );
  });
});

describe('cairoInitialOffset on iOS', () => {
  it.each([
    ['D', 20, 28, 0.342],
    ['D', 34, 48, 0.342],
    ['م', 34, 48, 0.085],
    ['أ', 34, 48, 0.498],
  ])(
    'puts the ink of %s (%ipt) on the circle centre',
    (letter, fontSize, lineHeight, cy) => {
      const {y} = cairoInitialOffset(
        letter as string,
        fontSize as number,
        lineHeight as number,
        3,
        'ios',
      );
      const inkCentre =
        iosBaseline(fontSize as number, lineHeight as number) -
        (cy as number) * (fontSize as number) +
        y;
      expect(inkCentre).toBeCloseTo((lineHeight as number) / 2, 6);
    },
  );

  it('keeps the horizontal offset', () => {
    expect(cairoInitialOffset('D', 20, 28, 3, 'ios').x).toBe(
      cairoInitialOffset('D', 20, 28, 3, 'android').x,
    );
  });
});

describe('Android offsets stay unchanged', () => {
  // Values produced by origin/main (2a6034c), which used the Android model
  // on every platform.
  it.each([
    [9, 28.8, 2.625, -1.1785714285714286],
    [20, 40, 3, -2.3333333333333335],
    [100, 187.4, 1, -12],
    [20, 28, 3, -2.3333333333333335],
    [34, 48, 3, -3.8333333333333335],
    [13, 20, 3, -1.4166666666666667],
    [9, 20, 3, -1.0833333333333333],
    [10, 20, 3, -1.1666666666666667],
    [16, 26, 2.625, -1.9047619047619047],
  ])('cairoOpticalOffsetY(%p, %p, %p)', (fs, lh, pr, expected) => {
    expect(androidOptical(fs, lh, pr)).toBe(expected);
  });

  it('cairoInitialOffset matches origin/main on Android', () => {
    expect(cairoInitialOffset('D', 20, 28, 3, 'android').y).toBe(
      -0.4933333333333323,
    );
    expect(cairoInitialOffset('D', 34, 48, 3, 'android').y).toBe(
      -0.7053333333333333,
    );
    expect(cairoInitialOffset('م', 34, 48, 2.625, 'android').y).toBe(
      -9.681428571428569,
    );
    expect(cairoInitialOffset('★', 20, 28, 3, 'android').y).toBe(
      androidOptical(20, 28, 3),
    );
  });
});
