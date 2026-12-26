/**
 * @jest-environment node
 */
/* eslint-disable no-undef */
import {
  calculateAspectRatio,
  calculateCAGR,
  longestComSubstring,
  longestComSubsequence,
  isHit,
  inRate,
  randomBoolean,
  calcContainImageSizeAndPosition,
} from "../lib/index.esm";

const millisecondsPerDay = 24 * 60 * 60 * 1000;

function expectedCAGR(totalReturn, durationInDays) {
  return Math.pow(1 + totalReturn, 365 / durationInDays) - 1;
}

describe("calcContainImageSizeAndPosition", () => {
  test("centers an image that is shorter than the viewport", () => {
    expect(calcContainImageSizeAndPosition({
      oriImageWidth: 300,
      oriImageHeight: 300,
      viewportWidth: 375,
      viewportHeight: 812,
    })).toEqual({
      targetImageWidth: 375,
      targetImageHeight: 375,
      top: 218.5,
      wPer: 1.25,
    });
  });

  test("starts a taller image at the top", () => {
    expect(calcContainImageSizeAndPosition({
      oriImageWidth: 100,
      oriImageHeight: 400,
      viewportWidth: 200,
      viewportHeight: 200,
    })).toEqual({
      targetImageWidth: 200,
      targetImageHeight: 800,
      top: 0,
      wPer: 2,
    });
  });

  test("returns finite zeros when a dimension cannot be scaled", () => {
    const zeros = {
      targetImageWidth: 0,
      targetImageHeight: 0,
      top: 0,
      wPer: 0,
    };
    expect(calcContainImageSizeAndPosition()).toEqual(zeros);
    expect(calcContainImageSizeAndPosition({
      oriImageWidth: 0,
      oriImageHeight: 300,
      viewportWidth: 375,
      viewportHeight: 812,
    })).toEqual(zeros);
    expect(calcContainImageSizeAndPosition({
      oriImageWidth: Number.POSITIVE_INFINITY,
      oriImageHeight: 300,
      viewportWidth: 375,
      viewportHeight: 812,
    })).toEqual(zeros);
  });
});

describe("calculateAspectRatio", () => {
  it.each([
    [ 1920, 1080, "16x9" ],
    [ 3840, 2160, "16x9" ],
    [ 1280, 720, "16x9" ],
    [ 1600, 1200, "4x3" ],
    [ 900, 1200, "3x4" ],
    [ 900, 1600, "9x16" ],
    [ 1080, 1920, "9x16" ],
    [ 1200, 1600, "3x4" ],
    [ 1, 1, "1x1" ],
    [ 1080, 1080, "1x1" ],
    [ 16, 9, "16x9" ],
    [ 3, 4, "3x4" ],
    [ 2, 3, "2x3" ],
    [ 1000, 700, "10x7" ],
    [ 2560, 1080, "64x27" ],
    [ 3440, 1440, "43x18" ],
    [ 1, 2, "1x2" ],
    [ 2, 1, "2x1" ],
    [ Number.MAX_SAFE_INTEGER, 1, `${Number.MAX_SAFE_INTEGER}x1` ],
  ])("reduces %i by %i to %s", (width, height, ratio) => {
    expect(calculateAspectRatio(width, height)).toBe(ratio);
  });

  it.each([
    [ 0, 100 ],
    [ 100, 0 ],
    [ 0, 0 ],
    [ -100, 200 ],
    [ 100, -200 ],
    [ -100, -200 ],
  ])("rejects non-positive dimensions %p by %p", (width, height) => {
    expect(() => calculateAspectRatio(width, height)).toThrow(RangeError);
    expect(() => calculateAspectRatio(width, height)).toThrow(
      "width and height must be greater than zero."
    );
  });

  it.each([
    900.5,
    0.5,
    NaN,
    Infinity,
    -Infinity,
    Number.MAX_SAFE_INTEGER + 1,
    "900",
    null,
    undefined,
    true,
    {},
    [],
  ])("rejects invalid width %p", (width) => {
    expect(() => calculateAspectRatio(width, 1200)).toThrow(TypeError);
    expect(() => calculateAspectRatio(width, 1200)).toThrow(
      "width must be a safe integer."
    );
  });

  it.each([
    1200.25,
    0.5,
    NaN,
    Infinity,
    -Infinity,
    Number.MAX_SAFE_INTEGER + 1,
    "1200",
    null,
    undefined,
    false,
    {},
    [],
  ])("rejects invalid height %p", (height) => {
    expect(() => calculateAspectRatio(900, height)).toThrow(TypeError);
    expect(() => calculateAspectRatio(900, height)).toThrow(
      "height must be a safe integer."
    );
  });
});

describe("calculateCAGR", () => {
  const startDate = "2022-04-01";
  const endDate = "2025-10-01";

  it.each([ 0.202, "20.2%", "20.2", " 20.2% ", "+20.2%", "2.02e1%" ])(
    "treats %p as a 20.2% total return",
    (totalReturnRate) => {
      expect(calculateCAGR(startDate, endDate, totalReturnRate)).toBeCloseTo(
        calculateCAGR(startDate, endDate, 0.202),
        14
      );
    }
  );

  it.each([ -0.155, "-15.5%", "-15.5", " -15.5% " ])(
    "treats %p as a -15.5% total return",
    (totalReturnRate) => {
      const result = calculateCAGR(startDate, endDate, totalReturnRate);
      expect(result).toBeCloseTo(
        calculateCAGR(startDate, endDate, -0.155),
        14
      );
      expect(result).toBeLessThan(0);
    }
  );

  it.each([ 0, "0", "0%", " 0% " ])(
    "returns zero for %p",
    (totalReturnRate) => {
      expect(calculateCAGR(startDate, endDate, totalReturnRate)).toBe(0);
    }
  );

  it.each([ [ "10%", 0.1 ], [ "200%", 2 ], [ 8, 8 ], [ 1e-16, 1e-16 ] ])(
    "returns the exact input ratio for %p over a 365-day period",
    (rate, expected) => {
      expect(calculateCAGR(0, 365 * millisecondsPerDay, rate)).toBe(expected);
    }
  );

  it.each([
    [ 182.5, "200%", 8 ],
    [ 730, "2400%", 4 ],
    [ 1095, "700%", 1 ],
  ])("preserves exact compound growth over %p days", (days, rate, expected) => {
    expect(calculateCAGR(0, days * millisecondsPerDay, rate)).toBe(expected);
  });

  it("annualizes positive returns upward for short periods", () => {
    expect(calculateCAGR("2025-01-01", "2025-07-02", "10%")).toBeGreaterThan(
      0.1
    );
  });

  it("annualizes positive returns downward for long periods", () => {
    expect(calculateCAGR("2020-01-01", "2025-01-01", "50%")).toBeLessThan(
      0.5
    );
  });

  it("uses the actual elapsed duration across a leap-year interval", () => {
    expect(calculateCAGR("2024-01-01T00:00:00Z", "2025-01-01T00:00:00Z", "10%")).toBeCloseTo(
      expectedCAGR(0.1, 366),
      14
    );
  });

  it("preserves fractional days from time-of-day components", () => {
    const result = calculateCAGR(
      "2025-01-01 00:00:00",
      "2026-01-01 12:00:00",
      "10%"
    );
    expect(result).toBeCloseTo(expectedCAGR(0.1, 365.5), 14);
    expect(result).not.toBe(0.1);
  });

  it("accepts millisecond timestamps", () => {
    const start = Date.UTC(2025, 0, 1);
    const end = start + 365 * millisecondsPerDay;
    expect(calculateCAGR(start, end, 0.1)).toBeCloseTo(0.1, 14);
  });

  it("accepts Date instances without mutating them", () => {
    const start = new Date("2025-01-01T00:00:00Z");
    const end = new Date("2026-01-01T00:00:00Z");
    const startTime = start.getTime();
    const endTime = end.getTime();

    expect(calculateCAGR(start, end, "10%")).toBeCloseTo(0.1, 14);
    expect(start.getTime()).toBe(startTime);
    expect(end.getTime()).toBe(endTime);
  });

  it.each([
    [ "2025-01-01", "2026-01-01" ],
    [ "2025-01-01 12:30", "2026-01-01 12:30" ],
    [ "2025-01-01 12:30:45", "2026-01-01 12:30:45" ],
    [ "2025-01-01T12:30", "2026-01-01T12:30" ],
    [ "2025-01-01T12:30:45", "2026-01-01T12:30:45" ],
  ])("accepts supported local date strings %s and %s", (start, end) => {
    expect(calculateCAGR(start, end, "10%")).toBeCloseTo(0.1, 14);
  });

  it.each([
    [ "2025-01-01T00:00:00Z", "2026-01-01T00:00:00Z" ],
    [ "2025-01-01T08:00:00+08:00", "2026-01-01T08:00:00+08:00" ],
  ])("accepts supported zoned ISO strings %s and %s", (start, end) => {
    expect(calculateCAGR(start, end, "10%")).toBeCloseTo(0.1, 14);
  });

  it("divides string rates by 100 exactly once and leaves numbers unchanged", () => {
    expect(calculateCAGR("2025-01-01", "2026-01-01", "20.2")).toBeCloseTo(
      0.202,
      14
    );
    expect(calculateCAGR("2025-01-01", "2026-01-01", 20.2)).toBeCloseTo(
      20.2,
      14
    );
  });

  it("preserves very small returns rather than rounding them away", () => {
    expect(calculateCAGR(0, 730 * millisecondsPerDay, 1e-16)).toBeCloseTo(5e-17, 25);
  });

  it("returns a full-precision result without internal rounding", () => {
    const result = calculateCAGR(startDate, endDate, 0.202);
    const durationInDays =
      (new Date(2025, 9, 1).getTime() - new Date(2022, 3, 1).getTime()) /
      millisecondsPerDay;
    expect(result).toBeCloseTo(expectedCAGR(0.202, durationInDays), 14);
    expect(result).not.toBe(Number(result.toFixed(4)));
  });

  it.each([
    [ "invalid", "2026-01-01" ],
    [ "", "2026-01-01" ],
    [ "2025-02-30", "2026-01-01" ],
    [ 8640000000000001, "2026-01-01" ],
    [ new Date("invalid"), "2026-01-01" ],
  ])("rejects invalid start date %p", (start, end) => {
    expect(() => calculateCAGR(start, end, "10%")).toThrow(TypeError);
  });

  it.each([
    [ "2025-01-01", "invalid" ],
    [ "2025-01-01", "" ],
    [ "2025-01-01", "2026-02-30" ],
    [ "2025-01-01", 8640000000000001 ],
    [ "2025-01-01", new Date("invalid") ],
  ])("rejects invalid end date %p", (start, end) => {
    expect(() => calculateCAGR(start, end, "10%")).toThrow(TypeError);
  });

  it.each([
    [ "2025-01-01", "2025-01-01" ],
    [ "2025-01-02", "2025-01-01" ],
  ])("requires the end date to be later than the start date", (start, end) => {
    expect(() => calculateCAGR(start, end, "10%")).toThrow(RangeError);
  });

  it.each([ -1, -1.1 ])("rejects impossible numeric return %p", (returnRate) => {
    expect(() => calculateCAGR(startDate, endDate, returnRate)).toThrow(
      RangeError
    );
  });

  it.each([ NaN, Infinity, -Infinity ])(
    "rejects non-finite numeric return %p",
    (returnRate) => {
      expect(() => calculateCAGR(startDate, endDate, returnRate)).toThrow(
        TypeError
      );
    }
  );

  it.each([ "-100%", "-100", "-110%", "-110" ])(
    "rejects impossible string return %p",
    (returnRate) => {
      expect(() => calculateCAGR(startDate, endDate, returnRate)).toThrow(
        RangeError
      );
    }
  );

  it.each([
    "",
    " ",
    "%",
    "abc",
    "20 percent",
    "20%abc",
    "20.2%%",
    "--20%",
    "+-20%",
    "NaN",
    "Infinity",
    "-Infinity",
  ])("rejects malformed string return %p in full", (returnRate) => {
    expect(() => calculateCAGR(startDate, endDate, returnRate)).toThrow(
      TypeError
    );
  });

  it.each([ null, undefined, {}, [], true, false ])(
    "rejects invalid runtime return type %p",
    (returnRate) => {
      expect(() => calculateCAGR(startDate, endDate, returnRate)).toThrow(
        TypeError
      );
    }
  );

  it("accepts a valid return close to a complete loss", () => {
    const result = calculateCAGR(startDate, endDate, -0.999);
    expect(Number.isFinite(result)).toBe(true);
    expect(result).toBeLessThan(0);
  });

  it("rejects a non-finite calculated CAGR", () => {
    expect(() => calculateCAGR(0, 1, 1)).toThrow(RangeError);
  });
});

describe("longestComSubstring", () => {
  it("should return 3 for \"fish\" and \"finish\"", () => {
    expect(longestComSubstring("fish", "finish")).toEqual(3);
  });

  it("should return 0 for \"abc\" and \"def\"", () => {
    expect(longestComSubstring("abc", "def")).toEqual(0);
  });

  it("should return 1 for \"abc\" and \"bcd\"", () => {
    expect(longestComSubstring("abc", "bcd")).toEqual(2);
  });

  it("should return 2 for \"abc\" and \"ab\"", () => {
    expect(longestComSubstring("abc", "ab")).toEqual(2);
  });

  it("should return 1 for \"abc\" and \"bc\"", () => {
    expect(longestComSubstring("abc", "bc")).toEqual(2);
  });

  it("should return 0 when either input is empty", () => {
    expect(longestComSubstring("", "abc")).toBe(0);
    expect(longestComSubstring("abc", "")).toBe(0);
  });
});

describe("longestComSubsequence", () => {
  it("should return 4 for \"fish\" and \"finish\"", () => {
    expect(longestComSubsequence("fish", "finish")).toEqual(4);
  });

  it("should return 0 for \"abc\" and \"def\"", () => {
    expect(longestComSubsequence("abc", "def")).toEqual(0);
  });

  it("should return 2 for \"abc\" and \"bcd\"", () => {
    expect(longestComSubsequence("abc", "bcd")).toEqual(2);
  });

  it("should return 2 for \"abc\" and \"ab\"", () => {
    expect(longestComSubsequence("abc", "ab")).toEqual(2);
  });

  it("should return 2 for \"abc\" and \"bc\"", () => {
    expect(longestComSubsequence("abc", "bc")).toEqual(2);
  });

  it("should return 0 when either input is empty", () => {
    expect(longestComSubsequence("", "abc")).toBe(0);
    expect(longestComSubsequence("abc", "")).toBe(0);
  });
});

describe("long string inputs", () => {
  const repeated = "a".repeat(500);

  it("calculates the longest common substring without spreading the result matrix", () => {
    expect(longestComSubstring(repeated, repeated)).toBe(500);
  });

  it("calculates the longest common subsequence without spreading the result matrix", () => {
    expect(longestComSubsequence(repeated, repeated)).toBe(500);
  });
});

describe("randomBoolean", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    [ 0, 0, false ],
    [ 0.49, 0.5, true ],
    [ 0.5, 0.5, false ],
    [ 0.999999, 1, true ],
  ])("with random %p and rate %p returns %p", (random, rate, expected) => {
    jest.spyOn(Math, "random").mockReturnValue(random);

    expect(randomBoolean(rate)).toBe(expected);
  });

  it("keeps isHit and inRate equivalent to the canonical function", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.25);

    expect(randomBoolean(0.5)).toBe(true);
    expect(isHit(0.5)).toBe(true);
    expect(inRate(0.5)).toBe(true);
  });
});
