import type {
  ThrottleFunc, DebounceFunc, IsNumberOptions,
  ZResResponse, ZResIsValidResOptions,
  SimpleType,
  MazeyObject, MazeyFnParams, MazeyFnReturn, MazeyFunction,
  RepeatUntilOptions,
} from "./typing";
import { getDateTime } from "./date";

function createCloneCache(): WeakMap<object, unknown> {
  return new WeakMap<object, unknown>();
}

function getRegExpFlags(value: RegExp): string {
  return value.flags;
}

function getCloneKeys(source: object): PropertyKey[] {
  const keys: PropertyKey[] = Object.getOwnPropertyNames(source);
  return keys.concat(Object.getOwnPropertySymbols(source));
}

const objectConstructorSource = Function.prototype.toString.call(Object);

function getRegExpSource(value: object): string | null {
  const sourceGetter = Object.getOwnPropertyDescriptor(RegExp.prototype, "source")?.get;
  if (!sourceGetter) {
    return null;
  }
  try {
    return sourceGetter.call(value);
  } catch (e) {
    return null;
  }
}

function hasBuiltinBrand(value: object, prototype: object, property: string): boolean {
  const getter = Object.getOwnPropertyDescriptor(prototype, property)?.get;
  if (!getter) {
    return false;
  }
  try {
    getter.call(value);
    return true;
  } catch (e) {
    return false;
  }
}

function isPlainObjectValue(value: object): boolean {
  const prototype = Object.getPrototypeOf(value);
  if (prototype === null) {
    return true;
  }
  const constructor = Object.hasOwn(prototype, "constructor")
    ? prototype.constructor
    : null;
  return typeof constructor === "function" &&
    Function.prototype.toString.call(constructor) === objectConstructorSource;
}

function isCustomInstanceValue(value: object): boolean {
  const prototype = Object.getPrototypeOf(value);
  const constructor = prototype?.constructor;
  if (typeof constructor !== "function") {
    return false;
  }
  return Function.prototype.toString.call(constructor).indexOf("[native code]") === -1;
}

/**
 * Copy/Clone Object deeply.
 *
 * Custom class instances are copied as plain objects containing their own
 * properties. Unsupported native instances are preserved by reference.
 *
 * Usage:
 *
 * ```javascript
 * import { deepCopy } from "mazey";
 *
 * const ret1 = deepCopy(["a", "b", "c"]);
 * const ret2 = deepCopy("abc");
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * ["a", "b", "c"]
 * abc
 * ```
 *
 * @param {object} obj The value to clone.
 * @returns {object} Returns the deep cloned value.
 * @category Util
 */
export function deepCopy<T>(obj: T): T {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }
  return cloneValue(obj, createCloneCache());
}

function cloneValue<T>(value: T, seen: WeakMap<object, unknown>): T {
  if (value === null || typeof value !== "object") {
    return value;
  }

  const source = value as object;
  const cached = seen.get(source);
  if (cached !== undefined) {
    return cached as T;
  }

  const dateTime = getDateTime(source);
  if (dateTime !== null) {
    const result = new Date(dateTime);
    seen.set(source, result);
    return result as T;
  }
  const regexpSource = getRegExpSource(source);
  if (regexpSource !== null) {
    const regexpValue = value as unknown as RegExp;
    const result = new RegExp(regexpSource, getRegExpFlags(regexpValue));
    result.lastIndex = regexpValue.lastIndex;
    seen.set(source, result);
    return result as T;
  }
  if (
    typeof ArrayBuffer !== "undefined" &&
    hasBuiltinBrand(source, ArrayBuffer.prototype, "byteLength")
  ) {
    const result = ArrayBuffer.prototype.slice.call(value, 0);
    seen.set(source, result);
    return result as T;
  }
  if (
    typeof SharedArrayBuffer !== "undefined" &&
    hasBuiltinBrand(source, SharedArrayBuffer.prototype, "byteLength")
  ) {
    const result = SharedArrayBuffer.prototype.slice.call(value, 0);
    seen.set(source, result);
    return result as T;
  }
  if (
    typeof ArrayBuffer !== "undefined" &&
    typeof ArrayBuffer.isView === "function" &&
    ArrayBuffer.isView(value)
  ) {
    const buffer = cloneValue(value.buffer, seen);
    const isDataView = typeof DataView !== "undefined" &&
      hasBuiltinBrand(source, DataView.prototype, "byteLength");
    const result = isDataView
      ? new DataView(buffer, value.byteOffset, value.byteLength)
      : new (value.constructor as {
        new(buffer: ArrayBufferLike, byteOffset: number, length: number): ArrayBufferView;
      })(buffer, value.byteOffset, (value as unknown as { length: number }).length);
    seen.set(source, result);
    return result as T;
  }
  if (
    typeof Map !== "undefined" &&
    hasBuiltinBrand(source, Map.prototype, "size")
  ) {
    const result = new Map();
    seen.set(source, result);
    Map.prototype.forEach.call(value, (mapValue, key) => {
      result.set(cloneValue(key, seen), cloneValue(mapValue, seen));
    });
    return result as T;
  }
  if (
    typeof Set !== "undefined" &&
    hasBuiltinBrand(source, Set.prototype, "size")
  ) {
    const result = new Set();
    seen.set(source, result);
    Set.prototype.forEach.call(value, setValue => {
      result.add(cloneValue(setValue, seen));
    });
    return result as T;
  }

  const isArray = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  const isPlainObject = isPlainObjectValue(source);
  const isCustomInstance = !isArray && !isPlainObject && isCustomInstanceValue(source);
  if (!isArray && !isPlainObject && !isCustomInstance) {
    // Unsupported native instances may depend on internal slots.
    seen.set(source, value);
    return value;
  }

  const result = isArray
    ? new Array(value.length)
    : Object.create(isCustomInstance ? Object.prototype : prototype);
  seen.set(source, result);
  getCloneKeys(source).forEach(key => {
    if (isArray && key === "length") return;
    const descriptor = Object.getOwnPropertyDescriptor(source, key);
    if (!descriptor) return;
    if ("value" in descriptor) {
      descriptor.value = cloneValue(descriptor.value, seen);
    }
    Object.defineProperty(result, key, descriptor);
  });
  return result as T;
}

/**
 * Recursively freeze an object and its nested enumerable values.
 *
 * Primitive values and objects that are already frozen are returned unchanged.
 *
 * Usage:
 *
 * ```javascript
 * import { deepFreeze } from "mazey";
 *
 * const config = deepFreeze({
 *   api: {
 *     timeout: 5000,
 *   },
 * });
 *
 * console.log(Object.isFrozen(config));
 * console.log(Object.isFrozen(config.api));
 * ```
 *
 * Output:
 *
 * ```text
 * true
 * true
 * ```
 *
 * @param value The value to freeze.
 * @returns The original value with its nested enumerable values frozen.
 * @category Util
 */
export function deepFreeze<T>(value: T): T {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }

  // Freeze first so circular references terminate at Object.isFrozen().
  Object.freeze(value);
  Object.values(value).forEach(deepFreeze);
  return value;
}

/**
 * Shallowly assign defined properties from one or more sources.
 *
 * The target is mutated. Only own enumerable string-keyed properties are
 * considered, and `undefined` values are skipped. Other falsy values such as
 * `null`, an empty string, `0`, and `false` are assigned.
 *
 * Usage:
 *
 * ```javascript
 * import { assignDefined } from "mazey";
 *
 * const options = assignDefined(
 *   { retries: 3, verbose: true },
 *   { retries: undefined, verbose: false },
 * );
 *
 * console.log(options);
 * ```
 *
 * Output:
 *
 * ```text
 * { retries: 3, verbose: false }
 * ```
 *
 * @param target The object to mutate.
 * @param sources Sources applied from left to right.
 * @returns The mutated target.
 * @category Util
 */
export function assignDefined<T extends object>(
  target: T,
  ...sources: ReadonlyArray<Partial<T> | undefined>
): T {
  sources.forEach(source => {
    if (source === undefined) return;

    Object.keys(source).forEach(key => {
      const value = (source as Record<string, unknown>)[key];
      if (value !== undefined) {
        const writableTarget = target as unknown as Record<string, unknown>;
        if (
          key === "__proto__" &&
          !Object.hasOwn(target, key)
        ) {
          Object.defineProperty(target, key, {
            configurable: true,
            enumerable: true,
            value,
            writable: true,
          });
        } else {
          writableTarget[key] = value;
        }
      }
    });
  });
  return target;
}

/**
 * Alias of `deepCopy`.
 *
 * @hidden
 */
export function deepCopyObject<T>(obj: T): T {
  return deepCopy(obj);
}

/**
 * Convert CamelCase to KebabCase.
 *
 * Usage:
 *
 * ```javascript
 * import { convertCamelToKebab } from "mazey";
 *
 * const ret1 = convertCamelToKebab("ABC");
 * const ret2 = convertCamelToKebab("aBC");
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * a-b-c
 * a-b-c
 * ```
 *
 * @param {string} camelCase "aBC" or "ABC"
 * @returns {string} "a-b-c"
 * @category Util
 */
export function convertCamelToKebab(camelCase: string): string {
  const kebabCase = camelCase.replace(/([A-Z])/g, "-$1").toLowerCase();
  return kebabCase[0] === "-" ? kebabCase.substring(1) : kebabCase;
}

/**
 * Convert KebabCase to CamelCase.
 *
 * Usage:
 *
 * ```javascript
 * import { convertKebabToCamel } from "mazey";
 *
 * const ret1 = convertKebabToCamel("a-b-c");
 * const ret2 = convertKebabToCamel("a-bb-cc");
 * console.log(ret1, ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * aBC aBbCc
 * ```
 *
 * @param {string} kebabCase "a-bb-cc"
 * @returns {string} "aBbCc"
 * @category Util
 */
export function convertKebabToCamel(kebabCase: string): string {
  const camelCase = kebabCase.replace(/-([a-z])/g, (_all, letter) => letter.toUpperCase());
  return camelCase.endsWith("-") ? camelCase.slice(0, -1) : camelCase;
}

/**
 * Alias of `convertCamelToKebab`.
 *
 * @hidden
 */
export function camelCaseToKebabCase(camelCase: string): string {
  return convertCamelToKebab(camelCase);
}

/**
 * Convert camel-case text to underscore-separated lowercase text.
 *
 * Insert an underscore before every uppercase ASCII letter, lowercase the
 * result, and remove one leading underscore. Acronyms are split per letter:
 * `XMLParser` becomes `x_m_l_parser`. Existing underscores are otherwise kept.
 *
 * Usage:
 *
 * ```javascript
 * import { convertCamelToSnake } from "mazey";
 *
 * const ret1 = convertCamelToSnake("ABC");
 * const ret2 = convertCamelToSnake("aBC");
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * a_b_c
 * a_b_c
 * ```
 *
 * @param {string} camelCase "aBC" or "ABC"
 * @returns {string} "a_b_c"
 * @category Util
 */
export function convertCamelToSnake(camelCase: string): string {
  const kebabCase = camelCase.replace(/([A-Z])/g, "_$1").toLowerCase();
  return kebabCase[0] === "_" ? kebabCase.substring(1) : kebabCase;
}

/**
 * Alias of `convertCamelToSnake`.
 * @deprecated Use `convertCamelToSnake` instead.
 * @category Util
 */
export const convertCamelToUnder = convertCamelToSnake;

/**
 * Convert underscore-separated text to camel case.
 *
 * Replace each underscore followed by a lowercase ASCII letter with that
 * uppercase letter. Preserve unmatched underscores and other characters.
 *
 * Usage:
 *
 * ```javascript
 * import { convertSnakeToCamel } from "mazey";
 *
 * const ret1 = convertSnakeToCamel("a_b_c");
 * const ret2 = convertSnakeToCamel("a_bb_cc");
 * console.log(ret1, ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * aBC aBbCc
 * ```
 *
 * @param {string} underCase "a_bb_cc"
 * @returns {string} "aBbCc"
 * @category Util
 */
export function convertSnakeToCamel(underCase: string): string {
  const camelCase = underCase.replace(/_([a-z])/g, (_all, letter) => letter.toUpperCase());
  return camelCase;
}

/**
 * Alias of `convertSnakeToCamel`.
 * @deprecated Use `convertSnakeToCamel` instead.
 * @category Util
 */
export const convertUnderToCamel = convertSnakeToCamel;

/**
 * Alias of `convertCamelToSnake`.
 *
 * @hidden
 */
export function camelCase2Underscore(camelCase: string): string {
  return convertCamelToSnake(camelCase);
}

/**
 * Convert text to a deterministic uppercase ASCII JavaScript identifier.
 *
 * Characters outside `A-Z`, `a-z`, `0-9`, `_`, and `$` become `_`. A result
 * beginning with a digit is prefixed with `_`; an empty input therefore returns `_`.
 *
 * Usage:
 *
 * ```javascript
 * import { toJavaScriptGlobalName } from "mazey";
 *
 * const globalName = toJavaScriptGlobalName("@scope/my-library");
 * console.log(globalName);
 * ```
 *
 * Output:
 *
 * ```text
 * _SCOPE_MY_LIBRARY
 * ```
 *
 * @param value Text such as a package name or bundle filename.
 * @returns An uppercase identifier suitable for an IIFE global name.
 * @throws TypeError when `value` is not a string.
 * @category Util
 */
export function toJavaScriptGlobalName(value: string): string {
  if (typeof value !== "string") {
    throw new TypeError("value must be a string");
  }

  const identifier = value.replace(/[^A-Za-z0-9_$]/g, "_").toUpperCase();
  return /^[A-Za-z_$]/.test(identifier) ? identifier : `_${identifier}`;
}

/**
 * Remove leading and trailing whitespace from a string.
 *
 * This established helper delegates to `String.prototype.trim()`.
 *
 * Usage:
 *
 * ```javascript
 * import { mTrim } from "mazey";
 *
 * const ret1 = mTrim(" 1 2 3 ");
 * const ret2 = mTrim("abc ");
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * 1 2 3
 * abc
 * ```
 *
 * @param {string} str The string to trim.
 * @returns {string} Trimmed string.
 * @category Util
 * @hidden
 */
export function mTrim(str: string): string {
  return str.trim();
}

/**
 * Deprecated alias of `mTrim`.
 *
 * @deprecated Use `mTrim` instead.
 * @category Util
 */
export const trim = mTrim;

/**
 * Join truthy values with a separator.
 *
 * Falsy values are skipped. The separator is placed before each kept value,
 * and the first separator is then removed.
 *
 * Usage:
 *
 * ```javascript
 * import { join } from "mazey";
 *
 * const ret = join(" - ", 123, 456);
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * 123 - 456
 * ```
 *
 * @param joinStr Separator inserted before each kept value.
 * @param rest Values to join. Falsy values are skipped.
 * @returns The joined string, or an empty string when nothing is kept.
 * @deprecated Retained for compatibility with Mazey 1.4.39.
 * @category Util
 */
export function join(joinStr: string, ...rest: unknown[]): string {
  let ret = "";
  const len = joinStr.length;
  for (const value of rest) {
    if (value) {
      ret += `${joinStr}${value}`;
    }
  }
  if (ret) {
    ret = ret.substring(len);
  }
  return ret;
}

/**
 * Return a replacement when a value is missing.
 *
 * A falsy value, including `null`, `undefined`, `0`, and `false`, returns
 * `replaceStr` when that argument is truthy, otherwise `——`. Any other value
 * is returned unchanged. A thrown coercion returns `——`.
 *
 * Usage:
 *
 * ```javascript
 * import { compatibleExist } from "mazey";
 *
 * const ret1 = compatibleExist("");
 * const ret2 = compatibleExist("", "N.A.");
 * const ret3 = compatibleExist("Mazey", "N.A.");
 * console.log(ret1, ret2, ret3);
 * ```
 *
 * Output:
 *
 * ```text
 * —— N.A. Mazey
 * ```
 *
 * @param instance Value returned when it is truthy.
 * @param replaceStr Replacement used when `instance` is falsy.
 * @returns The original value, the replacement, or `——`.
 * @deprecated Retained for compatibility with Mazey 1.4.39.
 * @category Util
 */
export function compatibleExist<T>(instance: T, replaceStr?: string): T | string {
  try {
    return instance || replaceStr || "——";
  } catch {
    return "——";
  }
}

/**
 * Check whether it is a valid JSON string.
 *
 * Usage:
 *
 * ```javascript
 * import { isJSONString } from "mazey";
 *
 * const ret1 = isJSONString(`['a', 'b', 'c']`);
 * const ret2 = isJSONString(`["a", "b", "c"]`);
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * false
 * true
 * ```
 *
 * @param {string} str The string to check.
 * @returns {boolean} Return the result of checking.
 * @category Util
 */
export function isJSONString(str: string): boolean {
  if (typeof str !== "string") {
    return false;
  }
  try {
    JSON.parse(str);
    return true;
  } catch (e) {
    /* pass */
  }
  return false;
}

/**
 * Alias of `isJSONString`.
 *
 * @hidden
 */
export function isJsonString(str: string): boolean {
  return isJSONString(str);
}

/**
 * Parse a JSON string and return a caller-defined fallback when parsing fails.
 *
 * Usage:
 *
 * ```javascript
 * import { parseJsonSafe } from "mazey";
 *
 * const data = parseJsonSafe('{"enabled":true}');
 * const fallback = parseJsonSafe("invalid", {});
 * ```
 *
 * @param value JSON string to parse.
 * @param fallback Value returned when parsing fails. Defaults to `null`.
 * @returns The parsed JSON value or the supplied fallback.
 * @category Util
 */
export function parseJsonSafe<T, F = null>(
  value: string,
  fallback: F = null as F
): T | F {
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    return fallback;
  }
}

/**
 * Generate a random string of number, `genRndNumString(7)` => "7658495".
 *
 * Usage:
 *
 * ```javascript
 * import { genRndNumString } from "mazey";
 *
 * const ret1 = genRndNumString(4);
 * const ret2 = genRndNumString(7);
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * 9730
 * 2262490
 * ```
 *
 * @param {number} n Length
 * @returns {string} Return the random string.
 * @category Util
 */
export function genRndNumString(n = 5): string {
  if (!Number.isFinite(n) || n <= 0) {
    return "";
  }
  n = Math.floor(n);
  let ret = "";
  while (n--) {
    ret += Math.floor(Math.random() * 10);
  }
  return ret;
}

/**
 * Alias of `genRndNumString`.
 *
 * @hidden
 */
export function generateRndNum(n = 5): string {
  return genRndNumString(n);
}

/**
 * Generate a numeric identifier by combining the current timestamp with a
 * random numeric suffix.
 *
 * Usage:
 *
 * ```javascript
 * import { genUniqueNumString } from "mazey";
 *
 * const ret1 = genUniqueNumString();
 * const ret2 = genUniqueNumString(3);
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * 1538324722364123
 * 1538324722364123
 * ```
 *
 * @param {number} n Length of the random numeric suffix.
 * @returns {string} A timestamp-based numeric identifier.
 * @category Util
 */
export function genUniqueNumString(n = 3): string {
  const [ now, rnd ] = [ Date.now(), generateRndNum(n || 3) ];
  return now + rnd;
}

/**
 * Alias of `genUniqueNumString`.
 *
 * @hidden
 */
export function generateUniqueNum(n = 3): string {
  return genUniqueNumString(n);
}

/**
 * Format a numeric ratio as a percentage string.
 *
 * Multiply by 100. Falsy precision uses `Math.floor`, including for negative
 * ratios; truthy precision uses native `toFixed` and preserves trailing zeros.
 * Floating-point arithmetic and native precision conversion remain unchanged.
 *
 * Usage:
 *
 * ```javascript
 * import { formatPercentage } from "mazey";
 *
 * const ret1 = formatPercentage(0.2);
 * const ret2 = formatPercentage(0.2, 2);
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * 20%
 * 20.00%
 * ```
 *
 * @param {number} num Floating-point ratio to convert.
 * @param {number} fixSize Number of decimal places, defaulting to 0.
 * @returns {string} The percentage string.
 * @throws {RangeError} If native `toFixed` rejects a truthy precision value.
 * @category Util
 */
export function formatPercentage(num: number, fixSize = 0): string {
  let ret = "";
  if (fixSize) {
    ret = (num * 100).toFixed(fixSize);
  } else {
    ret = String(Math.floor(num * 100));
  }
  return `${ret}%`;
}

/**
 * Alias of `formatPercentage`.
 * @deprecated Use `formatPercentage` instead.
 * @category Util
 */
export const floatToPercent = formatPercentage;

/**
 * Format a number with a fixed number of decimal places.
 *
 * Usage:
 *
 * ```javascript
 * import { floatFixed } from "mazey";
 *
 * const ret1 = floatFixed(0.2);
 * const ret2 = floatFixed(0.2, 2);
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * 0
 * 0.20
 * ```
 *
 * @param num Number or numeric string to format.
 * @param size Number of decimal places.
 * @returns The fixed-point string.
 * @category Util
 */
export function floatFixed(num: number | string, size = 0): string {
  return parseFloat(String(num)).toFixed(size);
}

/**
 * Limit how frequently a function can be invoked over time.
 *
 * Usage:
 *
 * ```javascript
 * import { throttle } from "mazey";
 *
 * const foo = throttle(() => {
 *   console.log("The function will be invoked at most once per every wait 1000 milliseconds.");
 * }, 1000, { leading: true });
 * ```
 *
 * Reference: [Lodash](https://lodash.com/docs/4.17.15#throttle)
 *
 * @param func Function to throttle.
 * @param wait Minimum interval between invocations, in milliseconds.
 * @param options.leading Whether to invoke on the leading edge.
 * @param options.trailing Whether to invoke on the trailing edge.
 * @returns The throttled function.
 * @category Util
 */
export function throttle<T extends (...args: MazeyFnParams) => MazeyFnReturn>(func: T, wait: number, options: { leading?: boolean; trailing?: boolean } = {}): ThrottleFunc<T> {
  const { leading = true, trailing = true } = options;
  if (!leading && !trailing) return () => null;
  let context: unknown | null = null;
  let args: Parameters<T> | null = null;
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let result: ReturnType<T> | null = null;
  let previous: number | null = null;
  const later = () => {
    previous = leading ? Date.now() : null;
    timeout = null;
    result = func.apply(context as T, args!);
    if (!timeout) {
      context = args = null;
    }
  };
  return function(this: unknown, ...argRest: Parameters<T>) {
    const now = Date.now();
    if (previous === null && !leading) {
      previous = now;
    }
    const remaining = previous === null ? 0 : wait - (now - previous);
    if ((remaining <= 0 || remaining > wait) && (leading || wait > 0)) {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }
      previous = now;
      result = func.apply(this as T, argRest);
      if (!timeout) {
        context = args = null;
      }
    } else if (trailing) {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      context = this;
      args = argRest;
      if (!timeout) timeout = setTimeout(later, remaining);
    }
    return result;
  };
}

/**
 * Delay function execution until the specified time has passed since the last
 * invocation.
 *
 * Usage:
 *
 * ```javascript
 * import { debounce } from "mazey";
 *
 * const foo = debounce(() => {
 *   console.log("The debounced function will only be invoked in 1000 milliseconds, the other invoking will disappear during the wait time.");
 * }, 1000, true);
 * ```
 *
 * @param func Function to debounce.
 * @param wait Delay after the last invocation, in milliseconds.
 * @param immediate Whether to invoke on the leading edge instead.
 * @returns The debounced function.
 * @category Util
 */
export function debounce<T extends (...args: MazeyFnParams) => MazeyFnReturn>(func: T, wait: number, immediate?: boolean): DebounceFunc<T> {
  let context: unknown | null = null;
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let timestamp: number | null = null;
  let args: Parameters<T> | null = null;
  let result: ReturnType<T> | null = null;
  const later = function() {
    const last = Date.now() - (timestamp as number);
    if (last < wait && last >= 0) {
      timeout = setTimeout(later, wait - last);
    } else {
      timeout = null;
      if (!immediate) {
        result = func.apply(context as T, args!);
        if (!timeout) {
          context = args = null;
        }
      }
    }
  };
  return function(this: unknown, ...argRest: Parameters<T>) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    context = this;
    args = argRest;
    timestamp = Date.now();
    const callNow = immediate && !timeout;
    if (!timeout) {
      timeout = setTimeout(later, wait);
    }
    if (callNow) {
      result = func.apply(context as T, args!);
      context = args = null;
    }
    return result as ReturnType<T>;
  };
}

/**
 * Check whether a value is a number allowed by the supplied options.
 *
 * Usage:
 *
 * ```javascript
 * import { isNumber } from "mazey";
 *
 * const ret1 = isNumber(123);
 * const ret2 = isNumber("123");
 * // Default: NaN, Infinity is not Number
 * const ret3 = isNumber(Infinity);
 * const ret4 = isNumber(Infinity, { isInfinityAsNumber: true });
 * const ret5 = isNumber(NaN);
 * const ret6 = isNumber(NaN, { isNaNAsNumber: true, isInfinityAsNumber: true });
 * const ret7 = isNumber(12, { integer: true, min: 1, max: 31 });
 * const ret8 = isNumber(12.5, { integer: true, min: 1, max: 31 });
 * console.log(ret1, ret2, ret3, ret4, ret5, ret6, ret7, ret8);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false true false true true false
 * ```
 *
 * @param {*} num Value to check.
 * @param options Controls non-finite values and optional integer or inclusive range constraints.
 * @returns {boolean} Whether the value is an allowed number.
 * @remarks Invalid bounds, reversed bounds, and `NaN` combined with an integer or range constraint return `false`. Omitting the new constraints preserves the existing non-finite-number behavior.
 * @category Util
 */
export function isNumber(num: unknown, options: IsNumberOptions = {}): boolean {
  const {
    isNaNAsNumber = false,
    isInfinityAsNumber = false,
    isUnFiniteAsNumber = false,
    integer = false,
    min,
    max,
  } = options;
  if (typeof num !== "number") {
    return false;
  }
  if (!(isInfinityAsNumber === true || isUnFiniteAsNumber === true) && !isFinite(num)) {
    return false;
  }
  // Be compatible with previous versions.
  // if (!isUnFiniteAsNumber && !isFinite(num)) {
  //   return false;
  // }
  if (!isNaNAsNumber && isNaN(num)) {
    return false;
  }
  if (min !== undefined && (typeof min !== "number" || Number.isNaN(min))) {
    return false;
  }
  if (max !== undefined && (typeof max !== "number" || Number.isNaN(max))) {
    return false;
  }
  if (min !== undefined && max !== undefined && min > max) {
    return false;
  }
  if (integer === true && !Number.isInteger(num)) {
    return false;
  }
  if ((min !== undefined || max !== undefined) && Number.isNaN(num)) {
    return false;
  }
  if ((min !== undefined && num < min) || (max !== undefined && num > max)) {
    return false;
  }
  return true;
}

/**
 * Invoke a value only when it is a function.
 *
 * Usage:
 *
 * ```javascript
 * import { invokeFn } from "mazey";
 *
 * const ret = invokeFn(() => {
 *  console.log("invokeFn");
 * });
 * ```
 *
 * @param {function} fn Potential function to invoke.
 * @param params Arguments passed to the function.
 * @returns The function result, or `null` when `fn` is not callable.
 * @category Util
 */
export function invokeFn(fn: MazeyFunction | null | undefined, ...params: Parameters<MazeyFunction>): ReturnType<MazeyFunction> | null {
  let ret: ReturnType<MazeyFunction> | null = null;
  if (fn && typeof fn === "function") {
    ret = fn(...params);
  }
  return ret;
}

/**
 * Alias of `invokeFn`.
 *
 * @hidden
 */
export function doFn(fn: MazeyFunction | null | undefined, ...params: Parameters<MazeyFunction>): ReturnType<MazeyFunction> | null {
  return invokeFn(fn, ...params);
}

/**
 * Verify the validity of a non-empty array.
 *
 * Usage:
 *
 * ```javascript
 * import { isNonEmptyArray } from "mazey";
 *
 * const ret = isNonEmptyArray([1, 2, 3]);
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * true
 * ```
 *
 * @category Util
 */
export function isNonEmptyArray<T>(arr: Array<T>): boolean {
  let ret = false;
  if (Array.isArray(arr) && arr.length) {
    ret = true;
  }
  return ret;
}

/**
 * Verify the validity of a pure object.
 *
 * Usage:
 *
 * ```javascript
 * import { isPureObject } from "mazey";
 *
 * const ret1 = isPureObject({ a: 1 });
 * const ret2 = isPureObject("abc");
 * const ret3 = isPureObject(null);
 * const ret4 = isPureObject([]);
 *
 * console.log(ret1, ret2, ret3, ret4);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false false
 * ```
 *
 * @param {MazeyObject} obj The object to verify.
 * @returns {boolean} Return TRUE if the object is a pure object.
 * @category Util
 */
export function isPureObject(obj: MazeyObject): boolean {
  const c1 = Boolean(obj);
  const c2 = typeof obj === "object";
  const c3 = Object.prototype.toString.call(obj) === "[object Object]";
  return c1 && c2 && c3;
}

/**
 * Verify the validity of a function.
 *
 * Usage:
 *
 * ```javascript
 * import { isFunction } from "mazey";
 *
 * const ret1 = isFunction(() => {});
 * const ret2 = isFunction("abc");
 * const ret3 = isFunction(null);
 * console.log(ret1, ret2, ret3);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false
 * ```
 *
 * @param {MazeyObject} fn The function to verify.
 * @returns {boolean} Return TRUE if the object is a function.
 * @category Util
 */
export function isFunction(fn: MazeyObject): boolean {
  return typeof fn === "function";
}

/**
 * Verify the validity of a string.
 *
 * Usage:
 *
 * ```javascript
 * import { isString } from "mazey";
 *
 * const ret1 = isString("abc");
 * const ret2 = isString({ a: 1 });
 * const ret3 = isString(null);
 * console.log(ret1, ret2, ret3);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false
 * ```
 *
 * @param {MazeyObject} str The string to verify.
 * @returns {boolean} Return TRUE if the object is a string.
 * @category Util
 */
export function isString(str: MazeyObject): boolean {
  return typeof str === "string";
}

/**
 * Verify the validity of a boolean.
 *
 * Usage:
 *
 * ```javascript
 * import { isBool } from "mazey";
 *
 * const ret1 = isBool(true);
 * const ret2 = isBool({ a: 1 });
 * const ret3 = isBool("abc");
 * const ret4 = isBool(null);
 * console.log(ret1, ret2, ret3, ret4);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false false
 * ```
 *
 * @param {MazeyObject} bool The boolean to verify.
 * @returns {boolean} Return TRUE if the object is a boolean.
 * @category Util
 */
export function isBool(bool: MazeyObject): boolean {
  return typeof bool === "boolean";
}

/**
 * Alias of `isBool`.
 */
export function isBoolean(bool: MazeyObject): boolean {
  return isBool(bool);
}

/**
 * Return whether a value is exactly `undefined` or `null`.
 *
 * Usage:
 *
 * ```javascript
 * import { isNullish } from "mazey";
 *
 * const ret1 = isNullish(undefined);
 * const ret2 = isNullish(null);
 * const ret3 = isNullish("abc");
 * console.log(ret1, ret2, ret3);
 * ```
 *
 * Output:
 *
 * ```text
 * true true false
 * ```
 *
 * Other falsy values, including `false`, `0`, `NaN`, and an empty string,
 * return `false`.
 *
 * @param {MazeyObject} val The value to verify.
 * @returns {boolean} Whether the value is `undefined` or `null`.
 * @category Util
 */
export function isNullish(val: MazeyObject): boolean {
  return val === undefined || val === null;
}

/**
 * Deprecated alias of {@link isNullish}.
 *
 * @deprecated Use `isNullish` instead.
 * @param val The value to verify.
 * @returns Whether the value is `undefined` or `null`.
 * @category Util
 */
export function isUdfOrNul(val: MazeyObject): boolean {
  return isNullish(val);
}

/**
 * Verify the validity of an array.
 *
 * Usage:
 *
 * ```javascript
 * import { isArray } from "mazey";
 *
 * const ret1 = isArray([1, 2, 3]);
 * const ret2 = isArray({ a: 1 });
 * const ret3 = isArray("abc");
 * const ret4 = isArray(null);
 * console.log(ret1, ret2, ret3, ret4);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false false
 * ```
 *
 * @param {MazeyObject} obj The object to verify.
 * @returns {boolean} Return TRUE if the object is an array.
 * @category Util
 */
export function isArray(obj: MazeyObject): boolean {
  return Object.prototype.toString.call(obj) === "[object Array]";
}

/**
 * Verify the validity of a non-empty object.
 *
 * Usage:
 *
 * ```javascript
 * import { isNonEmptyObject } from "mazey";
 *
 * const ret1 = isNonEmptyObject({ a: 1 });
 * const ret2 = isNonEmptyObject({});
 * const ret3 = isNonEmptyObject("abc");
 * const ret4 = isNonEmptyObject(null);
 * console.log(ret1, ret2, ret3, ret4);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false false
 * ```
 *
 * @param obj
 * @returns
 */
export function isNonEmptyObject(obj: MazeyObject): boolean {
  if (!isPureObject(obj)) {
    return false;
  }
  if (Object.keys(obj).length === 0) {
    return false;
  }
  return true;
}

/**
 * Convert newline characters `\n` into HTML line breaks `<br />`.
 *
 * Usage:
 *
 * ```javascript
 * import { convertToHtmlBreaks } from "mazey";
 *
 * const ret1 = convertToHtmlBreaks("a\nb\nc");
 * const ret2 = convertToHtmlBreaks("a\n\nbc");
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * a<br />b<br />c
 * a<br /><br />bc
 * ```
 *
 * @param {string} str The string to make a new line.
 * @returns {string} A newline with `br`.
 * @category Util
 */
export function convertToHtmlBreaks(str: string): string {
  if (!str) {
    return "";
  }
  const reg = new RegExp("\\n", "g");
  return str.replace(reg, "<br />");
}

/**
 * Alias of `convertToHtmlBreaks`.
 *
 * @hidden
 */
export function newLine(str: string): string {
  return convertToHtmlBreaks(str);
}

/**
 * Remove HTML tags from a string, and optionally newline characters.
 *
 * Usage:
 *
 * ```javascript
 * import { removeHTML } from "mazey";
 *
 * const ret = removeHTML("<div>hello world</div>");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * hello world
 * ```
 *
 * @param {string} str A string that may contain HTML tags.
 * @returns {string} The string with HTML tags removed.
 * @category Util
 */
export function removeHTML(str: string, options: { removeNewLine?: boolean } = {}): string {
  const { removeNewLine = false } = options;
  let ret = "";
  if (str) {
    ret = str.replace(/<\/?.+?>/g, "");
    if (removeNewLine) {
      ret = ret.replace(/[\r\n]/g, "");
    }
  }
  return ret;
}

/**
 * Alias of `removeHTML`.
 *
 * @hidden
 */
export function removeHtml(str: string, options: { removeNewLine?: boolean } = {}): string {
  return removeHTML(str, options);
}

/**
 * Alias of `removeHTML`.
 *
 * @hidden
 */
export function clearHTML(str: string, options: { removeNewLine?: boolean } = {}): string {
  return removeHTML(str, options);
}

/**
 * Alias of `removeHTML`.
 *
 * @hidden
 */
export function clearHtml(str: string, options: { removeNewLine?: boolean } = {}): string {
  return removeHTML(str, options);
}

/**
 * Escape a string for use inside a quoted HTML attribute.
 *
 * By default, the function escapes ampersands, angle brackets, double quotes,
 * and single quotes. Set `preserveEntities` to retain syntactically valid
 * named, decimal, and hexadecimal character references that already appear in
 * source markup. Bare or malformed ampersands are still escaped. Forward
 * slashes are never escaped.
 *
 * Usage:
 *
 * ```ts
 * import { escapeHtmlAttribute } from "mazey";
 *
 * const rawValue = escapeHtmlAttribute(
 *   'https://example.com/?q="Mazey"&page=1'
 * );
 * const markupValue = escapeHtmlAttribute(
 *   "Mazey &amp; TypeScript",
 *   { preserveEntities: true }
 * );
 *
 * console.log(rawValue);
 * console.log(markupValue);
 * ```
 *
 * Output:
 *
 * ```text
 * https://example.com/?q=&quot;Mazey&quot;&amp;page=1
 * Mazey &amp; TypeScript
 * ```
 *
 * @param value Text to escape for a quoted HTML attribute.
 * @param options Escaping options. Existing character references are escaped unless `preserveEntities` is `true`.
 * @returns The escaped attribute value.
 * @throws {TypeError} If `value` is not a string.
 * @remarks This function performs context-specific escaping only. It does not validate URLs, sanitize arbitrary HTML, or make an unsafe attribute name or surrounding markup safe.
 * @category Util
 */
export function escapeHtmlAttribute(
  value: string,
  options: { preserveEntities?: boolean } = {}
): string {
  if (typeof value !== "string") {
    throw new TypeError("value must be a string.");
  }

  const ampersandPattern = options.preserveEntities
    ? /&(?!(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);)/gi
    : /&/g;
  const replacements: Record<string, string> = {
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  };

  return value
    .replace(ampersandPattern, "&amp;")
    .replace(/[<>"']/g, character => replacements[character]);
}

/**
 * Escape ampersands, angle brackets, quotes, and forward slashes as HTML entities.
 *
 * This performs character escaping only. It does not sanitize arbitrary HTML,
 * validate URLs, or make every HTML, JavaScript, or CSS context safe.
 *
 * Usage:
 *
 * ```javascript
 * import { escapeHTML } from "mazey";
 *
 * const ret = escapeHTML("<div>hello world</div>");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * &lt;div&gt;hello world&lt;&#x2F;div&gt;
 * ```
 *
 * @param input The string to escape.
 * @returns The escaped string.
 * @category Util
 */
export function escapeHTML(input: string): string {
  const regex = /[&<>"'/]/g;
  const replacements: { [key: string]: string } = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#x27;",
    "/": "&#x2F;",
  };
  if (typeof input !== "string") {
    throw new Error("Input must be a string");
  }
  return input.replace(regex, (match: keyof typeof replacements) => replacements[match]);
}

/**
 * Deprecated alias of {@link escapeHTML}.
 *
 * @deprecated Use `escapeHTML` instead.
 * @category Util
 */
export const sanitizeInput = escapeHTML;

/**
 * Decode the fixed HTML entity set emitted by {@link escapeHTML}.
 *
 * Decoding uses one pass and preserves unrecognized entities. This is not a
 * general HTML entity decoder, and the result may contain active HTML markup.
 *
 * Usage:
 *
 * ```javascript
 * import { unescapeHTML } from "mazey";
 *
 * const ret = unescapeHTML("&lt;div&gt;hello world&lt;&#x2F;div&gt;");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * <div>hello world</div>
 * ```
 *
 * @param input The string containing escaped characters.
 * @returns The decoded string.
 * @category Util
 */
export function unescapeHTML(input: string): string {
  const regex = /(&amp;|&lt;|&gt;|&quot;|&#x27;|&#x2F;)/g;
  const replacements: { [key: string]: string } = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": "\"",
    "&#x27;": "'",
    "&#x2F;": "/",
  };
  if (typeof input !== "string") {
    throw new Error("Input must be a string");
  }
  return input.replace(regex, (match: keyof typeof replacements) => replacements[match]);
}

/**
 * Deprecated alias of {@link unescapeHTML}.
 *
 * @deprecated Use `unescapeHTML` instead.
 * @category Util
 */
export const unsanitizeInput = unescapeHTML;

/**
 * Alias of `unescapeHTML`.
 *
 * @hidden
 */
export function unsanitize(str: string): string {
  return unescapeHTML(str);
}

/**
 * Truncate a string by weighted UTF-16 length.
 *
 * Code units from U+0000 through U+00FF count as one; all other code units
 * count as two. Optional truncation text is appended after the length limit.
 * This does not measure bytes or rendered width and can split surrogate pairs.
 *
 * Usage:
 *
 * ```javascript
 * import { truncateByWeightedLength } from "mazey";
 *
 * const ret = truncateByWeightedLength("hello world", 5);
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * hello
 * ```
 *
 * @param {string} str String to truncate.
 * @param {number} len Maximum weighted length.
 * @param {boolean} options.hasDot Whether to append truncation text.
 * @param {string} options.dotText Text appended when truncation occurs.
 * @returns {string} The truncated string.
 * @category Util
 */
export function truncateByWeightedLength(str: string | null | undefined, len: number, options: { hasDot?: boolean, dotText?: string } = { hasDot: false, dotText: "..." }): string {
  options = Object.assign({ hasDot: false, dotText: "..." }, options);
  if (str == "" || !str) {
    return "";
  } else {
    let newLength = 0;
    let newStr = "";
    // eslint-disable-next-line no-control-regex
    const chineseRegex = /[^\x00-\xff]/g;
    let singleChar = "";
    const strLength = str.replace(chineseRegex, "**").length;
    for (let i = 0; i < strLength; i++) {
      singleChar = str.charAt(i).toString();
      if (singleChar.match(chineseRegex) != null) {
        newLength += 2;
      } else {
        newLength++;
      }
      if (newLength > len) {
        break;
      }
      newStr += singleChar;
    }

    if (options.hasDot && strLength > len) {
      newStr += options.dotText; // "...";
    }
    return newStr;
  }
}

/**
 * Deprecated alias of {@link truncateByWeightedLength}.
 *
 * @deprecated Use `truncateByWeightedLength` instead.
 * @category Util
 */
export const cutZHString = truncateByWeightedLength;

/**
 * Alias of `truncateByWeightedLength`.
 *
 * Usage:
 *
 * ```javascript
 * import { truncateZHString } from "mazey";
 *
 * const ret = truncateZHString("hello world", 5);
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * hello
 * ```
 *
 * @param {string} str String to truncate.
 * @param {number} len Maximum weighted length.
 * @param {boolean} hasDot Whether to append the default truncation text.
 * @returns {string} The truncated string.
 * @hidden
 */
export function truncateZHString(str: string | null | undefined, len: number, hasDot = false): string {
  return truncateByWeightedLength(str, len, { hasDot });
}

/**
 * Alias of `truncateZHString`.
 *
 * @hidden
 */
export function cutCHSString(str: string | null | undefined, len: number, hasDot = false): string {
  return truncateZHString(str, len, hasDot);
}

/**
 * Verify the validity of axios response.
 *
 * Reference: [Handling Errors](https://axios-http.com/docs/handling_errors)
 *
 * @category Util
 * @hidden
 */
export function zAxiosIsValidRes(
  res: ZResResponse | undefined,
  options: ZResIsValidResOptions | null = {
    validStatusRange: [ 200, 300 ],
    validCode: [ 0 ],
  }
): boolean {
  const normalizedOptions = options || {};
  const {
    validStatusRange = [ 200, 300 ],
    validCode = [ 0 ],
  } = normalizedOptions;
  if (validStatusRange.length !== 2) {
    console.error("valid validStatusRange is required");
  }
  let ret = false;
  if (res && res.status && validStatusRange.length === 2 && res.status >= validStatusRange[0] && res.status < validStatusRange[1]) {
    const resData = res.data;
    if (resData && validCode.includes(resData.code)) {
      ret = true;
    }
  }
  return ret;
}

/**
 * Determine the validity of the data.
 *
 * Usage:
 *
 * ```javascript
 * import { isValidData } from "mazey";
 *
 * const validData = {
 *   a: {
 *     b: {
 *       c: 413
 *     }
 *   }
 * };
 * const isValidDataResA = isValidData(validData, ["a", "b", "c"], 2333);
 * const isValidDataResB = isValidData(validData, ["a", "b", "c"], 413);
 * const isValidDataResC = isValidData(validData, ["d", "d"], 413);
 * console.log("isValidDataResA:", isValidDataResA);
 * console.log("isValidDataResB:", isValidDataResB);
 * console.log("isValidDataResC:", isValidDataResC);
 * ```
 *
 * Output:
 *
 * ```text
 * isValidDataResA: false
 * isValidDataResB: true
 * isValidDataResC: false
 * ```
 *
 * @param {any} data Original Data
 * @param {string[]} attributes Data Attributes
 * @param {any} validValue Given Value for verifying.
 * @returns {boolean} Return TRUE if the data is valid.
 * @category Util
 */
export function isValidData(data: MazeyObject, attributes: string[], validValue: SimpleType): boolean {
  if (data === null || typeof data !== "object") {
    return false;
  }

  let foundValue = data;
  for (const attribute of attributes) {
    if (
      foundValue === null ||
      (typeof foundValue !== "object" && typeof foundValue !== "function") ||
      !Object.hasOwn(foundValue, attribute)
    ) {
      return false;
    }
    foundValue = foundValue[attribute];
  }
  return foundValue === validValue;
}

/**
 * Options for formatting a byte count.
 *
 * @category Util
 */
export interface FormatByteSizeOptions {
  /** Unit scale. Defaults to `1024`. */
  base?: 1000 | 1024;
  /** Decimal places for rounded values. Must be an integer from 0 to 20. Defaults to `1`. */
  fractionDigits?: number;
  /** Returned for negative, non-finite, or otherwise invalid input. Defaults to an empty string. */
  invalidValue?: string;
}

const byteSizeUnits = [ "B", "KB", "MB", "GB", "TB" ];

/**
 * Format a non-negative byte count using `B`, `KB`, `MB`, `GB`, or `TB`.
 *
 * Scaling defaults to 1024 with one fractional digit. Byte values omit
 * insignificant trailing zeroes, while scaled values retain the requested
 * number of fractional digits. Values beyond terabytes remain expressed in
 * `TB`.
 *
 * Usage:
 *
 * ```javascript
 * import { formatByteSize } from "mazey";
 *
 * formatByteSize(0);       // "0 B"
 * formatByteSize(1536);    // "1.5 KB"
 * formatByteSize(1500000, { base: 1000, fractionDigits: 2 }); // "1.50 MB"
 * ```
 *
 * @param bytes Byte count to format.
 * @param options Formatting options.
 * @returns A formatted byte-size string, or `invalidValue` for invalid input.
 * @category Util
 */
export function formatByteSize(
  bytes: number,
  options: FormatByteSizeOptions = {},
): string {
  const {
    base = 1024,
    fractionDigits = 1,
    invalidValue = "",
  } = options;
  if (
    !Number.isFinite(bytes) ||
    bytes < 0 ||
    (base !== 1000 && base !== 1024) ||
    !Number.isInteger(fractionDigits) ||
    fractionDigits < 0 ||
    fractionDigits > 20
  ) {
    return invalidValue;
  }

  let value = bytes;
  let unitIndex = 0;
  while (value >= base && unitIndex < byteSizeUnits.length - 1) {
    value /= base;
    unitIndex += 1;
  }

  if (unitIndex === 0) {
    return `${Number(value.toFixed(fractionDigits))} ${byteSizeUnits[unitIndex]}`;
  }
  return `${value.toFixed(fractionDigits)} ${byteSizeUnits[unitIndex]}`;
}

/**
 * Deprecated alias of `formatByteSize`.
 *
 * @deprecated Use `formatByteSize` instead.
 * @param size Byte count to format.
 * @param options Formatting options.
 * @returns The result of `formatByteSize`.
 * @category Util
 */
export function getFileSize(
  size: number,
  options: FormatByteSizeOptions = {},
): string {
  return formatByteSize(size, options);
}

/**
 * Generate a Hash Code from a string.
 *
 * Usage:
 *
 * ```javascript
 * import { genHashCode } from "mazey";
 *
 * const ret = genHashCode("hello world");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * 1794106052
 * ```
 *
 * Reference: [Generate a Hash from string in Javascript](https://stackoverflow.com/questions/7616461/generate-a-hash-from-string-in-javascript-jquery)
 *
 * @category Util
 */
export function genHashCode(str: string): number {
  let hash = 0,
    i,
    chr;
  for (i = 0; i < str.length; i++) {
    chr = str.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0;
  }
  return hash;
}

/**
 * Generate a lowercase SHA-256 hexadecimal digest with the Web Crypto API.
 *
 * Usage:
 *
 * ```javascript
 * import { sha256Hex } from "mazey";
 *
 * const digest = await sha256Hex("hello world");
 * console.log(digest);
 * ```
 *
 * Output:
 *
 * ```text
 * b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9
 * ```
 *
 * @remarks Requires Web Crypto. String input also requires `TextEncoder`.
 * @param input Text or binary data to hash.
 * @returns A promise that resolves to the lowercase hexadecimal digest.
 * @throws When the required platform API is unavailable. Digest failures are propagated.
 * @category Util
 */
export async function sha256Hex(input: string | BufferSource): Promise<string> {
  const cryptoApi = typeof crypto === "undefined" ? null : crypto;
  if (!cryptoApi?.subtle || typeof cryptoApi.subtle.digest !== "function") {
    throw new Error("Web Crypto API is not available.");
  }

  let data: BufferSource = input as BufferSource;
  if (typeof input === "string") {
    if (typeof TextEncoder === "undefined") {
      throw new Error("TextEncoder is not available.");
    }
    data = new TextEncoder().encode(input);
  }

  const hashBuffer = await cryptoApi.subtle.digest("SHA-256", data);
  let digest = "";
  const bytes = new Uint8Array(hashBuffer);
  for (let index = 0; index < bytes.length; index++) {
    const hexByte = bytes[index].toString(16);
    digest += hexByte.length === 1 ? `0${hexByte}` : hexByte;
  }
  return digest;
}

/**
 * Check whether a string has the 11-digit Chinese mobile-number format.
 *
 * The pattern requires a leading `1` followed by ten digits. It does not
 * verify assigned prefixes, ownership, reachability, or international formats.
 *
 * Usage:
 *
 * ```javascript
 * import { isCNMobileNumber } from "mazey";
 *
 * const ret1 = isCNMobileNumber("13800138000");
 * const ret2 = isCNMobileNumber("1380013800");
 * const ret3 = isCNMobileNumber("138001380000");
 * const ret4 = isCNMobileNumber("1380013800a");
 * console.log(ret1, ret2, ret3, ret4);
 * ```
 *
 * Output:
 *
 * ```text
 * true false false false
 * ```
 *
 * @param mobile The string to check.
 * @returns Whether the string matches the Chinese mobile-number format.
 * @category Util
 */
export function isCNMobileNumber(mobile: string): boolean {
  const reg = /^1\d{10}$/;
  return reg.test(mobile);
}

/**
 * Deprecated alias of {@link isCNMobileNumber}.
 *
 * @deprecated Use `isCNMobileNumber` instead.
 * @category Util
 */
export const isValidPhoneNumber = isCNMobileNumber;

/**
 * Deprecated alias of {@link isCNMobileNumber}.
 *
 * This helper validates an 11-digit Chinese mobile-shaped number. It does not
 * detect a browser's device form factor; use `isPhone` for that purpose.
 *
 * @deprecated Use `isCNMobileNumber` instead.
 * @category Util
 */
export const isMobile = isCNMobileNumber;

/**
 * Check if the given string is a valid email.
 *
 * Usage:
 *
 * ```javascript
 * import { isValidEmail } from "mazey";
 *
 * const ret = isValidEmail("mazeyqian@gmail.com");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * true
 * ```
 *
 * @param email
 * @returns {boolean} Return true if the given string is a valid email.
 * @category Util
 */
export function isValidEmail(email: string): boolean {
  const reg = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return reg.test(email);
}

/**
 * Convert a given 10-hex number to a lowercase 26-hex string.
 *
 * Usage:
 *
 * ```javascript
 * import { convert10To26 } from "mazey";
 *
 * const ret1 = convert10To26(1);
 * const ret2 = convert10To26(26);
 * const ret3 = convert10To26(27);
 * const ret4 = convert10To26(52);
 * const ret5 = convert10To26(53);
 * console.log(ret1, ret2, ret3, ret4, ret5);
 * ```
 *
 * Output:
 *
 * ```text
 * a z aa az ba
 * ```
 *
 * @param {number} num
 * @returns {string} Return a lowercase 26-hex string.
 * @category Util
 */
export function convert10To26(num: number): string {
  if (!Number.isFinite(num) || num <= 0) {
    return "";
  }
  num = Math.floor(num);
  let result = "";
  while (num > 0) {
    let remainder = num % 26;
    if (remainder === 0) {
      remainder = 26;
    }
    result = String.fromCharCode(remainder + 96) + result;
    num = (num - remainder) / 26;
  }
  return result;
}

/**
 * Get the current version.
 *
 * @hidden
 */
export function getCurrentVersion(): string {
  return "v4";
}

/**
 * Poll a callback until a condition succeeds, the count limit is reached, or polling is cancelled.
 *
 * The first invocation waits for the interval. Subsequent delays start after
 * the previous callback completes, so callbacks do not overlap.
 * Cancellation clears pending timers and skips the condition and further
 * polling after an in-flight callback resolves. It does not abort that callback,
 * its network requests, or its side effects. Callback and condition exceptions
 * remain unsuppressed in the asynchronous timer handler.
 *
 * Usage:
 *
 * ```javascript
 * import { repeatUntilConditionMet } from "mazey";
 *
 * const cancelPolling = repeatUntilConditionMet(
 *   () => {
 *     console.log("repeatUntilConditionMet");
 *     return true;
 *   }, {
 *     interval: 1000,
 *     times: 10,
 *     context: null,
 *     args: [],
 *   }, (result) => {
 *     return result === true;
 *   }
 * );
 *
 * // During component unmount or owner teardown:
 * cancelPolling();
 * ```
 *
 * @param callback The callback function to fire.
 * @param options Controls the interval (default 1000 ms), maximum invocation
 * count (default 10), callback context, and callback arguments.
 * @param condition Test the callback result. Defaults to `result === true`.
 * @returns An idempotent cancellation function, including for validation failures
 * and zero iterations. Invalid callbacks or non-finite/negative interval/count
 * values retain their validation messages and schedule no timer.
 * @category Util
 */
export function repeatUntilConditionMet<T extends (...args: MazeyFnParams) => MazeyFnReturn>(
  callback: T,
  options: RepeatUntilOptions = {},
  condition: (result: ReturnType<T>) => boolean = res => {
    return res === true;
  }
): () => void {
  const { interval = 1000, times = 10, context, args } = options;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const cancel = () => {
    stopped = true;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  if (typeof callback !== "function") {
    console.error("Expected a function.");
    cancel();
    return cancel;
  }

  if (!Number.isFinite(interval) || interval < 0) {
    console.error("Expected a non-negative number for interval.");
    cancel();
    return cancel;
  }

  if (!Number.isFinite(times) || times < 0) {
    console.error("Expected a non-negative number for times.");
    cancel();
    return cancel;
  }

  if (times === 0) {
    cancel();
    return cancel;
  }

  let count = 0;

  const clearAndInvokeNext = () => {
    if (stopped) return;
    timer = setTimeout(async () => {
      timer = undefined;
      if (stopped) return;
      const result = await callback.apply(context, args as MazeyFnParams);
      if (stopped) return;
      if (condition(result) || ++count >= times) {
        cancel();
        return;
      }
      clearAndInvokeNext();
    }, interval);
  };

  clearAndInvokeNext();
  return cancel;
}

/**
 * Wait for a specified amount of time.
 *
 * Usage:
 *
 * ```javascript
 * import { waitTime } from "mazey";
 *
 * waitTime(1000).then((time) => {
 *  console.log("waitTime:", time);
 * });
 * ```
 *
 * Output:
 *
 * ```text
 * waitTime: 1000
 * ```
 *
 * @param time The amount of time to wait, in milliseconds.
 * @returns A Promise that resolves after the specified time has elapsed.
 * @category Util
 */
export async function waitTime(time: number): Promise<number> {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve(time);
    }, time);
  });
}

/**
 * Alias of `waitTime`.
 *
 * @hidden
 */
export async function sleep(time: number): Promise<number> {
  return waitTime(time);
}

let runtimeEnv = "";

/**
 * Determine if it is a browser environment.
 *
 * Usage:
 *
 * ```javascript
 * import { isBrowser } from "mazey";
 *
 * const ret = isBrowser();
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * true
 * ```
 *
 * @returns {boolean} true Yes
 * @category Browser Information
 */
export function isBrowser(): boolean {
  if (runtimeEnv) {
    return runtimeEnv === "browser";
  }
  const isInBrowser = typeof window !== "undefined";
  if (isInBrowser) {
    runtimeEnv = "browser";
  }
  return isInBrowser;
}
