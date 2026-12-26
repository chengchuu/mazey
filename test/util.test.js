/**
 * @jest-environment node
 */
/* eslint-disable no-undef */
import {
  camelCaseToKebabCase, camelCase2Underscore,
  convertCamelToSnake, convertCamelToUnder, convertSnakeToCamel, convertUnderToCamel,
  formatPercentage,
  deepCopy, deepCopyObject, deepFreeze, assignDefined, repeatUntilConditionMet,
  formatDate, parseLocalDateTime, formatLocalDateTime, subYears,
  generateCalendarVersion, isValidDate,
  isToday, isThisYear, isThisMonth, isThisWeek, isThisHour,
  formatDistanceToNow, isBrowser, waitTime, isArray,
  isJsonString, isNumber, isPureObject, isNonEmptyObject,
  parseJsonSafe,
  isValidData, isValidEmail, isMobile, isValidPhoneNumber, isNonEmptyArray,
  getDateDifference, getFriendlyInterval, formatDurationFromMs,
  getFileSize, formatByteSize, getCurrentVersion,
  genUniqueNumString, generateRndNum, genHashCode, sha256Hex,
  floatToPercent, floatFixed, throttle, debounce,
  doFn, mNow, mTrim, removeHtml, truncateZHString, friendlyInterval,
  join, compatibleExist,
  convertKebabToCamel, convert10To26, zAxiosIsValidRes,
  unsanitize, sanitizeInput, unsanitizeInput, escapeHtmlAttribute,
  isFunction, isString, isBoolean, isNullish, isUdfOrNul, toJavaScriptGlobalName,
} from "../lib/index.esm";
import { webcrypto } from "node:crypto";
import { runInNewContext } from "vm";

test("isNumber: Is -1/123/Infinity/NaN Number?", () => {
  expect(isNumber(-1)).toBe(true);
  expect(isNumber(123)).toBe(true);
  expect(isNumber("123")).toBe(false);
  expect(isNumber(Infinity)).toBe(false);
  expect(isNumber(Infinity, { isInfinityAsNumber: true })).toBe(true);
  expect(isNumber(NaN)).toBe(false);
  expect(isNumber(NaN, { isNaNAsNumber: true, isInfinityAsNumber: true })).toBe(true);
});

test("isNumber: Preserve isUnFiniteAsNumber compatibility", () => {
  expect(isNumber(Infinity, { isUnFiniteAsNumber: true })).toBe(true);
  expect(isNumber(-Infinity, { isUnFiniteAsNumber: true })).toBe(true);
  expect(isNumber(NaN, { isUnFiniteAsNumber: true })).toBe(false);
  expect(isNumber(NaN, {
    isNaNAsNumber: true,
    isUnFiniteAsNumber: true,
  })).toBe(true);
});

describe("isNumber constraints", () => {
  test("applies inclusive minimum and maximum bounds independently", () => {
    expect(isNumber(-5, { min: -5 })).toBe(true);
    expect(isNumber(-6, { min: -5 })).toBe(false);
    expect(isNumber(10, { max: 10 })).toBe(true);
    expect(isNumber(11, { max: 10 })).toBe(false);
  });

  test("combines integer and inclusive range constraints", () => {
    const options = { integer: true, min: 1, max: 31 };

    expect(isNumber(1, options)).toBe(true);
    expect(isNumber(31, options)).toBe(true);
    expect(isNumber(0, options)).toBe(false);
    expect(isNumber(32, options)).toBe(false);
    expect(isNumber(12.5, options)).toBe(false);
  });

  test("rejects invalid or reversed bounds without throwing", () => {
    expect(isNumber(5, { min: Number.NaN })).toBe(false);
    expect(isNumber(5, { max: Number.NaN })).toBe(false);
    expect(isNumber(5, { min: 10, max: 1 })).toBe(false);
    expect(isNumber(5, { min: "1" })).toBe(false);
  });

  test("does not allow constrained NaN or non-integer infinities", () => {
    expect(isNumber(NaN, { isNaNAsNumber: true, min: 0 })).toBe(false);
    expect(isNumber(NaN, { isNaNAsNumber: true, integer: true })).toBe(false);
    expect(isNumber(Infinity, { isInfinityAsNumber: true, min: 0 })).toBe(true);
    expect(isNumber(Infinity, { isInfinityAsNumber: true, integer: true })).toBe(false);
    expect(isNumber(Infinity, { isUnFiniteAsNumber: true, max: 100 })).toBe(false);
  });
});

test("camelCaseToKebabCase: Transfer 'aBC' to 'a-b-c'?", () => {
  expect(camelCaseToKebabCase("aBC")).toBe("a-b-c");
});

test("camelCase2Underscore: Transfer 'ABC' to 'a_b_c'?", () => {
  expect(camelCase2Underscore("ABC")).toBe("a_b_c");
});

describe("toJavaScriptGlobalName", () => {
  it.each([
    [ "my-library", "MY_LIBRARY" ],
    [ "@scope/my-library", "_SCOPE_MY_LIBRARY" ],
    [ "9patch", "_9PATCH" ],
    [ "$cache_key", "$CACHE_KEY" ],
    [ "", "_" ],
    [ "a..b", "A__B" ],
    [ "工具", "__" ],
  ])("converts %p to %p", (value, expected) => {
    expect(toJavaScriptGlobalName(value)).toBe(expected);
  });

  it("rejects non-string runtime input", () => {
    expect(() => toJavaScriptGlobalName(123)).toThrow(TypeError);
  });

  it("is repeatable and does not mutate the input", () => {
    const value = "@scope/my-library";
    expect(toJavaScriptGlobalName(value)).toBe(toJavaScriptGlobalName(value));
    expect(value).toBe("@scope/my-library");
  });
});

test("mTrim: Transfer ' 1 2 3 ' to '1 2 3'?", () => {
  expect(mTrim(" 1 2 3 ")).toBe("1 2 3");
});

test("mTrim: Transfer 'abc ' to 'abc'?", () => {
  expect(mTrim("abc ")).toBe("abc");
});

test("mTrim: Trims Unicode and all-whitespace strings", () => {
  expect(mTrim("\u00a0\u3000Mazey\u3000\u00a0")).toBe("Mazey");
  expect(mTrim("\t\n\u3000")).toBe("");
});

test("join: joins truthy values and skips falsy values", () => {
  expect(join(" - ", 123, 456)).toBe("123 - 456");
  expect(join("-", "a", "", "b", null, 0, "c")).toBe("a-b-c");
  expect(join(" - ")).toBe("");
});

test("compatibleExist: returns the value, replacement, or default dash", () => {
  expect(compatibleExist("")).toBe("——");
  expect(compatibleExist("", "N.A.")).toBe("N.A.");
  expect(compatibleExist("Mazey", "N.A.")).toBe("Mazey");
  expect(compatibleExist(undefined)).toBe("——");
  expect(compatibleExist(null, "N.A.")).toBe("N.A.");
  expect(compatibleExist(0, "N.A.")).toBe("N.A.");
  expect(compatibleExist(false, "N.A.")).toBe("N.A.");
  expect(compatibleExist(2, "N.A.")).toBe(2);
  expect(compatibleExist(true)).toBe(true);
});

test("mNow: Delegates to Date.now", () => {
  const now = jest.spyOn(Date, "now").mockReturnValue(123456789);
  expect(mNow()).toBe(123456789);
  expect(now).toHaveBeenCalledTimes(1);
  now.mockRestore();
});

test("deepCopyObject: Transfer 'abc' to 'abc'?", () => {
  expect(deepCopyObject("abc")).toBe("abc");
});

describe("deepCopy", () => {
  it("preserves arrays while cloning nested values", () => {
    const value = [ { id: 1 }, [ 2 ] ];
    const result = deepCopy(value);

    expect(result).toEqual(value);
    expect(Array.isArray(result)).toBe(true);
    expect(result).not.toBe(value);
    expect(result[0]).not.toBe(value[0]);
    expect(result[1]).not.toBe(value[1]);
  });

  it("returns null unchanged and clones Date instances", () => {
    const date = new Date(1234);

    expect(deepCopy(null)).toBeNull();
    expect(deepCopy(date)).toEqual(date);
    expect(deepCopy(date)).not.toBe(date);
  });

  it("preserves circular references and values that JSON serialization loses", () => {
    const symbol = Symbol("symbol");
    const value = {
      nested: { optional: undefined },
      pattern: /mazey/gi,
      map: new Map([ [ "key", { value: 1 } ] ]),
      [symbol]: "symbol value",
    };
    value.self = value;

    const result = deepCopy(value);

    expect(result).not.toBe(value);
    expect(result.self).toBe(result);
    expect(result.nested).toEqual({ optional: undefined });
    expect(result.nested).not.toBe(value.nested);
    expect(result.pattern).toEqual(/mazey/gi);
    expect(result.map.get("key")).toEqual({ value: 1 });
    expect(result.map.get("key")).not.toBe(value.map.get("key"));
    expect(result[symbol]).toBe("symbol value");
  });

  it.each([ "d", "v" ])("preserves the supported RegExp %s flag", flag => {
    let pattern;
    try {
      pattern = new RegExp("a", flag);
    } catch (error) {
      return;
    }

    const result = deepCopy(pattern);

    expect(result.flags).toBe(pattern.flags);
  });

  it("clones supported built-ins from another realm", () => {
    const value = runInNewContext(`({
      date: new Date(1234),
      pattern: /mazey/g,
      map: new Map([["key", { value: 1 }]]),
      set: new Set([{ value: 2 }]),
      bytes: new Uint8Array([10, 20])
    })`);

    const result = deepCopy(value);

    expect(result).not.toBe(value);
    expect(result.date).not.toBe(value.date);
    expect(result.date.getTime()).toBe(1234);
    expect(result.pattern).not.toBe(value.pattern);
    expect(result.pattern.flags).toBe("g");
    expect(result.map).not.toBe(value.map);
    expect(result.map.get("key")).toEqual({ value: 1 });
    expect(result.map.get("key")).not.toBe(value.map.get("key"));
    expect(result.set).not.toBe(value.set);
    expect(result.bytes).not.toBe(value.bytes);
    expect(Array.from(result.bytes)).toEqual([ 10, 20 ]);
    expect(result.bytes.buffer).not.toBe(value.bytes.buffer);
  });

  it("does not use Symbol.toStringTag as a built-in brand", () => {
    const value = {
      nested: { id: 1 },
      [Symbol.toStringTag]: "Date",
    };

    const result = deepCopy(value);

    expect(result).not.toBe(value);
    expect(result.nested).toEqual({ id: 1 });
    expect(result.nested).not.toBe(value.nested);
    expect(result[Symbol.toStringTag]).toBe("Date");
  });

  it("clones binary views with a valid shared backing buffer", () => {
    const buffer = new ArrayBuffer(4);
    const bytes = new Uint8Array(buffer);
    bytes.set([ 10, 20, 30, 40 ]);
    const value = {
      buffer,
      bytes: new Uint8Array(buffer, 1, 2),
      view: new DataView(buffer, 1, 2),
    };

    const result = deepCopy(value);

    expect(result.buffer).not.toBe(buffer);
    expect(result.bytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(result.bytes)).toEqual([ 20, 30 ]);
    expect(result.view).toBeInstanceOf(DataView);
    expect(result.view.getUint8(0)).toBe(20);
    expect(result.bytes.buffer).toBe(result.buffer);
    expect(result.view.buffer).toBe(result.buffer);
  });

  it("clones SharedArrayBuffer views when the runtime supports them", () => {
    if (typeof SharedArrayBuffer === "undefined") return;
    const buffer = new SharedArrayBuffer(2);
    new Uint8Array(buffer).set([ 10, 20 ]);

    const result = deepCopy({
      buffer,
      bytes: new Uint8Array(buffer),
    });

    expect(result.buffer).not.toBe(buffer);
    expect(Array.from(result.bytes)).toEqual([ 10, 20 ]);
    expect(result.bytes.buffer).toBe(result.buffer);
  });

  it("preserves unsupported native objects instead of creating invalid instances", async () => {
    const promise = Promise.resolve("value");
    const weakMap = new WeakMap();

    const result = deepCopy({ promise, weakMap });

    expect(result.promise).toBe(promise);
    expect(result.weakMap).toBe(weakMap);
    await expect(result.promise).resolves.toBe("value");
    expect(() => result.weakMap.has({})).not.toThrow();
  });

  it("clones custom class state without aliasing the original instance", () => {
    class Secret {
      #value = 42;

      constructor() {
        this.options = { enabled: true };
      }

      read() {
        return this.#value;
      }
    }
    const value = new Secret();

    const result = deepCopy(value);

    expect(result).not.toBe(value);
    expect(result.options).toEqual({ enabled: true });
    expect(result.options).not.toBe(value.options);
    result.options.enabled = false;
    expect(value.options.enabled).toBe(true);
    expect(result.read).toBeUndefined();
    expect(value.read()).toBe(42);
  });

  it("clones circular plain objects with native WeakMap tracking", () => {
    const value = { nested: { id: 1 } };
    value.self = value;
    const objectResult = deepCopy(value);

    expect(objectResult).toEqual(value);
    expect(objectResult).not.toBe(value);
    expect(objectResult.nested).not.toBe(value.nested);
    expect(objectResult.self).toBe(objectResult);
  });
});

describe("assignDefined", () => {
  it("mutates and returns the target while applying sources from left to right", () => {
    const target = { value: "initial", count: 1 };
    const first = { value: "first", count: 2 };
    const second = { value: "second", count: undefined };

    const result = assignDefined(target, first, undefined, second);

    expect(result).toBe(target);
    expect(result).toEqual({ value: "second", count: 2 });
    expect(first).toEqual({ value: "first", count: 2 });
    expect(second).toEqual({ value: "second", count: undefined });
  });

  it("skips only undefined property values", () => {
    const target = {
      nullValue: "default",
      emptyValue: "default",
      zeroValue: 1,
      falseValue: true,
      undefinedValue: "default",
    };

    assignDefined(target, {
      nullValue: null,
      emptyValue: "",
      zeroValue: 0,
      falseValue: false,
      undefinedValue: undefined,
    });

    expect(target).toEqual({
      nullValue: null,
      emptyValue: "",
      zeroValue: 0,
      falseValue: false,
      undefinedValue: "default",
    });
  });

  it("copies only own enumerable string-keyed properties, including array indices", () => {
    const symbolKey = Symbol("symbol");
    const inherited = { inherited: "ignored" };
    const source = Object.create(inherited);
    source.visible = "copied";
    source[symbolKey] = "ignored";
    Object.defineProperty(source, "hidden", {
      enumerable: false,
      value: "ignored",
    });
    const target = {};

    assignDefined(target, source, [ "first", undefined, "third" ]);

    expect(target).toEqual({
      0: "first",
      2: "third",
      visible: "copied",
    });
    expect(target[symbolKey]).toBeUndefined();
  });

  it("copies __proto__ as an own property without changing the target prototype", () => {
    const target = {};
    const source = JSON.parse("{\"__proto__\":{\"polluted\":true}}");

    assignDefined(target, source);

    expect(Object.getPrototypeOf(target)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(target, "__proto__")).toBe(true);
    expect(target.__proto__).toEqual({ polluted: true });
    expect(target.polluted).toBeUndefined();
  });
});

describe("deepFreeze", () => {
  it("recursively freezes nested objects and arrays", () => {
    const value = {
      config: {
        entries: [
          { enabled: true },
        ],
      },
    };

    const result = deepFreeze(value);

    expect(result).toBe(value);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.config)).toBe(true);
    expect(Object.isFrozen(result.config.entries)).toBe(true);
    expect(Object.isFrozen(result.config.entries[0])).toBe(true);
  });

  it.each([ null, undefined, false, 0, "mazey" ])(
    "returns the primitive value %p unchanged",
    value => {
      expect(deepFreeze(value)).toBe(value);
    },
  );

  it("returns an already-frozen object unchanged", () => {
    const value = Object.freeze({ enabled: true });

    expect(deepFreeze(value)).toBe(value);
    expect(Object.isFrozen(value)).toBe(true);
  });

  it("freezes circular object graphs without overflowing", () => {
    const value = { child: {} };
    value.child.parent = value;

    expect(deepFreeze(value)).toBe(value);
    expect(Object.isFrozen(value)).toBe(true);
    expect(Object.isFrozen(value.child)).toBe(true);
  });
});

test("isJsonString: Is '['a', 'b', 'c']' a valid JSON string?", () => {
  expect(isJsonString("['a', 'b', 'c']")).toBe(false);
});

test("isJsonString: Is '[\"a\", \"b\", \"c\"]' a valid JSON string?", () => {
  expect(isJsonString("[\"a\", \"b\", \"c\"]")).toBe(true);
});

test("isJsonString: Accept valid JSON primitive values", () => {
  expect(isJsonString("123")).toBe(true);
  expect(isJsonString("true")).toBe(true);
  expect(isJsonString("null")).toBe(true);
});

test("isJsonString: Reject non-string values", () => {
  expect(isJsonString(123)).toBe(false);
  expect(isJsonString(true)).toBe(false);
});

test("generateRndNum: Can it produce an empty string?", () => {
  expect(generateRndNum(0)).toBe("");
});

test("generateRndNum: Invalid lengths terminate with an empty string", () => {
  expect(generateRndNum(-1)).toBe("");
  expect(generateRndNum(Infinity)).toBe("");
  expect(generateRndNum(NaN)).toBe("");
  expect(generateRndNum(2.9)).toHaveLength(2);
});

test("formatDate: String formatDate value?", () => {
  expect(formatDate("Tue Jan 11 2022 14:12:26 GMT+0800 (China Standard Time)", "yyyy-MM-dd hh:mm:ss").length).toBe(19);
  expect(formatDate(new Date(2022, 0, 11, 14, 12, 26), "yyyy-MM-dd hh:mm:ss")).toBe("2022-01-11 02:12:26");
});

test("formatDate: Number formatDate value?", () => {
  expect(formatDate(1641881235000, "yyyy-MM-dd hh:mm:ss").length).toBe(19);
  expect(formatDate(new Date(2022, 0, 11, 14, 7, 15), "yyyy-MM-dd hh:mm:ss")).toBe("2022-01-11 02:07:15");
});

test("formatDate: String formatDate value with 12-hour format and AM/PM", () => {
  expect(formatDate("Tue Jan 11 2022 14:12:26 GMT+0800 (China Standard Time)", "yyyy-MM-dd hh:mm:ss a").length).toBe(22);
  expect(formatDate(new Date(2022, 0, 11, 14, 12, 26), "yyyy-MM-dd hh:mm:ss a")).toBe("2022-01-11 02:12:26 PM");
});

test("formatDate: Number formatDate value with 12-hour format and AM/PM", () => {
  expect(formatDate(1641881235000, "yyyy-MM-dd hh:mm:ss a").length).toBe(22);
  expect(formatDate(new Date(2022, 0, 11, 14, 7, 15), "yyyy-MM-dd hh:mm:ss a")).toBe("2022-01-11 02:07:15 PM");
});

test("formatDate: Date object formatDate value with 12-hour format and AM/PM", () => {
  expect(formatDate(new Date(2014, 1, 11, 14, 30), "MM/dd/yyyy hh:mm a").length).toBe(19);
  expect(formatDate(new Date(2014, 1, 11, 14, 30), "MM/dd/yyyy hh:mm a")).toBe("02/11/2014 02:30 PM");
});

test("formatDate: String formatDate value with 24-hour format", () => {
  expect(formatDate("Tue Jan 11 2022 14:12:26 GMT+0800 (China Standard Time)", "yyyy-MM-dd HH:mm:ss").length).toBe(19);
  expect(formatDate(new Date(2022, 0, 11, 14, 12, 26), "yyyy-MM-dd HH:mm:ss")).toBe("2022-01-11 14:12:26");
});

test("formatDate: Number formatDate value with 24-hour format", () => {
  expect(formatDate(1641881235000, "yyyy-MM-dd HH:mm:ss").length).toBe(19);
  expect(formatDate(new Date(2022, 0, 11, 14, 7, 15), "yyyy-MM-dd HH:mm:ss")).toBe("2022-01-11 14:07:15");
});

test("formatDate: Date object formatDate value with 24-hour format", () => {
  expect(formatDate(new Date(2014, 1, 11, 14, 30), "MM/dd/yyyy HH:mm:ss")).toBe("02/11/2014 14:30:00");
});

test("formatDate: Edge case - 12:00:00 PM", () => {
  expect(formatDate(new Date(2022, 0, 11, 12, 0, 0), "yyyy-MM-dd hh:mm:ss a")).toBe("2022-01-11 12:00:00 PM");
  expect(formatDate(new Date(2022, 0, 11, 12, 0, 0), "yyyy-MM-dd HH:mm:ss")).toBe("2022-01-11 12:00:00");
});

test("formatDate: Edge case - 12:00:00 AM", () => {
  expect(formatDate(new Date(2022, 0, 11, 0, 0, 0), "yyyy-MM-dd hh:mm:ss a")).toBe("2022-01-11 12:00:00 AM");
  expect(formatDate(new Date(2022, 0, 11, 0, 0, 0), "yyyy-MM-dd HH:mm:ss")).toBe("2022-01-11 00:00:00");
});

test("formatDate: Edge case - Start of the day", () => {
  expect(formatDate(new Date(2024, 0, 1, 0, 0, 0), "yyyy-MM-dd HH:mm:ss")).toBe("2024-01-01 00:00:00");
});

test("formatDate: Preserves epoch timestamps and replaces repeated tokens", () => {
  const epoch = new Date(0);
  expect(formatDate(0, "yyyy-MM-dd HH:mm:ss")).toBe(formatDate(epoch, "yyyy-MM-dd HH:mm:ss"));
  expect(formatDate(new Date(2024, 0, 2), "yyyy/yyyy-MM/MM-dd/dd")).toBe("2024/2024-01/01-02/02");
});

test("formatDate pads years shorter than four digits", () => {
  const date = new Date(2026, 0, 1, 12);
  date.setFullYear(42);
  expect(formatDate(date)).toBe("0042-01-01");
});

test("formatDate: Rejects invalid dates", () => {
  expect(() => formatDate("not-a-date")).toThrow(RangeError);
});

describe("local datetime utilities", () => {
  test.each([
    [ "2026-07-21T14:30", [ 2026, 6, 21, 14, 30, 0, 0 ] ],
    [ "2026-07-21T14:30:45", [ 2026, 6, 21, 14, 30, 45, 0 ] ],
    [ "2026-07-21T14:30:45.1", [ 2026, 6, 21, 14, 30, 45, 100 ] ],
    [ "2026-07-21T14:30:45.12", [ 2026, 6, 21, 14, 30, 45, 120 ] ],
    [ "2026-07-21T14:30:45.123", [ 2026, 6, 21, 14, 30, 45, 123 ] ],
    [ "2024-02-29T00:00", [ 2024, 1, 29, 0, 0, 0, 0 ] ],
    [ "10000-01-01T00:00", [ 10000, 0, 1, 0, 0, 0, 0 ] ],
  ])("parses the strict local value %s", (value, expected) => {
    const date = parseLocalDateTime(value);

    expect(date).not.toBeNull();
    expect([
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    ]).toEqual(expected);
  });

  test.each([
    "",
    " 2026-07-21T14:30 ",
    "2026-07-21",
    "2026-07-21 14:30",
    "2026-7-21T14:30",
    "0000-01-01T00:00",
    "2023-02-29T14:30",
    "2026-04-31T14:30",
    "2026-07-21T24:00",
    "2026-07-21T14:60",
    "2026-07-21T14:30:60",
    "2026-07-21T14:30:45.1234",
    "2026-07-21T14:30Z",
  ])("rejects the invalid or unsupported local value %s", value => {
    expect(parseLocalDateTime(value)).toBeNull();
  });

  test("returns null for non-string runtime input", () => {
    expect(parseLocalDateTime(null)).toBeNull();
    expect(parseLocalDateTime(new Date())).toBeNull();
  });

  test("formats local fields at each supported precision", () => {
    const date = new Date(2026, 6, 21, 4, 5, 6, 7);

    expect(formatLocalDateTime(date)).toBe("2026-07-21T04:05");
    expect(formatLocalDateTime(date, { precision: "second" })).toBe(
      "2026-07-21T04:05:06"
    );
    expect(formatLocalDateTime(date, { precision: "millisecond" })).toBe(
      "2026-07-21T04:05:06.007"
    );
  });

  test("pads years to at least four digits", () => {
    const date = new Date(0);
    date.setFullYear(42, 0, 2);
    date.setHours(3, 4, 0, 0);

    expect(formatLocalDateTime(date)).toBe("0042-01-02T03:04");
    expect(parseLocalDateTime("0042-01-02T03:04")?.getFullYear()).toBe(42);

    date.setFullYear(10000, 0, 2);
    expect(formatLocalDateTime(date)).toBe("10000-01-02T03:04");
    expect(parseLocalDateTime("10000-01-02T03:04")?.getFullYear()).toBe(10000);
  });

  test("round-trips local wall-clock fields without mutating the input", () => {
    const original = new Date(2026, 6, 21, 14, 30, 45, 123);
    const originalTime = original.getTime();
    const value = formatLocalDateTime(original, { precision: "millisecond" });
    const parsed = parseLocalDateTime(value);

    expect(parsed).not.toBeNull();
    expect(parsed.getTime()).toBe(originalTime);
    expect(original.getTime()).toBe(originalTime);
  });

  test("supports Date objects from another realm", () => {
    const date = runInNewContext("new Date(2026, 6, 21, 14, 30, 45, 123)");

    expect(formatLocalDateTime(date, { precision: "millisecond" })).toBe(
      "2026-07-21T14:30:45.123"
    );
  });

  test("rejects invalid dates, non-Date values, and unsupported precision", () => {
    expect(() => formatLocalDateTime(new Date("invalid"))).toThrow(RangeError);
    expect(() => formatLocalDateTime("2026-07-21T14:30")).toThrow(TypeError);
    expect(() => formatLocalDateTime(new Date(), { precision: "hour" })).toThrow(
      TypeError
    );
  });
});

describe("subYears", () => {
  test("subtracts calendar years from Date and timestamp inputs", () => {
    const date = new Date(2014, 8, 1, 14, 30, 45, 123);
    const originalTime = date.getTime();
    const result = subYears(date, 5);

    expect([
      result.getFullYear(),
      result.getMonth(),
      result.getDate(),
      result.getHours(),
      result.getMinutes(),
      result.getSeconds(),
      result.getMilliseconds(),
    ]).toEqual([ 2009, 8, 1, 14, 30, 45, 123 ]);
    expect(subYears(date.getTime(), 5).getTime()).toBe(result.getTime());
    expect(date.getTime()).toBe(originalTime);
  });

  test.each([
    [ 1.9, 2025 ],
    [ 1.1, 2025 ],
    [ -1.9, 2027 ],
    [ -1.1, 2027 ],
    [ 0.9, 2026 ],
    [ -0.9, 2026 ],
  ])("rounds an amount of %s to the year %s", (amount, expectedYear) => {
    expect(subYears(new Date(2026, 6, 21), amount).getFullYear()).toBe(
      expectedYear
    );
  });

  test("clamps leap day to the final day of the destination month", () => {
    const result = subYears(new Date(2024, 1, 29, 12, 30), 1);

    expect([
      result.getFullYear(),
      result.getMonth(),
      result.getDate(),
      result.getHours(),
      result.getMinutes(),
    ]).toEqual([ 2023, 1, 28, 12, 30 ]);
    expect(subYears(new Date(2024, 1, 29), 4).getDate()).toBe(29);
  });

  test("returns a new Date without mutating the input", () => {
    const date = new Date(2026, 6, 21, 14, 30);
    const originalTime = date.getTime();
    const result = subYears(date, 0);

    expect(result).not.toBe(date);
    expect(result.getTime()).toBe(originalTime);
    expect(date.getTime()).toBe(originalTime);
  });

  test("supports Date objects from another realm", () => {
    const date = runInNewContext("new Date(2026, 6, 21, 14, 30)");

    expect(subYears(date, 2).getFullYear()).toBe(2024);
  });

  test.each([
    [ new Date("invalid"), 1 ],
    [ NaN, 1 ],
    [ Infinity, 1 ],
    [ new Date(), NaN ],
    [ new Date(), Infinity ],
    [ new Date(), null ],
    [ new Date(), true ],
    [ new Date(), "1" ],
    [ new Date(), Symbol("years") ],
  ])("returns an invalid Date for invalid input", (date, amount) => {
    expect(Number.isNaN(subYears(date, amount).getTime())).toBe(true);
  });
});

describe("isValidDate", () => {
  test.each([
    new Date(2020, 0, 1),
    new Date(0),
    new Date("2020-01-01T11:22:00"),
    runInNewContext("new Date(0)"),
  ])("accepts the valid Date instance %s", value => {
    expect(isValidDate(value)).toBe(true);
  });

  test("rejects invalid Date instances", () => {
    expect(isValidDate(new Date("invalid"))).toBe(false);
  });

  test.each([
    0,
    1577877720000,
    -1,
    8640000000000000,
  ])("accepts the valid millisecond timestamp %s", value => {
    expect(isValidDate(value)).toBe(true);
  });

  test.each([
    NaN,
    Infinity,
    -Infinity,
    8640000000000001,
    -8640000000000001,
  ])("rejects the invalid numeric value %s", value => {
    expect(isValidDate(value)).toBe(false);
  });

  test.each([
    "2020-01-01",
    "2020-01-01 11:22",
    "2020-01-01 11:22:33",
    "2020-01-01T11:22",
    "2020-01-01T11:22:33",
    "2020-02-29",
    "2020-01-01T11:22Z",
    "2020-01-01T11:22:33Z",
    "2020-01-01T11:22:33+08:00",
    "2020-01-01T11:22:33.123-05:30",
    " 2020-01-01 11:22 ",
  ])("accepts the valid date string %s", value => {
    expect(isValidDate(value)).toBe(true);
  });

  test.each([
    "",
    " ",
    "invalid",
    "2020",
    "2020-00-01",
    "2020-13-01",
    "2020-01-00",
    "2020-01-32",
    "2019-02-29",
    "2020-02-30",
    "2020-04-31",
    "2020-01-01 24:00",
    "2020-01-01 11:60",
    "2020-01-01 11:22:60",
    "2020-02-30T11:22:33Z",
    "2020-01-01T24:00:00Z",
    "2020-01-01T11:22:33+24:00",
    "01/01/2020",
  ])("rejects the invalid or unsupported date string %s", value => {
    expect(isValidDate(value)).toBe(false);
  });

  test.each([
    null,
    undefined,
    true,
    false,
    {},
    [],
    () => undefined,
    Symbol("date"),
  ])("rejects the unsupported value %s", value => {
    expect(isValidDate(value)).toBe(false);
  });
});

describe("current local date comparison utilities", () => {
  const now = new Date(2026, 6, 22, 14, 30, 20, 500);

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(now);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("isToday", () => {
    test.each([
      [ new Date(2026, 6, 22, 14, 30, 20, 500), true ],
      [ new Date(2026, 6, 22, 0, 0, 0, 0), true ],
      [ new Date(2026, 6, 22, 23, 59, 59, 999), true ],
      [ new Date(2026, 6, 21, 23, 59, 59, 999), false ],
      [ new Date(2026, 6, 23, 0, 0, 0, 0), false ],
      [ new Date(2026, 6, 22, 12).getTime(), true ],
      [ "2026-07-22 11:22:33", true ],
      [ new Date("invalid"), false ],
      [ "invalid", false ],
    ])("returns %s for %s", (value, expected) => {
      expect(isToday(value)).toBe(expected);
    });

    test("does not mutate Date inputs", () => {
      const value = new Date(2026, 6, 22, 1, 2, 3, 4);
      const originalTime = value.getTime();

      expect(isToday(value)).toBe(true);
      expect(value.getTime()).toBe(originalTime);
    });
  });

  describe("isThisYear", () => {
    test.each([
      [ new Date(2026, 0, 1), true ],
      [ new Date(2026, 11, 31, 23, 59, 59), true ],
      [ new Date(2025, 11, 31, 23, 59, 59), false ],
      [ new Date(2027, 0, 1), false ],
      [ "invalid", false ],
    ])("returns %s for %s", (value, expected) => {
      expect(isThisYear(value)).toBe(expected);
    });
  });

  describe("isThisMonth", () => {
    test.each([
      [ new Date(2026, 6, 1), true ],
      [ new Date(2026, 6, 31, 23, 59, 59), true ],
      [ new Date(2025, 6, 22), false ],
      [ new Date(2026, 5, 30), false ],
      [ new Date(2026, 7, 1), false ],
      [ "invalid", false ],
    ])("returns %s for %s", (value, expected) => {
      expect(isThisMonth(value)).toBe(expected);
    });

    test("handles January and December year boundaries", () => {
      jest.setSystemTime(new Date(2027, 0, 1, 12));

      expect(isThisMonth(new Date(2027, 0, 31))).toBe(true);
      expect(isThisMonth(new Date(2026, 0, 15))).toBe(false);
      expect(isThisMonth(new Date(2026, 11, 31))).toBe(false);
    });
  });

  describe("isThisWeek", () => {
    it("keeps both Monday boundaries at midnight when Sunday skips midnight", () => {
      // America/Santiago advanced from Saturday to 01:00 on this Sunday.
      jest.setSystemTime(new Date(2025, 8, 7, 12));
      expect(isThisWeek("2025-09-01 00:30")).toBe(true);
      expect(isThisWeek("2025-09-08 00:30")).toBe(false);
    });

    test.each([
      [ new Date(2026, 6, 20, 0, 0, 0, 0), true ],
      [ new Date(2026, 6, 21, 12), true ],
      [ new Date(2026, 6, 22, 12), true ],
      [ new Date(2026, 6, 23, 12), true ],
      [ new Date(2026, 6, 24, 12), true ],
      [ new Date(2026, 6, 25, 12), true ],
      [ new Date(2026, 6, 26, 23, 59, 59, 999), true ],
      [ new Date(2026, 6, 19, 23, 59, 59, 999), false ],
      [ new Date(2026, 6, 27, 0, 0, 0, 0), false ],
      [ "invalid", false ],
    ])("returns %s for %s", (value, expected) => {
      expect(isThisWeek(value)).toBe(expected);
    });

    test("handles a Monday-first week spanning two months", () => {
      jest.setSystemTime(new Date(2026, 6, 1, 12));

      expect(isThisWeek(new Date(2026, 5, 29, 0))).toBe(true);
      expect(isThisWeek(new Date(2026, 6, 5, 23, 59, 59, 999))).toBe(true);
      expect(isThisWeek(new Date(2026, 5, 28, 23, 59, 59, 999))).toBe(false);
      expect(isThisWeek(new Date(2026, 6, 6, 0))).toBe(false);
    });

    test("handles a Monday-first week spanning two years", () => {
      jest.setSystemTime(new Date(2027, 0, 1, 12));

      expect(isThisWeek(new Date(2026, 11, 28, 0))).toBe(true);
      expect(isThisWeek(new Date(2027, 0, 3, 23, 59, 59, 999))).toBe(true);
      expect(isThisWeek(new Date(2026, 11, 27, 23, 59, 59, 999))).toBe(false);
      expect(isThisWeek(new Date(2027, 0, 4, 0))).toBe(false);
    });
  });

  describe("isThisHour", () => {
    test.each([
      [ new Date(2026, 6, 22, 14, 30, 20, 500), true ],
      [ new Date(2026, 6, 22, 14, 0, 0, 0), true ],
      [ new Date(2026, 6, 22, 14, 59, 59, 999), true ],
      [ new Date(2026, 6, 22, 13, 59, 59, 999), false ],
      [ new Date(2026, 6, 22, 15, 0, 0, 0), false ],
      [ new Date(2026, 6, 21, 14, 30), false ],
      [ "invalid", false ],
    ])("returns %s for %s", (value, expected) => {
      expect(isThisHour(value)).toBe(expected);
    });
  });
});

describe("formatDistanceToNow", () => {
  const now = new Date(2026, 6, 22, 14, 30, 20, 500);
  const secondMs = 1000;
  const minuteMs = 60 * secondMs;
  const hourMs = 60 * minuteMs;
  const dayMs = 24 * hourMs;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(now);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test.each([
    [ 0, "less than a minute" ],
    [ 29 * secondMs, "less than a minute" ],
    [ 30 * secondMs - 1, "less than a minute" ],
    [ 30 * secondMs, "about 1 minute" ],
    [ 30 * secondMs + 1, "about 1 minute" ],
    [ 89 * secondMs, "about 1 minute" ],
    [ 90 * secondMs - 1, "about 1 minute" ],
    [ 90 * secondMs, "about 2 minutes" ],
    [ 90 * secondMs + 1, "about 2 minutes" ],
    [ 44 * minuteMs, "about 44 minutes" ],
    [ 45 * minuteMs - 1, "about 45 minutes" ],
    [ 45 * minuteMs, "about 1 hour" ],
    [ 45 * minuteMs + 1, "about 1 hour" ],
    [ 89 * minuteMs, "about 1 hour" ],
    [ 90 * minuteMs - 1, "about 1 hour" ],
    [ 90 * minuteMs, "about 2 hours" ],
    [ 90 * minuteMs + 1, "about 2 hours" ],
    [ 24 * hourMs - 1, "about 24 hours" ],
    [ 24 * hourMs, "about 1 day" ],
    [ 24 * hourMs + 1, "about 1 day" ],
    [ 42 * hourMs - 1, "about 1 day" ],
    [ 42 * hourMs, "about 2 days" ],
    [ 42 * hourMs + 1, "about 2 days" ],
    [ 30 * dayMs - 1, "about 30 days" ],
    [ 30 * dayMs, "about 1 month" ],
    [ 30 * dayMs + 1, "about 1 month" ],
    [ 45 * dayMs - 1, "about 1 month" ],
    [ 45 * dayMs, "about 2 months" ],
    [ 45 * dayMs + 1, "about 2 months" ],
    [ 60 * dayMs, "about 2 months" ],
    [ 365 * dayMs - 1, "about 12 months" ],
    [ 365 * dayMs, "about 1 year" ],
    [ 365 * dayMs + 1, "about 1 year" ],
    [ 545 * dayMs - 1, "about 1 year" ],
    [ 545 * dayMs, "about 1 year" ],
    [ 545 * dayMs + 1, "about 1 year" ],
    [ 730 * dayMs, "about 2 years" ],
  ])("formats a distance of %s milliseconds", (distance, expected) => {
    expect(formatDistanceToNow(now.getTime() - distance)).toBe(expected);
  });

  test("uses the same wording for past and future dates", () => {
    expect(formatDistanceToNow(now.getTime() - 2 * hourMs)).toBe("about 2 hours");
    expect(formatDistanceToNow(now.getTime() + 2 * hourMs)).toBe("about 2 hours");
  });

  test("supports timestamps, local strings, and zoned ISO strings", () => {
    expect(formatDistanceToNow(now.getTime() - 30 * secondMs)).toBe("about 1 minute");
    expect(formatDistanceToNow("2026-07-22 14:30:20")).toBe("less than a minute");
    expect(formatDistanceToNow(now.toISOString())).toBe("less than a minute");
    expect(
      formatDistanceToNow(now.toISOString().replace("Z", "+00:00"))
    ).toBe("less than a minute");
  });

  test.each([ new Date("invalid"), "invalid", "2026-02-30" ])(
    "returns an empty string for invalid input %s",
    value => {
      expect(formatDistanceToNow(value)).toBe("");
    }
  );
});

describe("generateCalendarVersion", () => {
  test.each([
    [ new Date(2026, 6, 11, 7, 40, 35), "2026.711.74035" ],
    [ new Date(2026, 6, 11, 0, 0, 0), "2026.711.0" ],
    [ new Date(2026, 7, 1, 8, 5, 9), "2026.801.80509" ],
    [ new Date(2026, 10, 1, 19, 8, 9), "2026.1101.190809" ],
    [ new Date(2027, 0, 1, 0, 0, 1), "2027.101.1" ],
  ])("formats %s as %s", (date, expected) => {
    expect(generateCalendarVersion(date)).toBe(expected);
  });

  test("defaults to the current local date and time", () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date(2028, 2, 4, 5, 6, 7));
      expect(generateCalendarVersion()).toBe("2028.304.50607");
    } finally {
      jest.useRealTimers();
    }
  });

  test("preserves an explicitly supplied zero timestamp", () => {
    expect(generateCalendarVersion(0)).toBe(generateCalendarVersion(new Date(0)));
  });

  test("returns exactly three normalized numeric segments", () => {
    const segments = generateCalendarVersion(new Date(2026, 0, 1, 0, 0, 1)).split(".");
    expect(segments).toHaveLength(3);
    segments.forEach(segment => {
      expect(segment).toMatch(/^(0|[1-9]\d*)$/);
      expect(segment).toBe(String(Number(segment)));
    });
  });

  test("increases using numeric Semantic Versioning precedence", () => {
    const compareVersions = (left, right) => {
      const leftSegments = left.split(".").map(Number);
      const rightSegments = right.split(".").map(Number);
      for (let i = 0; i < leftSegments.length; i++) {
        if (leftSegments[i] !== rightSegments[i]) {
          return leftSegments[i] - rightSegments[i];
        }
      }
      return 0;
    };
    const earlier = generateCalendarVersion(new Date(2026, 6, 11, 7, 40, 35));
    const later = generateCalendarVersion(new Date(2026, 6, 11, 7, 40, 36));
    const nextDay = generateCalendarVersion(new Date(2026, 6, 12, 0, 0, 0));

    expect(later).toBe("2026.711.74036");
    expect(compareVersions(later, earlier)).toBeGreaterThan(0);
    expect(compareVersions(nextDay, later)).toBeGreaterThan(0);
  });

  test("rejects invalid dates instead of returning non-numeric segments", () => {
    expect(() => generateCalendarVersion("not-a-date")).toThrow(RangeError);
  });
});

test("isValidData: Check the valid value?", () => {
  expect(isValidData({
    a: {
      b: {
        c: 413,
      },
    },
  }, [ "a", "b", "c" ], 413)).toBe(true);
});

test("isValidData: Safely rejects null paths and inherited properties", () => {
  expect(isValidData(null, [ "a" ], 1)).toBe(false);
  expect(isValidData({ a: null }, [ "a", "b" ], 1)).toBe(false);
  expect(isValidData({}, [ "toString" ], Object.prototype.toString)).toBe(false);
});

test("isValidEmail: Check the valid email?", () => {
  expect(isValidEmail("mazeyqian@gmail.com")).toBe(true);
  expect(isValidEmail("test-1-2-3@example.com")).toBe(true);
});

// Use Jest to test convert10To26 in a `test`
test("convert10To26: Convert 1 to \"a\"?", () => {
  expect(convert10To26(1)).toBe("a");
  expect(convert10To26(26)).toBe("z");
  expect(convert10To26(27)).toBe("aa");
  expect(convert10To26(52)).toBe("az");
  expect(convert10To26(53)).toBe("ba");
  expect(convert10To26(-1)).toBe("");
  expect(convert10To26(Infinity)).toBe("");
  expect(convert10To26(2.9)).toBe("b");
});

describe("getDateDifference", () => {
  test("formats text intervals in English", () => {
    expect(getDateDifference(1585325367000, 1681786440000, { type: "text" })).toBe("1116 days 10 hours 44 minutes 33 seconds");
    expect(getDateDifference(0, 90061000, { type: "text" })).toBe("1 day 1 hour 1 minute 1 second");
    expect(getDateDifference(0, 90060000, { type: "text" })).toBe("1 day 1 hour 1 minute");
    expect(getDateDifference(0, 86401000, { type: "text" })).toBe("1 day 1 second");
    expect(getDateDifference(0, 0, { type: "text" })).toBe("0 seconds");
  });

  test("preserves numeric and negative interval behavior", () => {
    expect(getDateDifference(0, 86400000)).toBe(1);
    expect(getDateDifference(0, 1500, { type: "seconds" })).toBe(1);
    expect(getDateDifference(1000, 0, { type: "text" })).toBe("");
    expect(getDateDifference("invalid", 0)).toBe("");
    expect(getDateDifference(0, "invalid", { type: "text" })).toBe("");
  });

  test("supports documented local date strings", () => {
    const NativeDate = global.Date;
    global.Date = class extends NativeDate {
      constructor(...args) {
        if (args.length === 1 && typeof args[0] === "string" && args[0].includes(" ")) {
          super(NaN);
        } else {
          super(...args);
        }
      }
    };

    try {
      expect(getDateDifference("2020-03-28 00:09:27", "2023-04-18 10:54:00")).toBe(1116);
    } finally {
      global.Date = NativeDate;
    }
  });

  test("keeps getFriendlyInterval as an alias", () => {
    expect(getFriendlyInterval(0, 90061000, { type: "text" })).toBe(
      getDateDifference(0, 90061000, { type: "text" })
    );
  });

  test("keeps friendlyInterval as an object-argument wrapper", () => {
    expect(friendlyInterval({ start: 0, end: 90061000, type: "text" })).toBe(
      getDateDifference(0, 90061000, { type: "text" })
    );
    expect(friendlyInterval({ start: 0, end: 86400000 })).toBe(1);
    expect(friendlyInterval()).toBe(getDateDifference());
  });
});

describe("formatDurationFromMs", () => {
  test("formats durations using the largest applicable unit", () => {
    expect(formatDurationFromMs(0)).toBe("0 seconds");
    expect(formatDurationFromMs(500)).toBe("0.5 seconds");
    expect(formatDurationFromMs(1000)).toBe("1 second");
    expect(formatDurationFromMs(1500)).toBe("1.5 seconds");
    expect(formatDurationFromMs(60000)).toBe("1 minute");
    expect(formatDurationFromMs(90000)).toBe("1.5 minutes");
    expect(formatDurationFromMs(3600000)).toBe("1 hour");
    expect(formatDurationFromMs(5400000)).toBe("1.5 hours");
    expect(formatDurationFromMs(86400000)).toBe("1 day");
    expect(formatDurationFromMs(129600000)).toBe("1.5 days");
  });

  test("selects units using exact thresholds", () => {
    expect(formatDurationFromMs(59999)).toBe("60 seconds");
    expect(formatDurationFromMs(60000)).toBe("1 minute");
    expect(formatDurationFromMs(60001)).toBe("1 minute");
    expect(formatDurationFromMs(3599999)).toBe("60 minutes");
    expect(formatDurationFromMs(3600000)).toBe("1 hour");
    expect(formatDurationFromMs(3600001)).toBe("1 hour");
    expect(formatDurationFromMs(86399999)).toBe("24 hours");
    expect(formatDurationFromMs(86400000)).toBe("1 day");
    expect(formatDurationFromMs(86400001)).toBe("1 day");
  });

  test("rounds to one decimal place and pluralizes the rounded value", () => {
    expect(formatDurationFromMs(1234)).toBe("1.2 seconds");
    expect(formatDurationFromMs(1250)).toBe("1.3 seconds");
    expect(formatDurationFromMs(1040)).toBe("1 second");
    expect(formatDurationFromMs(1050)).toBe("1.1 seconds");
  });

  test("normalizes negative and non-finite durations", () => {
    expect(formatDurationFromMs(-1000)).toBe("0 seconds");
    expect(formatDurationFromMs(NaN)).toBe("0 seconds");
    expect(formatDurationFromMs(Infinity)).toBe("0 seconds");
    expect(formatDurationFromMs(-Infinity)).toBe("0 seconds");
  });
});

describe("unsanitize", () => {
  it("should unsanitize HTML entities", () => {
    const input = "&lt;div&gt;Hello, &quot;world&quot;!&lt;/div&gt;";
    const expectedOutput = "<div>Hello, \"world\"!</div>";
    expect(unsanitize(input)).toEqual(expectedOutput);
  });

  it("should unsanitize special characters", () => {
    const input = "&#x27;Hello, &lt;world&gt;!&#x27;";
    const expectedOutput = "'Hello, <world>!'";
    expect(unsanitize(input)).toEqual(expectedOutput);
  });

  it("should return the input string if it does not contain any HTML entities or special characters", () => {
    const input = "Hello, world!";
    expect(unsanitize(input)).toEqual(input);
  });

  it("should throw an error if the input is not a string", () => {
    const input = 123;
    expect(() => unsanitize(input)).toThrow("Input must be a string");
  });
});

describe("waitTime", () => {
  test("resolves after the specified time has elapsed", async () => {
    const start = Date.now();
    await waitTime(1000);
    const end = Date.now();
    expect(end - start).toBeGreaterThanOrEqual(1000);
  });
});

describe("isValidPhoneNumber", () => {
  it("should return true for valid phone numbers", () => {
    expect(isValidPhoneNumber("13800138000")).toBe(true);
    expect(isValidPhoneNumber("15012345678")).toBe(true);
    expect(isValidPhoneNumber("19912345678")).toBe(true);
    expect(isValidPhoneNumber("17612345678")).toBe(true);
    expect(isValidPhoneNumber("14712345678")).toBe(true);
    expect(isValidPhoneNumber("11012345678")).toBe(true);
    expect(isValidPhoneNumber("12012345678")).toBe(true);
    expect(isValidPhoneNumber("16912345678")).toBe(true);
    expect(isValidPhoneNumber("10912345678")).toBe(true);
    expect(isValidPhoneNumber("18012345678")).toBe(true);
  });

  it("should return false for invalid phone numbers", () => {
    expect(isValidPhoneNumber("1380013800")).toBe(false);
    expect(isValidPhoneNumber("138001380000")).toBe(false);
    expect(isValidPhoneNumber("1380013800a")).toBe(false);
    expect(isValidPhoneNumber("02345678901")).toBe(false);
    expect(isValidPhoneNumber("00000000000")).toBe(false);
  });

  it("exposes isMobile as the same phone-number validator", () => {
    expect(isMobile).toBe(isValidPhoneNumber);
    [ "13800138000", "15012345678", "1380013800", "1380013800a" ]
      .forEach(mobile => {
        expect(isMobile(mobile)).toBe(isValidPhoneNumber(mobile));
      });
  });
});

describe("genUniqueNumString", () => {
  it("should generate a unique number string with default length", () => {
    const result = genUniqueNumString();
    expect(result.length).toBe(16);
  });

  it("should generate a unique number string with custom length", () => {
    const result = genUniqueNumString(5);
    expect(result.length).toBe(18);
  });
});

describe("canonical utility naming", () => {
  it("shares function objects with deprecated names", () => {
    expect(convertCamelToUnder).toBe(convertCamelToSnake);
    expect(convertUnderToCamel).toBe(convertSnakeToCamel);
    expect(floatToPercent).toBe(formatPercentage);
  });

  it.each([
    [ "helloWorld", "hello_world" ], [ "XMLParser", "x_m_l_parser" ],
    [ "a_B", "a__b" ], [ "_abc", "abc" ], [ "__abc", "_abc" ], [ "", "" ],
  ])("preserves camel conversion for %p", (input, expected) => {
    [ convertCamelToSnake, convertCamelToUnder, camelCase2Underscore ]
      .forEach(convert => expect(convert(input)).toBe(expected));
  });

  it.each([
    [ "a_b_c", "aBC" ], [ "a__b_", "a_B_" ], [ "_a", "A" ],
    [ "a_B_1_é", "a_B_1_é" ], [ "___", "___" ], [ "", "" ],
  ])("preserves snake conversion for %p", (input, expected) => {
    [ convertSnakeToCamel, convertUnderToCamel ]
      .forEach(convert => expect(convert(input)).toBe(expected));
  });

  it.each([
    [ 0.129, undefined, "12%" ], [ -0.129, 0, "-13%" ],
    [ 0.125, 1, "12.5%" ], [ 0.12, 2, "12.00%" ],
    [ 0.125, 1.9, "12.5%" ], [ 0.129, NaN, "12%" ],
    [ 0.29, 0, "28%" ], [ NaN, 2, "NaN%" ], [ Infinity, 2, "Infinity%" ],
  ])("preserves percentage formatting for %p with precision %p", (ratio, precision, expected) => {
    [ formatPercentage, floatToPercent ]
      .forEach(format => expect(format(ratio, precision)).toBe(expected));
  });

  it.each([ -1, 101, Infinity ])("preserves invalid precision %p", precision => {
    [ formatPercentage, floatToPercent ]
      .forEach(format => expect(() => format(0.12, precision)).toThrow(RangeError));
  });
});

describe("floatToPercent", () => {
  it("should convert a float number to a percentage string", () => {
    expect(floatToPercent(0.5)).toBe("50%");
    expect(floatToPercent(0.12345, 2)).toBe("12.35%");
    expect(floatToPercent(0.9999, 3)).toBe("99.990%");
  });

  it("should handle fixSize parameter as optional", () => {
    expect(floatToPercent(0.75)).toBe("75%");
  });
});

describe("floatFixed", () => {
  it("should return a fixed number with default precision", () => {
    const result = floatFixed("3.14159");
    expect(result).toBe("3");
  });

  it("should return a fixed number with custom precision", () => {
    const result = floatFixed("3.14159", 2);
    expect(result).toBe("3.14");
  });

  it("should return a fixed number with zero precision", () => {
    const result = floatFixed("3.14159", 0);
    expect(result).toBe("3");
  });
});

describe("throttle", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: 0 });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("invokes immediately and pairs the latest arguments with their receiver", () => {
    const fn = jest.fn();
    const run = throttle(fn, 100);
    const last = {};
    run("first");
    expect(fn).toHaveBeenCalledWith("first");
    run.call({}, "second");
    run.call(last, "last");
    jest.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith("last");
    expect(fn.mock.contexts[1]).toBe(last);
  });

  it("uses the last receiver for a trailing-only call", () => {
    const fn = jest.fn();
    const run = throttle(fn, 100, { leading: false });
    const last = {};
    run.call({}, "first");
    jest.advanceTimersByTime(50);
    run.call(last, "last");
    expect(fn).not.toHaveBeenCalled();
    jest.advanceTimersByTime(50);
    expect(fn).toHaveBeenCalledWith("last");
    expect(fn.mock.contexts[0]).toBe(last);
  });

  it("defers a trailing-only invocation even with zero wait", () => {
    const fn = jest.fn();
    const run = throttle(fn, 0, { leading: false });
    run("first");
    run("last");
    expect(fn).not.toHaveBeenCalled();
    jest.runOnlyPendingTimers();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("last");
  });

  it("skips trailing calls when only the leading edge is enabled", () => {
    const fn = jest.fn();
    const run = throttle(fn, 100, { trailing: false });
    run();
    run();
    jest.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    run();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("never invokes when both edges are disabled", () => {
    const fn = jest.fn();
    const run = throttle(fn, 100, { leading: false, trailing: false });
    run();
    jest.advanceTimersByTime(1);
    run();
    jest.advanceTimersByTime(100);
    run();
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("debounce", () => {
  // Mock function for testing
  const mockFn = jest.fn();
  
  beforeEach(() => {
    jest.useFakeTimers();
    mockFn.mockClear();
  });

  it("should debounce the function call", () => {
    const debouncedFn = debounce(mockFn, 100);

    // Call the debounced function multiple times within the debounce period
    debouncedFn();
    debouncedFn();
    debouncedFn();

    // Fast-forward time by 100ms
    jest.advanceTimersByTime(100);

    // The debounced function should only be called once
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it("should immediately invoke the function if immediate flag is set", () => {
    const debouncedFn = debounce(mockFn, 100, true);

    // Call the debounced function multiple times within the debounce period
    debouncedFn();
    debouncedFn();
    debouncedFn();

    // The debounced function should be called immediately
    expect(mockFn).toHaveBeenCalledTimes(1);

    // Fast-forward time by 100ms
    jest.advanceTimersByTime(100);

    // The debounced function should not be called again
    expect(mockFn).toHaveBeenCalledTimes(1);
  });
});

describe("doFn", () => {
  // Define a sample function for testing
  function add(a, b) {
    return a + b;
  }

  it("should call the provided function with the given parameters", () => {
    const result = doFn(add, 2, 3);
    expect(result).toBe(5);
  });

  it("should return null if the provided function is null", () => {
    const result = doFn(null, 2, 3);
    expect(result).toBeNull();
  });

  it("should return null if the provided function is not a function", () => {
    const result = doFn("not a function", 2, 3);
    expect(result).toBeNull();
  });
});

describe("isNonEmptyArray", () => {
  it("should return true for a non-empty array", () => {
    const arr = [ 1, 2, 3 ];
    const result = isNonEmptyArray(arr);
    expect(result).toBe(true);
  });

  it("should return false for an empty array", () => {
    const arr = [];
    const result = isNonEmptyArray(arr);
    expect(result).toBe(false);
  });

  it("should return false for a non-array value", () => {
    const value = "not an array";
    const result = isNonEmptyArray(value);
    expect(result).toBe(false);
  });
});

describe("removeHtml", () => {
  it("should remove HTML tags from a string", () => {
    const input = "<p>Hello, <strong>world!</strong></p>";
    const expected = "Hello, world!";
    const result = removeHtml(input);
    expect(result).toEqual(expected);
  });

  it("should remove HTML tags and new lines from a string", () => {
    const input = "<p>Hello,<br>world!</p>";
    const expected = "Hello,world!";
    const result = removeHtml(input, { removeNewLine: true });
    expect(result).toEqual(expected);
  });

  it("should return an empty string if input is empty", () => {
    const input = "";
    const expected = "";
    const result = removeHtml(input);
    expect(result).toEqual(expected);
  });

  it("should return the input string if it does not contain any HTML tags", () => {
    const input = "Hello, world!";
    const expected = "Hello, world!";
    const result = removeHtml(input);
    expect(result).toEqual(expected);
  });
});

describe("convertKebabToCamel", () => {
  it("should convert kebab case to camel case", () => {
    const kebabCase = "hello-world";
    const expected = "helloWorld";
    const result = convertKebabToCamel(kebabCase);
    expect(result).toEqual(expected);
  });

  it("should handle multiple hyphens in kebab case", () => {
    const kebabCase = "my-awesome-component";
    const expected = "myAwesomeComponent";
    const result = convertKebabToCamel(kebabCase);
    expect(result).toEqual(expected);
  });

  it("should handle kebab case with leading hyphen", () => {
    const kebabCase = "-start-with-hyphen";
    const expected = "StartWithHyphen";
    const result = convertKebabToCamel(kebabCase);
    expect(result).toEqual(expected);
  });

  it("should handle kebab case with trailing hyphen", () => {
    const kebabCase = "end-with-hyphen-";
    const expected = "endWithHyphen";
    const result = convertKebabToCamel(kebabCase);
    expect(result).toEqual(expected);
  });

  it("should return an empty string for empty input", () => {
    const kebabCase = "";
    const expected = "";
    const result = convertKebabToCamel(kebabCase);
    expect(result).toEqual(expected);
  });
});

describe("sanitizeInput", () => {
  it("should replace special characters with their corresponding HTML entities", () => {
    const input = "Hello <script>alert(\"XSS\");</script>";
    const expectedOutput = "Hello &lt;script&gt;alert(&quot;XSS&quot;);&lt;&#x2F;script&gt;";
    expect(sanitizeInput(input)).toEqual(expectedOutput);
  });

  it("should not modify the input if it does not contain any special characters", () => {
    const input = "Hello World!";
    expect(sanitizeInput(input)).toEqual(input);
  });

  it("should handle empty input", () => {
    const input = "";
    expect(sanitizeInput(input)).toEqual(input);
  });

  it("should throw an error if the input is not a string", () => {
    const input = 123;
    expect(() => sanitizeInput(input)).toThrow("Input must be a string");
  });
});

describe("escapeHtmlAttribute", () => {
  it("escapes the five attribute-sensitive characters without escaping slashes", () => {
    expect(escapeHtmlAttribute("https://example.com/<path>?a=\"b\"&c='d'")).toBe(
      "https://example.com/&lt;path&gt;?a=&quot;b&quot;&amp;c=&#39;d&#39;"
    );
  });

  it("escapes existing character references by default", () => {
    expect(escapeHtmlAttribute("&amp; &#38; &#x26; &AElig;")).toBe(
      "&amp;amp; &amp;#38; &amp;#x26; &amp;AElig;"
    );
  });

  it("preserves syntactically valid named and numeric character references", () => {
    expect(
      escapeHtmlAttribute("&amp; &#38; &#x26; &#X2F; &AElig;", {
        preserveEntities: true,
      })
    ).toBe("&amp; &#38; &#x26; &#X2F; &AElig;");
  });

  it("escapes bare and malformed ampersands while preserving valid references", () => {
    expect(
      escapeHtmlAttribute("A & B &copy &#; &#x; &1bad;", {
        preserveEntities: true,
      })
    ).toBe("A &amp; B &amp;copy &amp;#; &amp;#x; &amp;1bad;");
  });

  it("still escapes brackets and quotes when preserving references", () => {
    expect(
      escapeHtmlAttribute("</a href=\"x\" title='y'> &amp;", {
        preserveEntities: true,
      })
    ).toBe("&lt;/a href=&quot;x&quot; title=&#39;y&#39;&gt; &amp;");
  });

  it("handles empty and unchanged input", () => {
    expect(escapeHtmlAttribute("")).toBe("");
    expect(escapeHtmlAttribute("Mazey 5.6")).toBe("Mazey 5.6");
  });

  it("rejects non-string runtime input", () => {
    expect(() => escapeHtmlAttribute(123)).toThrow(TypeError);
    expect(() => escapeHtmlAttribute(123)).toThrow("value must be a string.");
  });
});

describe("unsanitizeInput", () => {
  it("should replace HTML entities with their corresponding special characters", () => {
    const input = "Hello &lt;script&gt;alert(&quot;XSS&quot;);&lt;&#x2F;script&gt;";
    const expectedOutput = "Hello <script>alert(\"XSS\");</script>";
    expect(unsanitizeInput(input)).toEqual(expectedOutput);
  });

  it("should not modify the input if it does not contain any HTML entities", () => {
    const input = "Hello World!";
    expect(unsanitizeInput(input)).toEqual(input);
  });

  it("should handle empty input", () => {
    const input = "";
    expect(unsanitizeInput(input)).toEqual(input);
  });

  it("should throw an error if the input is not a string", () => {
    const input = 123;
    expect(() => unsanitizeInput(input)).toThrow("Input must be a string");
  });
});

describe("truncateZHString", () => {
  it("should truncate a Chinese string with a specified length", () => {
    const str = "你好，世界！";
    const len = 5;
    const result = truncateZHString(str, len);
    expect(result).toBe("你好");
  });

  it("should truncate a Chinese string and add ellipsis when hasDot is true", () => {
    const str = "你好，世界！";
    const len = 5;
    const result = truncateZHString(str, len, true);
    expect(result).toBe("你好...");
  });

  it("should return an empty string when the input string is empty", () => {
    const str = "";
    const len = 10;
    const result = truncateZHString(str, len);
    expect(result).toBe("");
  });

  it("should return an empty string when the input string is null", () => {
    const str = null;
    const len = 10;
    const result = truncateZHString(str, len);
    expect(result).toBe("");
  });
});

describe("zAxiosIsValidRes", () => {
  it("should return true if res is valid", () => {
    const res = {
      status: 200,
      data: {
        code: 0,
      },
    };
    const isValid = zAxiosIsValidRes(res);
    expect(isValid).toBe(true);
  });

  it("should return false if res is undefined", () => {
    const res = undefined;
    const isValid = zAxiosIsValidRes(res);
    expect(isValid).toBe(false);
  });

  it("should return false if res status is outside validStatusRange", () => {
    const res = {
      status: 400,
      data: {
        code: 0,
      },
    };
    const isValid = zAxiosIsValidRes(res);
    expect(isValid).toBe(false);
  });

  it("should return false if res data code is not in validCode", () => {
    const res = {
      status: 200,
      data: {
        code: 1,
      },
    };
    const isValid = zAxiosIsValidRes(res);
    expect(isValid).toBe(false);
  });

  it("uses defaults when optional properties are explicitly undefined", () => {
    const res = { status: 200, data: { code: 0 } };
    expect(zAxiosIsValidRes(res, {
      validStatusRange: undefined,
      validCode: undefined,
    })).toBe(true);
  });

  it("uses defaults when the options object is null", () => {
    const res = { status: 200, data: { code: 0 } };
    expect(zAxiosIsValidRes(res, null)).toBe(true);
  });
});

describe("getFileSize", () => {
  it.each([
    [ 0, undefined ],
    [ 1024, undefined ],
    [ 1536, undefined ],
    [ -1, undefined ],
    [ Infinity, undefined ],
    [ 1500000, { base: 1000, fractionDigits: 2 } ],
    [ NaN, { invalidValue: "unknown" } ],
  ])("delegates formatting of %p with options %p", (size, options) => {
    expect(getFileSize(size, options)).toBe(formatByteSize(size, options));
  });
});

describe("formatByteSize", () => {
  it("preserves byte values and uses one decimal place for scaled values", () => {
    expect(formatByteSize(0)).toBe("0 B");
    expect(formatByteSize(512)).toBe("512 B");
    expect(formatByteSize(1024)).toBe("1.0 KB");
    expect(formatByteSize(1536)).toBe("1.5 KB");
    expect(formatByteSize(29_300_000)).toBe("27.9 MB");
    expect(formatByteSize(591_400_000)).toBe("564.0 MB");
  });

  it("supports decimal scaling and configurable precision", () => {
    expect(formatByteSize(1500, { base: 1000 })).toBe("1.5 KB");
    expect(formatByteSize(1500000, {
      base: 1000,
      fractionDigits: 2,
    })).toBe("1.50 MB");
    expect(formatByteSize(1536, { fractionDigits: 0 })).toBe("2 KB");
    expect(formatByteSize(1.25, { fractionDigits: 1 })).toBe("1.3 B");
  });

  it("keeps boundary rounding in the selected unit and caps units at terabytes", () => {
    expect(formatByteSize((1024 ** 2) - 1)).toBe("1024.0 KB");
    expect(formatByteSize(1024 ** 4)).toBe("1.0 TB");
    expect(formatByteSize(1024 ** 5)).toBe("1024.0 TB");
  });

  it("returns the configured fallback for invalid values and options", () => {
    const options = { invalidValue: "unknown" };

    expect(formatByteSize(-1, options)).toBe("unknown");
    expect(formatByteSize(NaN, options)).toBe("unknown");
    expect(formatByteSize(Infinity, options)).toBe("unknown");
    expect(formatByteSize(1024, {
      ...options,
      fractionDigits: -1,
    })).toBe("unknown");
    expect(formatByteSize(1024, {
      ...options,
      fractionDigits: 1.5,
    })).toBe("unknown");
    expect(formatByteSize(1024, {
      ...options,
      base: 512,
    })).toBe("unknown");
  });
});

describe("genHashCode", () => {
  it("should return 0 for an empty string", () => {
    const str = "";
    const expectedHash = 0;

    const actualHash = genHashCode(str);

    expect(actualHash).toBe(expectedHash);
  });
});

describe("parseJsonSafe", () => {
  it("returns parsed JSON values", () => {
    expect(parseJsonSafe("{\"enabled\":true}")).toEqual({ enabled: true });
    expect(parseJsonSafe("null", { fallback: true })).toBeNull();
  });

  it("returns the supplied fallback without cloning it", () => {
    const fallback = { enabled: false };

    expect(parseJsonSafe("invalid", fallback)).toBe(fallback);
    expect(parseJsonSafe("invalid")).toBeNull();
  });
});

describe("sha256Hex", () => {
  const originalCryptoDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "crypto"
  );

  beforeAll(() => {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: webcrypto,
    });
  });

  afterAll(() => {
    if (originalCryptoDescriptor) {
      Object.defineProperty(
        globalThis,
        "crypto",
        originalCryptoDescriptor
      );
    } else {
      delete globalThis.crypto;
    }
  });

  it("hashes strings and binary input to lowercase hexadecimal", async () => {
    const expected =
      "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9";
    const bytes = new Uint8Array([
      104, 101, 108, 108, 111, 32, 119, 111, 114, 108, 100,
    ]);

    await expect(sha256Hex("hello world")).resolves.toBe(expected);
    await expect(sha256Hex(bytes)).resolves.toBe(expected);
  });

  it("propagates digest failures", async () => {
    const digest = jest
      .spyOn(webcrypto.subtle, "digest")
      .mockRejectedValueOnce(new Error("digest failed"));

    await expect(sha256Hex("hello world")).rejects.toThrow("digest failed");
    digest.mockRestore();
  });

  it("rejects when Web Crypto is unavailable", async () => {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: undefined,
    });

    await expect(sha256Hex("hello world")).rejects.toThrow(
      "Web Crypto API is not available."
    );

    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: webcrypto,
    });
  });
});

describe("getCurrentVersion", () => {
  it("should return current version", () => {
    const version = getCurrentVersion();
    expect(version).toBe("v4");
  });
});

describe("repeatUntilConditionMet cancellation and scheduling", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("cancels before the first invocation and ignores repeated cleanup", async () => {
    const callback = jest.fn();
    const cancel = repeatUntilConditionMet(callback);
    expect(jest.getTimerCount()).toBe(1);
    cancel();
    cancel();
    expect(jest.getTimerCount()).toBe(0);
    await jest.advanceTimersByTimeAsync(5000);
    expect(callback).not.toHaveBeenCalled();
  });

  it("does not invoke a timer handler already queued when cancelled", async () => {
    const timeout = jest.spyOn(global, "setTimeout");
    const callback = jest.fn();
    const cancel = repeatUntilConditionMet(callback);
    const handler = timeout.mock.calls[0][0];
    cancel();
    await handler();
    expect(callback).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("cancels between iterations", async () => {
    const callback = jest.fn(() => false);
    const cancel = repeatUntilConditionMet(callback, { interval: 100 });
    await jest.advanceTimersByTimeAsync(100);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(1);
    cancel();
    await jest.advanceTimersByTimeAsync(1000);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("skips the condition and rescheduling after an in-flight callback resolves", async () => {
    let resolve;
    const pending = new Promise(done => { resolve = done; });
    const callback = jest.fn(() => pending);
    const condition = jest.fn(() => false);
    const cancel = repeatUntilConditionMet(callback, { interval: 100 }, condition);
    jest.advanceTimersByTime(100);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
    cancel();
    resolve(false);
    await jest.advanceTimersByTimeAsync(1000);
    expect(condition).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("allows the callback to cancel its own polling", async () => {
    const condition = jest.fn(() => false);
    const callback = jest.fn(() => { cancel(); return false; });
    const cancel = repeatUntilConditionMet(callback, { interval: 100 }, condition);
    await jest.advanceTimersByTimeAsync(1000);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(condition).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("does not resume when the condition cancels and returns false", async () => {
    const callback = jest.fn(() => false);
    const condition = jest.fn(() => { cancel(); return false; });
    const cancel = repeatUntilConditionMet(callback, { interval: 100 }, condition);
    await jest.advanceTimersByTimeAsync(1000);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(condition).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("cancels independent instances independently", async () => {
    const first = jest.fn(() => false);
    const second = jest.fn(() => false);
    const cancelFirst = repeatUntilConditionMet(first, { interval: 100 });
    const cancelSecond = repeatUntilConditionMet(second, { interval: 100 });
    cancelFirst();
    await jest.advanceTimersByTimeAsync(200);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(2);
    cancelSecond();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("retains the default delay and ten-invocation limit", async () => {
    const callback = jest.fn(() => false);
    const cancel = repeatUntilConditionMet(callback);
    await jest.advanceTimersByTimeAsync(999);
    expect(callback).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(9001);
    expect(callback).toHaveBeenCalledTimes(10);
    cancel();
    cancel();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("uses strict true as the default condition", async () => {
    const callback = jest.fn().mockReturnValueOnce(1).mockReturnValueOnce(true);
    const cancel = repeatUntilConditionMet(callback, { interval: 100 });
    await jest.advanceTimersByTimeAsync(1000);
    expect(callback).toHaveBeenCalledTimes(2);
    cancel();
    cancel();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("forwards context and arguments and applies a custom condition", async () => {
    const context = { status: "ready" };
    const callback = jest.fn(function (prefix, suffix) { return prefix + this.status + suffix; });
    const condition = jest.fn(result => result === "[ready]");
    const cancel = repeatUntilConditionMet(callback, {
      interval: 100, context, args: [ "[", "]" ],
    }, condition);
    await jest.advanceTimersByTimeAsync(1000);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith("[", "]");
    expect(callback.mock.contexts[0]).toBe(context);
    expect(condition).toHaveBeenCalledWith("[ready]");
    cancel();
    expect(jest.getTimerCount()).toBe(0);
  });

  it.each([ [ 0.5, 1 ], [ 2.5, 3 ] ])("preserves fractional count %p", async (times, expected) => {
    const timeout = jest.spyOn(global, "setTimeout");
    const callback = jest.fn(() => false);
    repeatUntilConditionMet(callback, { interval: 0.5, times });
    expect(timeout).toHaveBeenCalledWith(expect.any(Function), 0.5);
    await jest.runAllTimersAsync();
    expect(callback).toHaveBeenCalledTimes(expected);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("waits for callback completion before starting the next delay", async () => {
    let resolve;
    const pending = new Promise(done => { resolve = done; });
    const callback = jest.fn().mockReturnValueOnce(pending).mockReturnValue(false);
    repeatUntilConditionMet(callback, { interval: 100, times: 2 });
    await jest.advanceTimersByTimeAsync(1000);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
    resolve(false);
    await jest.advanceTimersByTimeAsync(0);
    expect(jest.getTimerCount()).toBe(1);
    await jest.advanceTimersByTimeAsync(99);
    expect(callback).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(callback).toHaveBeenCalledTimes(2);
    expect(jest.getTimerCount()).toBe(0);
  });

  it.each([ "callback", "condition" ])("does not suppress %s exceptions", async source => {
    const failure = new Error(source);
    const timeout = jest.spyOn(global, "setTimeout");
    const callback = source === "callback" ? () => { throw failure; } : () => false;
    const condition = source === "condition" ? () => { throw failure; } : () => false;
    const cancel = repeatUntilConditionMet(callback, {}, condition);
    const handler = timeout.mock.calls[0][0];
    jest.clearAllTimers();
    await expect(handler()).rejects.toBe(failure);
    expect(timeout).toHaveBeenCalledTimes(1);
    cancel();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("preserves exceptions for unsupported null options", () => {
    expect(() => repeatUntilConditionMet(() => true, null)).toThrow(TypeError);
  });
});

describe("repeatUntilConditionMet error handling", () => {
  let consoleSpy;

  beforeEach(() => {
    jest.useFakeTimers();
    consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    consoleSpy.mockRestore();
  });

  it("should log an error if callback is not a function", () => {
    repeatUntilConditionMet("notAFunction", {}, () => true);
    expect(console.error).toHaveBeenCalledWith("Expected a function.");
    expect(jest.getTimerCount()).toBe(0);
  });

  it("should log an error if interval is not a non-negative number", () => {
    repeatUntilConditionMet(() => true, { interval: "notANumber" }, () => true);
    expect(console.error).toHaveBeenCalledWith("Expected a non-negative number for interval.");
    
    repeatUntilConditionMet(() => true, { interval: -1 }, () => true);
    expect(console.error).toHaveBeenCalledWith("Expected a non-negative number for interval.");
  });

  it("should log an error if times is not a non-negative number", () => {
    repeatUntilConditionMet(() => true, { times: "notANumber" }, () => true);
    expect(console.error).toHaveBeenCalledWith("Expected a non-negative number for times.");
    
    repeatUntilConditionMet(() => true, { times: -1 }, () => true);
    expect(console.error).toHaveBeenCalledWith("Expected a non-negative number for times.");
  });

  it("rejects non-finite options and schedules nothing for zero times", () => {
    const callback = jest.fn();
    repeatUntilConditionMet(callback, { interval: NaN });
    repeatUntilConditionMet(callback, { times: Infinity });
    repeatUntilConditionMet(callback, { times: 0 });

    expect(console.error).toHaveBeenCalledTimes(2);
    expect(jest.getTimerCount()).toBe(0);
  });

  it.each([
    [ "invalid", {} ], [ () => false, { interval: "invalid" } ],
    [ () => false, { interval: -1 } ], [ () => false, { interval: NaN } ],
    [ () => false, { interval: Infinity } ], [ () => false, { times: "invalid" } ],
    [ () => false, { times: -1 } ], [ () => false, { times: NaN } ],
    [ () => false, { times: Infinity } ], [ () => false, { times: 0 } ],
  ])("returns harmless cleanup for invalid or empty polling %#", (callback, options) => {
    const cancel = repeatUntilConditionMet(callback, options);
    expect(cancel).toEqual(expect.any(Function));
    expect(() => { cancel(); cancel(); }).not.toThrow();
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe("isNonEmptyObject", () => {
  it("should return true for an empty object", () => {
    const obj = {};
    const result = isNonEmptyObject(obj);
    expect(result).toBe(false);
  });

  it("should return false for a non-empty object", () => {
    const obj = { key: "value" };
    const result = isNonEmptyObject(obj);
    expect(result).toBe(true);
  });

  it("should return false for a non-object value", () => {
    const value = "not an object";
    const result = isNonEmptyObject(value);
    expect(result).toBe(false);
  });

  it("should return true for a number-string object", () => {
    const value = { 1: "1" };
    const result = isNonEmptyObject(value);
    expect(result).toBe(true);
  });
});

describe("isPureObject", () => {
  it("should return true for a pure object", () => {
    const obj = { key: "value" };
    const result = isPureObject(obj);
    expect(result).toBe(true);
  });

  it("should return false for an array", () => {
    const arr = [ 1, 2, 3 ];
    const result = isPureObject(arr);
    expect(result).toBe(false);
  });

  it("should return false for a function", () => {
    const func = () => {};
    const result = isPureObject(func);
    expect(result).toBe(false);
  });

  it("should return false for a non-object value", () => {
    const value = "not an object";
    const result = isPureObject(value);
    expect(result).toBe(false);
  });
});

describe("isArray", () => {
  it("should return true for an array", () => {
    const arr = [ 1, 2, 3 ];
    const result = isArray(arr);
    expect(result).toBe(true);
  });

  it("should return false for a non-array value", () => {
    const value = "not an array";
    const result = isArray(value);
    expect(result).toBe(false);
  });
});

describe("isString", () => {
  it("should return true for a string", () => {
    const str = "Hello, world!";
    const result = isString(str);
    expect(result).toBe(true);
  });

  it("should return false for a non-string value", () => {
    const value = 123;
    const result = isString(value);
    expect(result).toBe(false);
  });
});

describe("isFunction", () => {
  it("should return true for a function", () => {
    const func = () => {};
    const result = isFunction(func);
    expect(result).toBe(true);
  });

  it("should return false for a non-function value", () => {
    const value = "not a function";
    const result = isFunction(value);
    expect(result).toBe(false);
  });
});

describe("isBoolean", () => {
  it("should return true for a boolean", () => {
    const bool = true;
    const result = isBoolean(bool);
    expect(result).toBe(true);
  });

  it("should return false for a non-boolean value", () => {
    const value = "not a boolean";
    const result = isBoolean(value);
    expect(result).toBe(false);
  });
});

describe("isNullish", () => {
  it.each([
    [ undefined, true ],
    [ null, true ],
    [ false, false ],
    [ 0, false ],
    [ "", false ],
    [ Number.NaN, false ],
    [ {}, false ],
  ])("returns %p for %p", (value, expected) => {
    expect(isNullish(value)).toBe(expected);
    expect(isUdfOrNul(value)).toBe(expected);
  });
});

describe("isBrowser function", () => {
  it("should return false if running in a node environment", () => {
    const result = isBrowser();
    expect(result).toBe(false);
  });
});
