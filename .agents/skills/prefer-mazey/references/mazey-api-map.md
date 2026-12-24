# Mazey API Map

This discovery index was verified against the flat exports from `src/index.ts` and the defining source modules. It covers all 202 runtime exports in the current repository: 200 functions and 2 console constants. Always confirm the installed Mazey version's declarations or source before use.

Prefer the canonical names `isCNMobileNumber`, `escapeHTML`, `unescapeHTML`,
`createCSSRule`, `getBrowserClassNames`, `getURLPathExtension`, and
`truncateByWeightedLength` when the installed version exports them. Their old
names remain deprecated direct aliases: `isValidPhoneNumber`, `sanitizeInput`,
`unsanitizeInput`, `genStyleString`, `genBrowserAttrs`, `getUrlFileType`, and
`cutZHString`, respectively. Both names in each pair share one function object
and the same signature and behavior.

Also prefer `convertCamelToSnake`, `convertSnakeToCamel`, and `formatPercentage`.
Their deprecated direct aliases are `convertCamelToUnder`, `convertUnderToCamel`,
and `floatToPercent`, respectively. Each pair shares one function object and
signature. All three utilities are usable in browsers and Node.js.

## Contents

- [Runtime labels](#runtime-labels)
- [Package metadata](#package-metadata)
- [Date and time](#date-and-time)
- [Function control](#function-control)
- [Validation and JSON](#validation-and-json)
- [Numbers and hashing](#numbers-and-hashing)
- [Strings](#strings)
- [Objects and arrays](#objects-and-arrays)
- [URL](#url)
- [DOM and styles](#dom-and-styles)
- [Storage and cookies](#storage-and-cookies)
- [Resource loading](#resource-loading)
- [Browser and PWA](#browser-and-pwa)
- [Events](#events)
- [Debugging](#debugging)
- [Performance](#performance)
- [Calculation](#calculation)
- [Compatibility and low-level exports](#compatibility-and-low-level-exports)

## Runtime labels

| Label              | Meaning                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Universal          | Uses standard JavaScript available in browsers and supported Node.js versions.                                     |
| Node.js-compatible | Uses facilities such as timers, `console`, or `Intl` that are available in Node.js without DOM globals.            |
| Browser-preferred  | Safe or guarded outside a browser, but only meaningful for browser capabilities. Verify its fallback or rejection. |
| Browser-only       | Directly requires browser or DOM globals. Do not call from a Node.js-only path.                                    |

## Package metadata

| Function                | Purpose                                               | Runtime   | Notes                                                                                                                                |
| ----------------------- | ----------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `derivePackageMetadata` | Derive package identity, bundle, and install metadata | Universal | Validates manifest identity, normalizes author fields, supports npm/pnpm/Yarn commands, and composes `toJavaScriptGlobalName`.       |

## Date and time

| Function                  | Purpose                                                   | Runtime            | Notes                                                                                                                                          |
| ------------------------- | --------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `getDateDifference`       | Calculate an interval as days, seconds, or English text   | Universal          | Local time for `YYYY-MM-DD HH:mm:ss`; `text` omits zero-valued units; negative or invalid intervals return empty.                              |
| `formatDurationFromMs`    | Format milliseconds in seconds, minutes, hours, or days   | Universal          | Largest unit; one decimal maximum; negatives and non-finite values become `0 seconds`.                                                         |
| `parseLocalDateTime`      | Parse an HTML local date-time value strictly              | Universal          | Accepts a four-or-more-digit year, `T`, minutes, optional seconds, and 1-3 fraction digits; uses local fields; invalid input returns `null`.      |
| `formatLocalDateTime`     | Format a date for an HTML local date-time control         | Universal          | Uses local fields without UTC conversion and pads years to at least four digits; supports minute, second, or millisecond precision.              |
| `subYears`                | Subtract local calendar years from a date                  | Universal          | Accepts a `Date` or millisecond timestamp; rounds amounts toward zero, clamps leap days, returns a new `Date`, and does not mutate the input.     |
| `isValidDate`             | Validate date objects, timestamps, and structured strings | Universal          | Numbers are milliseconds; local and zoned ISO-style strings are parsed strictly; locale date strings are rejected.                            |
| `isToday`                 | Test whether a date is today                              | Universal          | Accepts `Date`, supported strings, and millisecond timestamps; compares local year/month/day; invalid input returns false.                     |
| `isThisYear`              | Test whether a date is in the current year                | Universal          | Accepts `Date`, supported strings, and millisecond timestamps; compares the local year; invalid input returns false.                           |
| `isThisMonth`             | Test whether a date is in the current month               | Universal          | Accepts `Date`, supported strings, and millisecond timestamps; compares local year and month; invalid input returns false.                     |
| `isThisWeek`              | Test whether a date is in the current week                | Universal          | Accepts `Date`, supported strings, and millisecond timestamps; local week is Monday through before next Monday; invalid input returns false.   |
| `isThisHour`              | Test whether a date is in the current hour                | Universal          | Accepts `Date`, supported strings, and millisecond timestamps; compares local year/month/day/hour; invalid input returns false.                |
| `formatDistanceToNow`     | Format the absolute approximate distance to now           | Universal          | Accepts `Date`, supported strings, and millisecond timestamps; no suffix; invalid input returns empty; months/years use fixed 30/365-day units. |
| `formatDate`              | Format a date with Mazey tokens                           | Universal          | Local time; supports `yyyy MM dd HH hh mm ss a`; invalid dates throw `RangeError`.                                                             |
| `generateCalendarVersion` | Generate `YEAR.MONTHDAY.TIME` calendar versions           | Universal          | Local time, strips segment-leading zeroes, and can decrease after clock or DST rollback.                                                       |
| `waitTime`                | Resolve with the supplied millisecond value after a delay | Node.js-compatible | Uses `setTimeout`; does not validate or cancel the delay.                                                                                      |

## Function control

| Function                  | Purpose                                          | Runtime            | Notes                                                                                            |
| ------------------------- | ------------------------------------------------ | ------------------ | ------------------------------------------------------------------------------------------------ |
| `throttle`                | Limit function invocation frequency              | Node.js-compatible | Supports `leading` and `trailing`; returns the latest result or `null`; no cancel/flush API.     |
| `debounce`                | Delay invocation until calls stop                | Node.js-compatible | Third argument enables immediate invocation; returns the latest result or `null`; no cancel API. |
| `invokeFn`                | Invoke a value only when it is a function        | Universal          | Forwards arguments and returns `null` for nullish/non-function input.                            |
| `repeatUntilConditionMet` | Poll a callback until a condition or count limit | Node.js-compatible | Returns idempotent cancellation. Defaults: 1000 ms, 10 calls, strict `true` condition. Delays follow callback completion; validates finite non-negative interval/count and retains fractional behavior. |

`repeatUntilConditionMet` returns `() => void` on every existing validation and
zero-iteration path as well as for active polling. Retain the cleanup for owner
teardown. Cancellation clears pending timers and prevents condition evaluation
or another iteration after an in-flight callback resolves. It does not abort
callbacks, network requests, or side effects. Callback/condition exceptions
remain unsuppressed. This timer utility works in browsers and Node.js; it does
not provide `setInterval`, unlimited polling, or an `AbortSignal` contract.

## Validation and JSON

| Function             | Purpose                                           | Runtime   | Notes                                                                                               |
| -------------------- | ------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `isNumber`           | Test for a constrained numeric primitive          | Universal | Rejects strings and, by default, `NaN`/infinities; supports `integer` and inclusive `min`/`max` constraints; invalid or reversed bounds return false. |
| `isJSONString`       | Test whether a string is valid JSON               | Universal | Accepts JSON primitives as well as arrays/objects; rejects non-string input.                        |
| `parseJsonSafe`      | Parse JSON with a caller-defined fallback         | Universal | Returns parsed primitives, including `null`; parse failures return the supplied fallback unchanged. |
| `isNonEmptyArray`    | Test for an array with at least one item          | Universal | Returns a boolean; does not inspect item values.                                                    |
| `isPureObject`       | Test for a non-null value tagged as an object     | Universal | Accepts class instances and null-prototype objects; excludes arrays and non-object values.          |
| `isFunction`         | Test for a function                               | Universal | Equivalent to `typeof value === "function"`; prefer native syntax when clearer.                     |
| `isString`           | Test for a string primitive                       | Universal | Equivalent to `typeof value === "string"`.                                                          |
| `isBool`             | Test for a boolean primitive                      | Universal | Canonical implementation used by `isBoolean`.                                                       |
| `isBoolean`          | Test for a boolean primitive                      | Universal | Alias of `isBool`; use the name established by the project.                                         |
| `isNullish`          | Test for `undefined` or `null`                    | Universal | Uses an exact nullish check and does not treat other falsy values as nullish.                        |
| `isArray`            | Test for an array using the object tag            | Universal | Native `Array.isArray` is usually clearer for trivial checks.                                       |
| `isNonEmptyObject`   | Test for an object-tag value with own string keys | Universal | Accepts class instances with enumerable own keys; rejects arrays, null, and empty objects.          |
| `isValidData`        | Verify an own-property path equals a value        | Universal | Requires every segment to be an own property; does not mutate input.                                |
| `isCNMobileNumber` | Validate an 11-digit Chinese mobile-shaped number | Universal | Pattern is `^1\d{10}$`; not an international phone validator.                                       |
| `isMobile`           | Alias the Chinese mobile-number validator         | Universal | Direct alias of `isCNMobileNumber`; it does not inspect browser or device form factor.             |
| `isValidEmail`       | Validate common email syntax                      | Universal | Regex-based and not a complete RFC/mail-deliverability check.                                       |

```ts
isCNMobileNumber(mobile: string): boolean;
const isMobile: typeof isCNMobileNumber;
```

## Numbers and hashing

| Function             | Purpose                                                   | Runtime            | Notes                                                                                                       |
| -------------------- | --------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------- |
| `genRndNumString`    | Generate a random decimal-digit string                    | Universal          | Floors positive finite length; non-cryptographic `Math.random`; invalid length returns empty.               |
| `genUniqueNumString` | Combine current milliseconds with random digits           | Universal          | Not guaranteed unique and not suitable for security identifiers.                                            |
| `formatPercentage` | Format a ratio as a percentage string | Universal | Precision defaults to 0. Falsy precision floors after multiplying by 100, including negatives; truthy precision uses native `toFixed`, retaining zeros and precision exceptions. |
| `floatFixed`         | Format a number/string to fixed decimals                  | Universal          | Uses `parseFloat(...).toFixed(size)` and returns a string.                                                  |
| `getFileSize`        | Deprecated alias of `formatByteSize`                      | Universal          | Accepts the same options and returns the same result; use `formatByteSize` in new code.                      |
| `formatByteSize`     | Format bytes with configurable scale and precision        | Universal          | Defaults to base 1024 and one decimal for scaled values; zero is `0 B`; invalid input returns the configured fallback. |
| `genHashCode`        | Produce a numeric hash from a string                      | Universal          | Small non-cryptographic signed integer hash.                                                                |
| `sha256Hex`          | Generate a lowercase SHA-256 hexadecimal digest           | Node.js-compatible | Requires Web Crypto; string input also requires `TextEncoder`; missing APIs and digest failures reject.     |
| `convert10To26`      | Convert a positive integer to lowercase alphabetic digits | Universal          | Spreadsheet-like `a..z, aa`; floors input; invalid/non-positive returns empty.                              |

## Strings

| Function              | Purpose                                       | Runtime   | Notes                                                                   |
| --------------------- | --------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `convertCamelToKebab` | Convert camel/Pascal case to kebab case       | Universal | Inserts separators before capitals and lowercases.                      |
| `convertKebabToCamel` | Convert kebab case to camel case              | Universal | Handles lowercase letters after `-`; trims one trailing hyphen.         |
| `convertCamelToSnake` | Convert camel/Pascal case to snake case | Universal | Inserts underscores before uppercase ASCII letters, lowercases, and removes one leading underscore. `XMLParser` becomes `x_m_l_parser`. |
| `convertSnakeToCamel` | Convert snake case to camel case | Universal | Replaces `_` followed by a lowercase ASCII letter; preserves unmatched underscores and other characters. |
| `toJavaScriptGlobalName` | Convert text to an uppercase ASCII identifier | Universal | Replaces invalid identifier characters with `_`, preserves `$`/`_`, and prefixes leading digits. |
| `convertToHtmlBreaks` | Replace line breaks with `<br />`             | Universal | Returns empty for falsy input; does not escape HTML.                    |
| `join`                | Join truthy values with a separator           | Universal | Deprecated. Retained for compatibility with Mazey 1.4.39. Skips falsy values and removes the first inserted separator. |
| `compatibleExist`     | Replace a missing value                       | Universal | Deprecated. Retained for compatibility with Mazey 1.4.39. Falsy input, including null, undefined, 0, and false, returns the replacement or `——`. Other values keep their original type. |
| `removeHTML`          | Strip HTML-like tags from text                | Universal | Regex-based, optional newline removal; not an HTML parser or sanitizer. |
| `escapeHtmlAttribute` | Escape a quoted HTML attribute value          | Universal | Escapes `&`, `<`, `>`, and both quotes without escaping `/`; optionally preserves syntactically valid named and numeric references. |
| `escapeHTML`       | Escape six HTML-sensitive characters          | Universal | Context-limited escaping, not a complete XSS sanitizer.                 |
| `unescapeHTML`     | Decode entities emitted by `escapeHTML`    | Universal | Decodes only Mazey's fixed entity set.                                  |
| `truncateByWeightedLength` | Truncate text by weighted UTF-16 length | Universal | U+0000–U+00FF code units count as one; others as two. Supports `hasDot`/`dotText` outside the limit; nullish input returns empty. Can split surrogate pairs; not byte or rendered width. |

## Objects and arrays

| Function     | Purpose                                     | Runtime   | Notes                                                                                                                                                              |
| ------------ | ------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `assignDefined` | Shallowly assign defined own properties  | Universal | Mutates the target; applies sources left to right; safely preserves own `__proto__`; skips `undefined` and excludes inherited, non-enumerable, and symbol keys.      |
| `deepCopy`   | Deep-copy supported object graphs           | Universal | Handles cycles and common built-ins; custom classes become plain own-property objects; unsupported native objects remain shared references. Does not mutate input. |
| `deepFreeze` | Recursively freeze enumerable object values | Universal | Mutates state by freezing the original graph; handles cycles; does not traverse symbol/non-enumerable values or Map/Set entries.                                   |

## URL

| Function               | Purpose                                             | Runtime           | Notes                                                                                                                     |
| ---------------------- | --------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `getQueryParam`        | Read one value from `location.search`               | Browser-only      | Decodes percent escapes and `+` spaces; first matching value wins.                                                        |
| `getAllQueryParams`    | Parse first values into an object                   | Browser-only      | The default call reads `location.search` and throws without it; Node.js-compatible only with a non-empty URL/query. Keeps first duplicate. |
| `getUrlParam`          | Read one or all values from a supplied URL/query    | Universal         | `returnArray` preserves duplicates; scalar mode returns first value or `null`.                                            |
| `updateQueryParam`     | Set a query value while preserving the hash         | Universal         | Encodes key/value and collapses duplicate target keys.                                                                    |
| `getHashQueryParam`    | Read a query value embedded in `location.hash`      | Browser-only      | Uses text after the first `?`; decodes values.                                                                            |
| `getDomain`            | Concatenate selected URL/anchor fields              | Browser-only      | Resolves with `URL` and a DOM anchor fallback; `rules` controls fields such as hostname/pathname.                         |
| `isValidUrl`           | Match a scheme URL                                  | Universal         | Regex-based and broader than HTTP; not equivalent to WHATWG `URL` validation.                                             |
| `isValidHttpUrl`       | Validate strict HTTP/HTTPS URLs                     | Universal         | Rejects credentials and malformed hosts/ports; `strict: false` permits protocol-relative URLs.                            |
| `parseGitHubRepository` | Parse GitHub shorthands and Git transport URLs      | Universal         | Returns owner/name/slug/HTTPS URL; bounded strict-ASCII grammar; permits only the conventional `git` username and rejects passwords, ports, queries, fragments, and encoding. |
| `getURLPathExtension` | Extract a suffix from URL/path text | Universal | Ignores query/hash; uses the first dot in the final slash-delimited segment (`archive.tar.gz` → `tar.gz`, origin-only `https://example.com` → `com`). Returns an empty string when absent despite the broader declaration. |
| `getScriptQueryParam`  | Read a query value from matching script tags        | Browser-only      | Scans `document` script `src` attributes; default match substring is `.js`.                                               |
| `convertObjectToQuery` | Encode own string properties as a query             | Universal         | Returns `?key=value`; empty object returns empty; excludes inherited properties.                                          |
| `convertHttpToHttps`   | Replace a leading `http:` with `https:`             | Universal         | Simple prefix replacement; does not validate the URL.                                                                     |
| `getUrlHost`           | Return host and optional port                       | Browser-only      | Uses `URL`; accepts absolute schemes and protocol-relative HTTP URLs after normalization; invalid input returns empty.    |
| `getUrlPath`           | Return a URL pathname                               | Browser-only      | Uses `URL`; accepts absolute schemes and protocol-relative HTTP URLs after normalization; invalid input returns empty.    |
| `onURLChange`          | Observe popstate, hash, pushState, and replaceState | Browser-only      | Patches history methods globally once and returns an unsubscribe function.                                                |

## DOM and styles

| Function             | Purpose                                         | Runtime           | Notes                                                                                                           |
| -------------------- | ----------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `hasClass`           | Test an element class                           | Browser-only      | Logs and returns false for a missing element.                                                                   |
| `addClass`           | Add one or more classes                         | Browser-only      | Mutates the element; ignores empty names; array path uses `classList`.                                          |
| `removeClass`        | Remove a class                                  | Browser-only      | Mutates the element and logs for missing input.                                                                 |
| `hideElements`       | Hide selector or element targets                | Browser-only      | Accepts one element or iterable/array-like collections, preserves visible inline display, deduplicates targets, and returns the original input. |
| `showElements`       | Show selector or element targets                | Browser-only      | Restores display preserved by `hideElements`; applies a document-aware tag default when CSS still hides an element; returns the original input. |
| `injectStyle`        | Insert or replace a `<style>` element           | Browser-only      | Mutates `document.head`; an `id` updates an existing style element.                                             |
| `addStyle`           | Deprecated alias of `injectStyle`               | Browser-only      | Reference-identical compatibility alias; prefer `injectStyle`.                                                  |
| `setImgSizeBySrc`    | Apply image dimensions from URL parameters      | Browser-only      | Mutates image styles; reads `width`/`height`; uses jQuery when present.                                         |
| `createCSSRule`     | Build a CSS rule string                         | Universal         | Joins declarations with semicolons; does not validate or escape CSS.                                            |
| `getPageMeta`        | Read the first named meta tag's content         | Browser-only      | Scans DOM meta elements with exact name matching.                                                               |
| `isValidCssSelector` | Validate selector syntax against a query root   | Browser-preferred | Trims input; empty values require `allowEmpty`; non-empty values return false without `document` or a root.     |
| `resolveElementTarget` | Resolve direct, selector, wrapped, or `$el` targets | Browser-only      | Scopes selectors to a required root; supports an unwrap adapter; invalid or unmatched targets return `null`; does not mutate the DOM. |
| `extractElementText` | Extract normalized text from a cloned element   | Browser-only      | Does not mutate the original; replaces images with `alt` text by default; ignores invalid exclusion selectors. |
| `renderTable`        | Render rows into `#id tbody`                    | Browser-only      | Deprecated. Retained for compatibility with Mazey 1.4.39. Cell values are text. Mazey 1.4.39 inserted them as HTML; pass `{ trustedHtml: true }` for trusted markup. `null` becomes `N.A.`; an empty array renders `No data`. Interface rows are accepted. |
| `resetForm`          | Reset the first named input or select          | Browser-only      | Deprecated. Retained for compatibility with Mazey 1.4.39. Clears an input value or selects the first option. Skips a missing control and leaves an empty select unchanged. |
| `customScrollBarForTransformEle` | Place a scrollbar for a transformed element | Browser-only | Deprecated. Retained for compatibility with Mazey 1.4.39. `hide` removes it immediately and cancels a pending update for the same container. Other calls return `true`, keep an existing 25 ms deadline, and apply the latest arguments. The bar is absolutely positioned inside the container. A zero-height image hides the bar instead of writing non-finite offsets. Class names are escaped, and image and box lookups stay inside that container. `none` counts as zero translate Y, and `matrix3d` uses its Y component. |

## Storage and cookies

| Function            | Purpose                                | Runtime      | Notes                                                                                           |
| ------------------- | -------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------- |
| `setSessionJSON`    | JSON-store a session value             | Browser-only | Mutates `sessionStorage`; `undefined` is stored as JSON `null`; storage errors propagate.       |
| `getSessionJSON`    | Read and JSON-parse a session value    | Browser-only | Returns `null` when absent and raw strings for legacy invalid JSON.                             |
| `setLocalJSON`      | JSON-store a persistent value          | Browser-only | Mutates `localStorage`; `undefined` becomes JSON `null`; storage errors propagate.              |
| `getLocalJSON`      | Read and JSON-parse a persistent value | Browser-only | Returns `null` when absent and raw strings for legacy invalid JSON.                             |
| `getCookie`         | Read a cookie by logical name          | Browser-only | Understands Mazey's encoded-name/value marker scheme; returns empty when absent.                |
| `setCookie`         | Set a root-path cookie                 | Browser-only | Encodes unsafe names/values, may infer a parent domain, and writes a companion encoding marker. |
| `removeCookie`      | Expire a cookie and marker             | Browser-only | Mutates cookies across root/current-directory and candidate domain scopes; returns success.     |

## Resource loading

| Function                | Purpose                                          | Runtime      | Notes                                                                                     |
| ----------------------- | ------------------------------------------------ | ------------ | ----------------------------------------------------------------------------------------- |
| `loadCSS`               | Append a stylesheet and await loading            | Browser-only | Resolves `loaded` or rejects through standard load and error events.                        |
| `loadScript`            | Append and await a script element                | Browser-only | Uses standard load and error events; supports attributes, callback, CSS companion, and timeout. |
| `windowLoaded`          | Await page load or timeout                       | Browser-only | Resolves `complete`/`load`; removes listener and timer; timeout rejects `Error`.          |
| `loadImage`             | Preload an image without adding it to DOM        | Browser-only | Requires global `Image`; resolves the image or rejects its error event.                   |
| `loadScriptIfUndefined` | Load a script unless a window property is truthy | Browser-only | Deduplicates concurrent requests by property and URL; resolves `defined` or `loaded`.     |

## Browser and PWA

| Function                    | Purpose                                                    | Runtime           | Notes                                                                                                                                                             |
| --------------------------- | ---------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isSafePWAEnv`              | Detect minimum synchronous PWA prerequisites               | Browser-preferred | Safe false outside browser; manifest remains required by default; options can skip it, enforce a same-origin path scope, or exclusively inspect an injected `{ window, navigator, document? }` environment. |
| `isStandalonePWA`           | Detect standalone PWA presentation                         | Browser-preferred | Uses the standard display-mode query plus the iOS `navigator.standalone` fallback; accepts an exclusive injected browser environment; not installation proof.    |
| `listenMediaQueryChanges`   | Subscribe to media-query changes                            | Browser-preferred | Accepts a media query or `null`; uses standard `change` events and returns idempotent cleanup without implicit globals.                                          |
| `watchServiceWorkerUpdates` | Observe and activate waiting service-worker updates         | Browser-only      | Tracks waiting/installing workers, reports updates only for controlled pages, accepts UI-neutral callbacks, and returns activation/disposal controls.             |
| `getSystemTheme`            | Read the current operating-system color scheme              | Browser-preferred | One synchronous `prefers-color-scheme` read; returns `light`, `dark`, or `null`; ignores URL and storage; never mutates the DOM or adds listeners.                 |
| `resolveThemePreference`    | Resolve a concrete website theme and display label         | Browser-preferred | Query named by `storageKey` > storage > system > `light`; query overrides are read-only; keep application state two-valued by using `value` (`light` or `dark`), while `label` may be `System`; SSR-safe and DOM-independent. |
| `setThemePreference`        | Persist a website theme preference                         | Browser-preferred | Writes exact `system`/`light`/`dark`; returns false when storage is unavailable or throws; never mutates DOM or applies a theme.                                   |
| `resolveLanguagePreference` | Resolve one current UI language and display label          | Browser-preferred | Fixed `lang` query > storage > `navigator.language` > `en`; canonicalizes the tag and returns only `{ value, label }`; ignores `navigator.languages`.              |
| `setLanguagePreference`     | Canonicalize and persist one website language              | Browser-preferred | Writes the canonical language tag; returns false when storage is unavailable or throws; never mutates DOM or loads translations.                                  |
| `detectVisitorType`         | Classify supported crawler and automation signals          | Browser-preferred | Crawler UA tokens > automation UA tokens or WebDriver > `unknown`; SSR-safe; heuristic only and never proof of a human visitor.                                   |
| `isPhone`                   | Check for a phone or handset-class device                  | Browser-preferred | Optional explicit UA; iPhone/iPod, Android with `Mobile`, then bounded `Mobile` fallback; tablets excluded; SSR-safe false; heuristic only.                         |
| `isDesktop`                 | Check for a desktop or laptop-class device                 | Browser-preferred | Optional explicit UA; Windows, ordinary macOS, Linux, and ChromeOS; touch alone does not imply tablet; SSR-safe false; heuristic only.                              |
| `isTablet`                  | Check for a tablet device                                  | Browser-preferred | Optional explicit UA; iPad, MacIntel multi-touch iPadOS in default mode, Android without `Mobile`, or bounded `Tablet`; SSR-safe false; heuristic only.             |
| `isIOS`                     | Check whether a user agent represents iOS or iPadOS        | Browser-preferred | Optional explicit user agent; default mode recognizes Mac-like iPadOS through platform and touch signals; SSR-safe false; heuristic only.                         |
| `isAndroid`                 | Check whether a user agent represents Android              | Browser-preferred | Optional explicit user agent; Android takes priority over Linux; SSR-safe false; heuristic only.                                                                   |
| `isMacOS`                   | Check whether a user agent represents macOS                | Browser-preferred | Optional explicit user agent; default mode excludes recognized Mac-like iPadOS; SSR-safe false; heuristic only.                                                    |
| `isWindows`                 | Check whether a user agent represents Windows              | Browser-preferred | Optional explicit user agent; SSR-safe false; heuristic only.                                                                                                      |
| `isLinux`                   | Check whether a user agent represents Linux                | Browser-preferred | Optional explicit user agent; excludes Android despite its common Linux token; SSR-safe false; heuristic only.                                                      |
| `getBrowserInfo`            | Classify browser/system from user agent                    | Browser-only      | Reads `window`/`navigator`, caches on `window.MAZEY_BROWSER_INFO`, and is UA/compatibility-sensitive.                                                              |
| `getBrowserClassNames` | Get browser classification class-name tokens | Browser-only | Calls cached `getBrowserInfo`; optional prefix/separator; does not modify the DOM. |
| `isSupportWebp`             | Probe WebP image support                                   | Browser-only      | Uses `Image` and caches the Promise result state.                                                                                                                 |
| `isBrowser`                 | Detect the presence of a browser-like `window` global      | Universal         | Safe in Node.js; only a `true` browser result is cached, while `false` is re-evaluated.                                                                            |

Visitor and preference signatures:

```ts
type VisitorType =
  | "crawler"
  | "automation"
  | "unknown";

detectVisitorType(
  userAgent?: string
): VisitorType;

isPhone(userAgent?: string): boolean;
isDesktop(userAgent?: string): boolean;
isTablet(userAgent?: string): boolean;

isIOS(userAgent?: string): boolean;
isAndroid(userAgent?: string): boolean;
isMacOS(userAgent?: string): boolean;
isWindows(userAgent?: string): boolean;
isLinux(userAgent?: string): boolean;

getSystemTheme(): ResolvedTheme | null;

resolveThemePreference(
  storageKey: string
): PreferenceResult<ResolvedTheme>;

setThemePreference(
  storageKey: string,
  value: ThemePreference
): boolean;

resolveLanguagePreference(
  storageKey: string
): PreferenceResult<string>;

setLanguagePreference(
  storageKey: string,
  language: string
): boolean;

listenMediaQueryChanges(
  media: MediaQueryList | null,
  listener: (event: MediaQueryListEvent) => void
): () => void;

watchServiceWorkerUpdates(
  registration: ServiceWorkerRegistration,
  container: ServiceWorkerContainer,
  callbacks: ServiceWorkerUpdateCallbacks
): ServiceWorkerUpdateWatcher;
```

`detectVisitorType` accepts an optional explicit user agent and otherwise
guards access to `navigator.userAgent`. It checks focused known crawler tokens
before explicit automation tokens and `navigator.webdriver === true`. Without
a supported signal, including during SSR without an explicit user agent, it
returns `unknown`. That result does not verify a human visitor. User agents can
be spoofed and WebDriver signals can be hidden, so do not use this heuristic as
a security boundary; genuine crawler verification requires server-side request
information and provider-specific validation.

`isPhone`, `isDesktop`, and `isTablet` share one form-factor classifier. The
mobile category means phone or handset-class devices and excludes tablets.
Android with a bounded `Mobile` token is mobile; Android without that token is
a tablet. Conventional iPads and bounded `Tablet` tokens are tablets. In
default current-browser mode, the existing Macintosh, `MacIntel`, and more than
one touch point compatibility signals classify modern iPadOS desktop mode as a
tablet. Windows, ordinary macOS, Linux, and ChromeOS are desktop devices, and
touch capability alone does not change Windows classification.

An explicit user agent is classified by that string alone and does not borrow
the current browser's platform or touch signals. Without explicit input, the
helpers return `false` during SSR when browser signals are unavailable. The
classification is synchronous, heuristic, and spoofable. It does not use
viewport dimensions and must not replace responsive CSS, feature detection, or
security controls. `getBrowserInfo().platform` remains the legacy broad
`desktop` or `mobile` grouping.

`isPhone` is the device-form-factor helper. The separate `isMobile` export is
the same function object as `isCNMobileNumber`; it validates an 11-digit
Chinese mobile-shaped number and does not read browser signals.

Both resolvers return only a machine-readable `value` and a human-readable
`label`. Theme values resolve to concrete `light` or `dark`; a stored `system`
preference retains the `System` label. Language labels come from
`Intl.DisplayNames` when available and may vary by runtime, otherwise the
canonical language tag is used. All four functions are SSR-safe and do not
apply preferences to the DOM.

## Events

| Function       | Purpose                                         | Runtime      | Notes                                                                                    |
| -------------- | ----------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------- |
| `cancelBubble` | Stop DOM event propagation                      | Browser-only | Calls `Event.stopPropagation()`.                                                         |
| `onEvent`      | Register a named Mazey callback                 | Browser-only | Mutates the global registry on `window`; duplicate callbacks are allowed.                |
| `addEvent`     | Deprecated alias of `onEvent`                   | Browser-only | Reference-identical compatibility alias; prefer `onEvent`.                                |
| `fireEvent`    | Invoke a snapshot of named callbacks            | Browser-only | Optional single params object; listener changes do not alter the current dispatch queue. |
| `removeEvent`  | Remove one callback or all callbacks for a name | Browser-only | Omitting `fn` deletes the entire named listener list.                                    |

## Debugging

| Export             | Purpose                                      | Runtime            | Notes                                                                                         |
| ------------------ | -------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------- |
| `genCustomConsole` | Create prefixed/configurable console methods | Node.js-compatible | Uses `console`, `Date`, and optional `Intl`; `isClosed` is deprecated in favor of `enabled`.  |
| `mazeyCon`         | Preconfigured `[Mazey]` console              | Node.js-compatible | Module-level constant created with `genCustomConsole`; hidden from generated API docs.        |
| `timeCon`          | Preconfigured dated Chinese-locale console   | Node.js-compatible | Module-level constant with date and object-stringification enabled; hidden from API docs.     |

## Performance

| Function         | Purpose                                              | Runtime           | Notes                                                                                                             |
| ---------------- | ---------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `getFCP`         | Resolve first-contentful-paint time                  | Browser-preferred | Returns `0` when unsupported; uses `PerformanceObserver` when available.                                          |
| `getFP`          | Resolve first-paint time                             | Browser-preferred | Returns `0` when unsupported; observer Promise waits for a matching entry.                                        |
| `getLCP`         | Resolve first observed largest-contentful-paint time | Browser-preferred | Returns `0` when unsupported and disconnects after a matching entry.                                              |
| `getFID`         | Resolve first-input delay                            | Browser-preferred | May wait until user input; returns `0` when unsupported or processing data is absent.                             |
| `getCLS`         | Sum one observed layout-shift batch                  | Browser-preferred | Returns `0` when unsupported; disconnects after the first observer callback.                                      |
| `getTTFB`        | Calculate response-start minus request-start         | Browser-preferred | Returns `0` when navigation timing is unavailable.                                                                |
| `getPerformance` | Collect navigation, paint, device, and network data  | Browser-preferred | Rejects when navigation/performance APIs are unavailable; waits for final load timing; optional camelCase output. |

## Calculation

| Function                | Purpose                                           | Runtime   | Notes                                                                                 |
| ----------------------- | ------------------------------------------------- | --------- | ------------------------------------------------------------------------------------- |
| `calculateAspectRatio`  | Reduce media dimensions to an exact aspect ratio  | Universal | Accepts positive safe integers; returns lowercase `WxH`; throws for invalid dimensions. |
| `calcContainImageSizeAndPosition` | Fit an image to a viewport width | Universal | Deprecated. Retained for compatibility with Mazey 1.4.39. Target width equals the viewport width; a shorter image is centered. A non-positive original width or a non-finite dimension returns zeros. |
| `calculateCAGR`         | Calculate an investment's annualized return       | Universal | Exact elapsed duration with a fixed 365-day year; throws for invalid dates, returns, or non-finite results. |
| `longestComSubstring`   | Return longest common contiguous substring length | Universal | Dynamic programming with O(n\*m) time and memory; empty input returns 0.              |
| `longestComSubsequence` | Return longest common subsequence length          | Universal | Dynamic programming with O(n\*m) time and memory; empty input returns 0.              |
| `randomBoolean`         | Return a probabilistic boolean using `Math.random` | Universal | Evaluates `Math.random() < rate`; does not clamp or provide cryptographic randomness. |

Use `calculateAspectRatio` for known image dimensions, video dimensions, media
aspect ratios, or layout metadata. It returns the mathematically exact reduced
ratio rather than an approximate common-ratio label:

```ts
calculateAspectRatio(width: number, height: number): string;

calculateAspectRatio(900, 1200); // "3x4"
calculateAspectRatio(900, 1600); // "9x16"
calculateAspectRatio(1920, 1080); // "16x9"
```

`calculateCAGR` is dependency-free and works in browsers and Node.js without
browser globals:

```ts
type InvestmentReturnRate = number | string;

calculateCAGR(
  startDate: MazeyDate,
  endDate: MazeyDate,
  totalReturnRate: InvestmentReturnRate
): number;
```

Runtime input type determines the return-rate convention. A number is a decimal
ratio, so `0.202` means `20.2%`. A string is a percentage value, so `"20.2%"`,
`"20.2"`, `"+20.2%"`, `"-15.5%"`, and scientific notation such as
`"2.02e1%"` are accepted and divided by 100. String parsing is strict and
rejects partial, empty, malformed, and non-finite values. The calculation uses
exact elapsed milliseconds and a fixed 365-day year. Invalid dates and return
types throw `TypeError`; non-increasing dates, total returns at or below `-1`,
and non-finite results throw `RangeError`.

## Compatibility and low-level exports

These names are exported by the flat package entry but are aliases or `@hidden` low-level APIs. Prefer the canonical API in new code unless compatibility requires the listed name.

| Function                      | Purpose                                 | Runtime            | Notes                                                                                     |
| ----------------------------- | --------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------- |
| `calLongestCommonSubstring`   | Compatibility alias                     | Universal          | Prefer `longestComSubstring`.                                                             |
| `calLongestCommonSubsequence` | Compatibility alias                     | Universal          | Prefer `longestComSubsequence`.                                                           |
| `isHit`                       | Deprecated compatibility alias          | Universal          | Prefer `randomBoolean`.                                                                   |
| `inRate`                      | Compatibility alias                     | Universal          | Prefer `randomBoolean`.                                                                   |
| `isUdfOrNul`                  | Deprecated compatibility alias          | Universal          | Prefer `isNullish`.                                                                       |
| `mNow`                        | Deprecated current-time wrapper         | Universal          | Prefer native `Date.now()`.                                                               |
| `deepCopyObject`              | Compatibility alias                     | Universal          | Prefer `deepCopy`.                                                                        |
| `camelCaseToKebabCase`        | Compatibility alias                     | Universal          | Prefer `convertCamelToKebab`.                                                             |
| `camelCase2Underscore` | Compatibility alias | Universal | Prefer `convertCamelToSnake`. |
| `convertCamelToUnder` | Deprecated direct alias | Universal | Prefer `convertCamelToSnake`; same function object and signature. |
| `convertUnderToCamel` | Deprecated direct alias | Universal | Prefer `convertSnakeToCamel`; same function object and signature. |
| `floatToPercent` | Deprecated direct alias | Universal | Prefer `formatPercentage`; same function object and signature. |
| `mTrim`                       | Trim leading and trailing whitespace    | Universal          | Hidden from docs; delegates to `String.prototype.trim`.                                   |
| `isJsonString`                | Compatibility alias                     | Universal          | Prefer `isJSONString`.                                                                    |
| `setSessionStorage`           | Compatibility alias                     | Browser-only       | Prefer `setSessionJSON`.                                                                  |
| `getSessionStorage`           | Compatibility alias                     | Browser-only       | Prefer `getSessionJSON`.                                                                  |
| `setLocalStorage`             | Compatibility alias                     | Browser-only       | Prefer `setLocalJSON`.                                                                    |
| `getLocalStorage`             | Compatibility alias                     | Browser-only       | Prefer `getLocalJSON`.                                                                    |
| `generateRndNum`              | Compatibility alias                     | Universal          | Prefer `genRndNumString`.                                                                 |
| `generateUniqueNum`           | Compatibility alias                     | Universal          | Prefer `genUniqueNumString`.                                                              |
| `doFn`                        | Compatibility alias                     | Universal          | Prefer `invokeFn`.                                                                        |
| `newLine`                     | Compatibility alias                     | Universal          | Prefer `convertToHtmlBreaks`.                                                             |
| `removeHtml`                  | Compatibility alias                     | Universal          | Prefer `removeHTML`.                                                                      |
| `clearHTML`                   | Compatibility alias                     | Universal          | Prefer `removeHTML`.                                                                      |
| `clearHtml`                   | Compatibility alias                     | Universal          | Prefer `removeHTML`.                                                                      |
| `unsanitize`                  | Compatibility alias                     | Universal          | Prefer `unescapeHTML`.                                                                 |
| `truncateZHString`            | Legacy truncation signature             | Universal          | Delegates to `truncateByWeightedLength` with boolean `hasDot`.                                         |
| `cutCHSString`                | Compatibility alias                     | Universal          | Prefer `truncateByWeightedLength` or `truncateZHString`.                                               |
| `zAxiosIsValidRes`            | Validate a legacy Axios-shaped response | Universal          | Hidden and schema-specific: status range plus `data.code`; do not use for unrelated APIs. |
| `getCurrentVersion`           | Return Mazey's hard-coded major marker  | Universal          | Hidden; currently returns `v4`; not the package version.                                  |
| `sleep`                       | Compatibility alias                     | Node.js-compatible | Prefer `waitTime`.                                                                        |
| `replaceHttp`                 | Compatibility alias                     | Universal          | Prefer `convertHttpToHttps`.                                                              |
| `setClass`                    | Compatibility alias                     | Browser-only       | Prefer `addClass`.                                                                        |
| `hide`                        | Deprecated compatibility alias          | Browser-only       | Prefer `hideElements`.                                                                    |
| `show`                        | Deprecated compatibility alias          | Browser-only       | Prefer `showElements`.                                                                    |
| `setImgWidHeiBySrc`           | Compatibility alias                     | Browser-only       | Prefer `setImgSizeBySrc`.                                                                 |
| `invokeEvent`                 | Compatibility alias                     | Browser-only       | Prefer `fireEvent`.                                                                       |
| `getDefineListeners`          | Access Mazey's global listener registry | Browser-only       | Hidden low-level API; mutates/returns `window.MAZEY_DEFINE_LISTENERS`.                    |
| `delCookie`                   | Compatibility deletion wrapper          | Browser-only       | Prefer `removeCookie`; return type is `void`.                                             |
| `isSupportedEntryType`        | Probe PerformanceObserver entry types   | Browser-preferred  | Hidden low-level API; safely returns false without `window`.                              |
| `getFriendlyInterval`         | Compatibility alias                     | Universal          | Prefer `getDateDifference`.                                                               |
| `friendlyInterval`            | Deprecated object-argument wrapper      | Universal          | Accepts `{ start, end, type }` and calls `getDateDifference`.                             |
| `getBrowserType`              | Deprecated direct alias                 | Browser-only       | Prefer `getBrowserInfo`; same function object and signature.                              |
| `trim`                        | Deprecated direct alias                 | Universal          | Prefer `mTrim`; same function object and signature.                                       |
| `getSearchQueryParam`         | Deprecated direct alias                 | Browser-only       | Prefer `getQueryParam`; same function object and signature.                               |
| `updateQueryStringParameter`  | Deprecated direct alias                 | Universal          | Prefer `updateQueryParam`; same function object and signature.                            |
| `addInlineStyle`              | Deprecated object-argument wrapper      | Browser-only       | Accepts `{ inlineStyle, id }` and calls `injectStyle`.                                    |
