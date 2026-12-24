import type {
  SingleValueUrlParams, URLChangeTrigger, URLChangeInfo,
  OnURLChangeOptions, URLChangeSubscriber, PatchedHistory,
} from "./typing";

function decodeQueryComponent(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch (e) {
    return value;
  }
}

function getQueryEntries(url: string): Array<[string, string]> {
  const hashIndex = url.indexOf("#");
  const withoutHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf("?");
  const isAbsoluteOrRelativeUrl = /^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(withoutHash) || withoutHash.charAt(0) === "/";
  const query = queryIndex === -1
    ? (isAbsoluteOrRelativeUrl ? "" : withoutHash)
    : withoutHash.slice(queryIndex + 1);

  if (!query) {
    return [];
  }

  return query.split("&").reduce<Array<[string, string]>>((entries, part) => {
    if (!part || part.indexOf("=") === -1) {
      return entries;
    }
    const separatorIndex = part.indexOf("=");
    entries.push([
      decodeQueryComponent(part.slice(0, separatorIndex)),
      decodeQueryComponent(part.slice(separatorIndex + 1)),
    ]);
    return entries;
  }, []);
}

function getQueryValues(url: string, param: string): string[] {
  return getQueryEntries(url)
    .filter(([ key ]) => key === param)
    .map(([ , value ]) => value);
}

/**
 * Canonical identity fields returned by {@link parseGitHubRepository}.
 *
 * @category URL
 */
export interface GitHubRepositoryDetails {
  owner: string;
  name: string;
  slug: string;
  url: string;
}

const githubOwnerPattern = /^(?=.{1,39}$)(?!.*--)[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
const githubRepositoryPattern = /^(?=.{1,100}$)(?!\.{1,2}$)[A-Za-z0-9_.-]+$/;

function invalidGitHubRepository(): Error {
  return new Error("The value does not identify one supported GitHub repository");
}

function hasAsciiControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code <= 31 || code === 127) {
      return true;
    }
  }
  return false;
}

function createGitHubRepositoryDetails(owner: string, rawName: string): GitHubRepositoryDetails {
  const name = rawName.replace(/\.git$/i, "");
  if (!githubOwnerPattern.test(owner) || !githubRepositoryPattern.test(name)) {
    throw invalidGitHubRepository();
  }

  const slug = `${owner}/${name}`;
  return {
    owner,
    name,
    slug,
    url: `https://github.com/${slug}`,
  };
}

/**
 * Parse a GitHub repository shorthand or transport URL.
 *
 * Accepted values include `owner/name`, `github:owner/name`, SCP-style SSH,
 * and `git`, `ssh`, `http`, or `https` GitHub URLs with an optional `git+`
 * prefix and terminal `.git` suffix. Owner and repository names intentionally
 * use a strict subset of GitHub's ASCII naming rules, including documented
 * length bounds, and percent-encoded input is rejected.
 *
 * Usage:
 *
 * ```javascript
 * import { parseGitHubRepository } from "mazey";
 *
 * const repository = parseGitHubRepository("git@github.com:acme/widget.git");
 * console.log(repository.slug, repository.url);
 * ```
 *
 * Output:
 *
 * ```text
 * acme/widget https://github.com/acme/widget
 * ```
 *
 * @param value A GitHub `owner/name` shorthand, SCP form, or supported Git URL.
 * @returns Canonical owner, repository name, slug, and HTTPS URL.
 * @throws TypeError when `value` is not a string.
 * @throws Error when the value is malformed or does not identify one GitHub repository.
 * @category URL
 */
export function parseGitHubRepository(value: string): GitHubRepositoryDetails {
  if (typeof value !== "string") {
    throw new TypeError("value must be a string");
  }

  const input = value.trim();
  if (!input || /[%\\?#]/.test(input) || hasAsciiControlCharacter(input)) {
    throw invalidGitHubRepository();
  }

  const shorthand = input.match(/^(?:github:)?([^/:\s]+)\/([^/\s]+)$/i);
  if (shorthand) {
    return createGitHubRepositoryDetails(shorthand[1], shorthand[2]);
  }

  const scp = input.match(/^git@([^:\s]+):([^/\s]+)\/([^/\s]+)$/);
  if (scp && scp[1].toLowerCase() === "github.com") {
    return createGitHubRepositoryDetails(scp[2], scp[3]);
  }

  const normalizedUrl = input.replace(/^git\+(?=(?:git|ssh|https?):\/\/)/i, "");
  const authority = normalizedUrl.match(/^[a-z][a-z\d+.-]*:\/\/([^/?#]+)/i);
  if (!authority || /(^|\/)\.{1,2}(?:\/|$)/.test(normalizedUrl.slice(authority[0].length))) {
    throw invalidGitHubRepository();
  }

  const hostWithPort = authority[1].slice(authority[1].lastIndexOf("@") + 1);
  if (hostWithPort.indexOf(":") !== -1) {
    throw invalidGitHubRepository();
  }

  let repositoryUrl: URL;
  try {
    repositoryUrl = new URL(normalizedUrl);
  } catch (e) {
    throw invalidGitHubRepository();
  }

  const protocol = repositoryUrl.protocol.toLowerCase();
  const hostname = repositoryUrl.hostname.toLowerCase().replace(/^www\./, "");
  if (
    ![ "git:", "ssh:", "http:", "https:" ].includes(protocol) ||
    hostname !== "github.com" ||
    (repositoryUrl.username !== "" && repositoryUrl.username !== "git") ||
    repositoryUrl.password !== "" ||
    repositoryUrl.search !== "" ||
    repositoryUrl.hash !== ""
  ) {
    throw invalidGitHubRepository();
  }

  const pathMatch = repositoryUrl.pathname.match(/^\/([^/]+)\/([^/]+)\/?$/);
  if (!pathMatch) {
    throw invalidGitHubRepository();
  }
  return createGitHubRepositoryDetails(pathMatch[1], pathMatch[2]);
}

/**
 * Get the query param's value of the current Web URL(`location.search`).
 *
 * Usage:
 *
 * ```javascript
 * import { getQueryParam } from "mazey";
 *
 * // http://example.com/?t1=1&t2=2&t3=3&t4=4#2333
 * // ?t1=1&t2=2&t3=3&t4=4
 * const p1 = getQueryParam("t3");
 * const p2 = getQueryParam("t4");
 * console.log(p1, p2);
 * ```
 *
 * Output:
 *
 * ```text
 * 3 4
 * ```
 *
 * @param {string} param Query param.
 * @returns {string} value
 * @category URL
 */
export function getQueryParam(param: string): string {
  return getQueryValues(location.search, param)[0] || "";
}

/**
 * Deprecated alias of {@link getQueryParam}.
 *
 * @deprecated Use `getQueryParam` instead.
 * @category URL
 */
export const getSearchQueryParam = getQueryParam;

/**
 * Get the all query params of the current Web URL(`location.search`).
 *
 * Usage:
 *
 * ```javascript
 * import { getAllQueryParams } from "mazey";
 *
 * // http://example.com/?t1=1&t2=2&t3=3&t4=4#2333
 * // ?t1=1&t2=2&t3=3&t4=4
 * const ret = getAllQueryParams();
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * { t1: "1", t2: "2", t3: "3", t4: "4" }
 * ```
 *
 * @param {string} url Optional, The URL string.
 * @returns {object} The query params object.
 * @category URL
 */
export function getAllQueryParams(url: string = ""): SingleValueUrlParams {
  if (url === "") {
    url = location.search;
  }
  const result: SingleValueUrlParams = {};
  getQueryEntries(url).forEach(([ key, value ]) => {
    if (!Object.hasOwn(result, key)) {
      Object.defineProperty(result, key, {
        configurable: true,
        enumerable: true,
        value,
        writable: true,
      });
    }
  });
  return result;
}

/**
 * Returns the value of the specified query parameter in the input URL.
 *
 * Usage:
 *
 * ```javascript
 * import { getUrlParam } from "mazey";
 *
 * const p1 = getUrlParam("http://example.com/?t1=1&t2=2&t3=3&t4=4", "t3");
 * const p2 = getUrlParam("http://example.com/?t1=1&t2=2&t3=3&t4=4", "t4");
 * console.log(p1, p2);
 * ```
 *
 * Output:
 *
 * ```text
 * 3 4
 * ```
 *
 * @param {string} url The URL string.
 * @param {string} param The query parameter to retrieve the value for.
 * @param {object} options The options object.
 * @param {boolean} options.returnArray Whether to return an array of values for the specified query parameter. Default is false.
 * @returns {string|string[]} The value of the specified query parameter, or an empty string if the parameter is not found.
 * @category URL
 */
export function getUrlParam(url: string, param: string, options: { returnArray?: boolean } = {}): string | string[] | null {
  const res = getQueryValues(url, param);
  if (options.returnArray) {
    return res;
  } else {
    if (res.length) {
      return res[ 0 ];
    } else {
      return null;
    }
  }
}

/**
 * Update the query param's value of the input URL.
 *
 * Usage:
 *
 * ```javascript
 * import { updateQueryParam } from "mazey";
 *
 * const ret1 = updateQueryParam("http://example.com/?t1=1&t2=2&t3=3&t4=4", "t3", "three");
 * const ret2 = updateQueryParam("http://example.com/?t1=1&t2=2&t3=3&t4=4", "t4", "four");
 * console.log(ret1);
 * console.log(ret2);
 * ```
 *
 * Output:
 *
 * ```text
 * http://example.com/?t1=1&t2=2&t3=three&t4=4
 * http://example.com/?t1=1&t2=2&t3=3&t4=four
 * ```
 *
 * @param {string} url URL string.
 * @param {string} param Query param.
 * @param {string} value Param's value.
 * @returns {string} URL.
 * @category URL
 */
export function updateQueryParam(url: string, param: string, value: string): string {
  const hashIndex = url.indexOf("#");
  const hash = hashIndex === -1 ? "" : url.slice(hashIndex);
  const withoutHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf("?");
  const base = queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : withoutHash.slice(queryIndex + 1);
  const encodedParam = encodeURIComponent(param);
  const encodedValue = encodeURIComponent(value);
  let replaced = false;
  const parts = query ? query.split("&").filter(Boolean) : [];
  const updatedParts = parts.reduce<string[]>((result, part) => {
    const separatorIndex = part.indexOf("=");
    const key = separatorIndex === -1 ? part : part.slice(0, separatorIndex);
    if (decodeQueryComponent(key) === param) {
      if (!replaced) {
        result.push(`${encodedParam}=${encodedValue}`);
        replaced = true;
      }
    } else {
      result.push(part);
    }
    return result;
  }, []);

  if (!replaced) {
    updatedParts.push(`${encodedParam}=${encodedValue}`);
  }
  return `${base}?${updatedParts.join("&")}${hash}`;
}

/**
 * Deprecated alias of {@link updateQueryParam}.
 *
 * @deprecated Use `updateQueryParam` instead.
 * @category URL
 */
export const updateQueryStringParameter = updateQueryParam;

/**
 * Get the hash query param's value of the current Web URL(`location.hash`).
 *
 * Usage:
 *
 * ```javascript
 * import { getHashQueryParam } from "mazey";
 *
 * // http://example.com/?#2333?t1=1&t2=2&t3=3&t4=4
 * // #2333?t1=1&t2=2&t3=3&t4=4
 * const p1 = getHashQueryParam("t3");
 * const p2 = getHashQueryParam("t4");
 * console.log(p1, p2);
 * ```
 *
 * Output:
 *
 * ```text
 * 3 4
 * ```
 *
 * @param {string} param Query param.
 * @returns {string} value
 * @category URL
 */
export function getHashQueryParam(param: string): string {
  const hashs = location.hash.split("?");
  if (hashs.length === 1) {
    return "";
  }
  return getQueryValues(`?${hashs.slice(1).join("?")}`, param)[0] || "";
}

/**
 * Get the domain of URL, and other params.
 *
 * Usage:
 *
 * ```javascript
 * import { getDomain } from "mazey";
 *
 * const ret1 = getDomain("http://example.com/?t1=1&t2=2&t3=3&t4=4");
 * const ret2 = getDomain("http://example.com/test/thanks?t1=1&t2=2&t3=3&t4=4", ["hostname", "pathname"]);
 * const ret3 = getDomain("http://example.com:7890/test/thanks", ["hostname"]);
 * const ret4 = getDomain("http://example.com:7890/test/thanks", ["host"]); // With Port
 * const ret5 = getDomain("http://example.com:7890/test/thanks", ["origin"]);
 * const ret6 = getDomain("http://example.com:7890/test/thanks?id=1", ["origin", "pathname", "search"]);
 * console.log(ret1);
 * console.log(ret2);
 * console.log(ret3);
 * console.log(ret4);
 * console.log(ret5);
 * console.log(ret6);
 * ```
 *
 * Output:
 *
 * ```text
 * example.com
 * example.com/test/thanks
 * example.com
 * example.com:7890
 * http://example.com:7890
 * http://example.com:7890/test/thanks?id=1
 * ```
 *
 * @param {string} url
 * @param {array} rules Object.keys(location), ["href", "origin", "protocol", "host", "hostname", "port", "pathname", "search", "hash"], ["hostname", "pathname"] = "km.mazey.net/plugins/servlet/mobile"
 * @category URL
 */
export function getDomain(url: string, rules = [ "hostname" ]): string {
  try {
    const u = new URL(url, document.baseURI);
    return rules.reduce((ret, v) => {
      ret += u[v as keyof URL];
      return ret;
    }, "");
  } catch (e) {
    const aEl: HTMLAnchorElement = document.createElement("a");
    aEl.href = url;
    return rules.reduce((ret, v) => {
      ret += aEl[v as keyof HTMLAnchorElement];
      return ret;
    }, "");
  }
}

/**
 * Checks if the given string is a valid URL, including **scheme URLs**.
 *
 * Usage:
 *
 * ```javascript
 * import { isValidUrl } from "mazey";
 *
 * const ret1 = isValidUrl("https://www.example.com");
 * const ret2 = isValidUrl("http://example.com/path/exx/ss");
 * const ret3 = isValidUrl("https://www.example.com/?q=hello&age=24#world");
 * const ret4 = isValidUrl("http://www.example.com/#world?id=9");
 * const ret5 = isValidUrl("ftp://example.com");
 * console.log(ret1, ret2, ret3, ret4, ret5);
 * ```
 *
 * Output:
 *
 * ```text
 * true true true true true
 * ```
 *
 * @remarks
 * If you are specifically checking for HTTP/HTTPS URLs, it is recommended to use the `isValidHttpUrl` function instead.
 * The `isValidUrl` function matches all scheme URLs, including FTP and other non-HTTP schemes.
 *
 * @param url - The URL to check.
 * @returns Returns `true` if the given string is a valid URL, else `false`.
 * @category URL
 */
export function isValidUrl(url: string): boolean {
  const reg = /^[a-zA-Z0-9]+:\/\/[-a-zA-Z0-9@:%._+~#=]{1,256}\b([-a-zA-Z0-9\u4E00-\u9FA5\u3002\uff1b\uff0c\uff1a\u201c\u201d\uff08\uff09\u3001\uff1f\u300a\u300b()!@:%_+.~#?&//=]*)$/;
  return reg.test(url);
}

function isValidUrlPort(port?: string): boolean {
  return port === undefined || Number(port) <= 65535;
}

function isValidIpv4Address(address: string): boolean {
  const parts = address.split(".");
  return parts.length === 4 && parts.every(part => (
    /^\d{1,3}$/.test(part) &&
    (part.length === 1 || part.charAt(0) !== "0") &&
    Number(part) <= 255
  ));
}

function isValidIpv6Address(address: string): boolean {
  const compressedParts = address.split("::");
  if (compressedParts.length > 2) {
    return false;
  }

  const hasCompression = compressedParts.length === 2;
  let segments: string[] = [];
  compressedParts.forEach(part => {
    if (part) segments = segments.concat(part.split(":"));
  });
  let groupCount = 0;
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index];
    if (segment.indexOf(".") !== -1) {
      if (index !== segments.length - 1 || !isValidIpv4Address(segment)) {
        return false;
      }
      groupCount += 2;
    } else {
      if (!/^[0-9a-f]{1,4}$/i.test(segment)) {
        return false;
      }
      groupCount += 1;
    }
  }

  return hasCompression ? groupCount < 8 : groupCount === 8;
}

function isValidHttpHostname(hostname: string): boolean {
  const ipv6Match = hostname.match(/^\[([0-9a-f:.]+)\]$/i);
  if (ipv6Match) {
    return isValidIpv6Address(ipv6Match[1]);
  }
  if (hostname.charAt(hostname.length - 1) === ".") {
    hostname = hostname.slice(0, -1);
  }
  if (isValidIpv4Address(hostname)) {
    return true;
  }

  const labels = hostname.split(".");
  if (labels.length < 2 || labels.some(label => (
    !label ||
    !/^[a-z\d-]+$/i.test(label) ||
    label.charAt(0) === "-" ||
    label.charAt(label.length - 1) === "-"
  ))) {
    return false;
  }
  return !/^\d+$/.test(labels[labels.length - 1]);
}

function hasValidHttpUrlSyntax(url: string): boolean {
  const match = url.match(/^https?:\/\/([^/?#]+)(?:[/?#][^\s<>"`]*)?$/i);
  if (!match || match[1].indexOf("@") !== -1) {
    return false;
  }

  const authority = match[1];
  const ipv6Match = authority.match(/^\[([0-9a-f:.]+)\](?::(\d*))?$/i);
  if (ipv6Match) {
    return isValidIpv6Address(ipv6Match[1]) && isValidUrlPort(ipv6Match[2]);
  }

  const authorityMatch = authority.match(/^([^:]+)(?::(\d*))?$/);
  if (!authorityMatch || !isValidUrlPort(authorityMatch[2])) {
    return false;
  }
  return isValidHttpHostname(authorityMatch[1]);
}

/**
 * Check if the given string is a valid HTTP/HTTPS URL.
 *
 * Usage:
 *
 * ```javascript
 * import { isValidHttpUrl } from "mazey";
 *
 * const ret1 = isValidHttpUrl("https://www.example.com");
 * const ret2 = isValidHttpUrl("http://example.com/path/exx/ss");
 * const ret3 = isValidHttpUrl("https://www.example.com/?q=hello&age=24#world");
 * const ret4 = isValidHttpUrl("http://www.example.com/#world?id=9");
 * const ret5 = isValidHttpUrl("//example.com/a/b/c?q=1", { strict: false });
 * const ret6 = isValidHttpUrl("ftp://example.com");
 * console.log(ret1, ret2, ret3, ret4, ret5, ret6);
 * ```
 *
 * Output:
 *
 * ```text
 * true true true true true false
 * ```
 *
 * @param url
 * @param options.strict - If `true`, the function only matches standard HTTP/HTTPS URLs. Default is `true`. If `false`, the function also matches protocol-relative URLs, such as `//example.com`.
 * @returns {boolean} Return true if the given string is a valid HTTP/HTTPS URL.
 * @category URL
 */
export function isValidHttpUrl(url: string, options: { strict: boolean } = { strict: true }): boolean {
  if (typeof url !== "string" || !url || url.trim() !== url) {
    return false;
  }
  const isHttpUrl = /^https?:\/\/[^/\\]/i.test(url);
  const isProtocolRelative = /^\/\/[^/\\]/.test(url);
  if (!isHttpUrl && (options.strict || !isProtocolRelative)) {
    return false;
  }
  const normalizedUrl = isProtocolRelative ? `http:${url}` : url;
  if (!hasValidHttpUrlSyntax(normalizedUrl)) {
    return false;
  }
  try {
    const parsed = new URL(normalizedUrl);
    const isHttp = parsed.protocol === "http:" || parsed.protocol === "https:";
    return isHttp && isValidHttpHostname(parsed.hostname) && !parsed.username && !parsed.password;
  } catch (e) {
    return false;
  }
}

/**
 * Extract the extension from a URL or path after removing query and fragment text.
 *
 * This string-based helper does not inspect file contents or detect MIME types.
 * It retains everything after the first dot in the final slash-delimited
 * segment, so `archive.tar.gz` returns `tar.gz`. It does not parse URL authority:
 * an origin-only input such as `https://example.com` returns `com`.
 *
 * Usage:
 *
 * ```javascript
 * import { getURLPathExtension } from "mazey";
 *
 * const ret1 = getURLPathExtension("https://example.com/a/b/c.png");
 * const ret2 = getURLPathExtension("https://example.com/a/b/c.jpg");
 * const ret3 = getURLPathExtension("https://example.com/a/b/c.jpeg");
 * const ret4 = getURLPathExtension("/a/b/c.jpeg");
 * const ret5 = getURLPathExtension("https://example.com/a/b/c.v/a");
 * console.log(ret1, ret2, ret3, ret4, ret5);
 * ```
 *
 * Output:
 *
 * ```text
 * png jpg jpeg jpeg ""
 * ```
 *
 * @param url The URL or path to inspect.
 * @returns The extension without the leading dot, or an empty string when absent.
 * @category URL
 */
export function getURLPathExtension(url: string): boolean | string {
  let ret = "";
  if (typeof url != "string" || url == "") {
    return ret;
  }
  const path = url.split(/[?#]/, 1)[0];
  const type = /\.[^/]+$/.exec(path);
  if (!type) {
    return ret;
  }
  if (type[0].length > 1) {
    ret = type[0].substring(1);
  }
  return ret;
}

/**
 * Deprecated alias of {@link getURLPathExtension}.
 *
 * @deprecated Use `getURLPathExtension` instead.
 * @category URL
 */
export const getUrlFileType = getURLPathExtension;

/**
 * Retrieve a query parameter from a script URL in the browser.
 *
 * Usage:
 *
 * ```html
 * <script src="https://example.com/example.js?test=hello&name=mazey"></script>
 * ```
 *
 * ```javascript
 * import { getScriptQueryParam } from "mazey";
 *
 * const ret = getScriptQueryParam("test", "https://example.com/example.js");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * hello
 * ```
 *
 * @param param - The name of the query parameter to retrieve.
 * @param matchString - An optional substring to match in the script URL.
 *                      If not provided, defaults to matching the ".js" substring.
 * @returns The decoded value of the specified query parameter, or an empty string if no matching parameter is found.
 * @category URL
 */
export function getScriptQueryParam(param: string, matchString = ""): string {
  if (!matchString) {
    matchString = ".js";
  }
  const scriptTags = document.querySelectorAll("script[src]");
  for (let i = 0; i < scriptTags.length; i++) {
    const src = scriptTags[i].getAttribute("src");
    if (src && src.indexOf(matchString) !== -1) {
      const value = getQueryValues(src, param)[0];
      if (value !== undefined) {
        return value;
      }
    }
  }
  return "";
}

/**
 * Convert an object to a query string.
 *
 * Usage:
 *
 * ```javascript
 * import { convertObjectToQuery } from "mazey";
 *
 * const ret = convertObjectToQuery({ t1: "1", t2: "2", t3: "3", t4: "4" });
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * ?t1=1&t2=2&t3=3&t4=4
 * ```
 *
 * @param obj - The object to convert to a query string.
 * @returns The query string.
 * @category URL
 */
export function convertObjectToQuery(obj: { [key: string]: string }): string {
  if (obj && Object.keys(obj).length === 0) {
    return "";
  }
  return `?${Object.keys(obj)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(obj[key])}`)
    .join("&")}`;
}

/**
 * Convert an HTTP URL to an HTTPS URL.
 *
 * Usage:
 *
 * ```javascript
 * import { convertHttpToHttps } from "mazey";
 *
 * const ret = convertHttpToHttps("http://example.com");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * https://example.com
 * ```
 *
 * @param url - The HTTP URL to convert to HTTPS.
 * @returns The HTTPS URL.
 * @category URL
 */
export function convertHttpToHttps(url: string): string {
  return url.replace(/^http:/, "https:");
}

/**
 * Alias of `convertHttpToHttps`.
 *
 * @hidden
 */
export function replaceHttp(url: string): string {
  return convertHttpToHttps(url);
}

/**
 * Get the host of the URL.
 *
 * Usage:
 *
 * ```javascript
 * import { getUrlHost } from "mazey";
 *
 * const ret = getUrlHost("https://example.com/path/to/page");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * example.com
 * ```
 *
 * @param url - The URL to get the host from.
 * @returns The host of the URL.
 * @category URL
 */
export function getUrlHost(url: string): string {
  if (!isValidHttpUrl(url) && isValidHttpUrl(url, { strict: false }) && url.startsWith("//")) {
    url = "https:" + url;
  }
  try {
    return new URL(url).host;
  } catch (e) {
    return "";
  }
}

/**
 * Get the path of the URL.
 *
 * Usage:
 *
 * ```javascript
 * import { getUrlPath } from "mazey";
 *
 * const ret = getUrlPath("https://example.com/path/to/page");
 * console.log(ret);
 * ```
 *
 * Output:
 *
 * ```text
 * /path/to/page
 * ```
 *
 * @param url - The URL to get the path from.
 * @returns The path of the URL.
 * @category URL
 */
export function getUrlPath(url: string): string {
  if (!isValidHttpUrl(url) && isValidHttpUrl(url, { strict: false }) && url.startsWith("//")) {
    url = "https:" + url;
  }
  try {
    return new URL(url).pathname;
  } catch (e) {
    return "";
  }
}

/**
 * Listen to URL changes from:
 * - back/forward navigation
 * - hash changes
 * - history.pushState / history.replaceState
 *
 * @param callback - Called with current URL, previous URL, and trigger source.
 * @param options - { fireOnInit?: boolean } default true.
 * @returns unsubscribe function
 *
 * @category URL
 */
export function onURLChange(
  callback: (info: URLChangeInfo) => void,
  options: OnURLChangeOptions = {}
): () => void {
  const { fireOnInit = true } = options;
  const historyRef = history as PatchedHistory;

  let currentUrl = location.href;
  const listeners: Array<() => void> = [];

  const notify = (trigger: URLChangeTrigger) => {
    const newUrl = location.href;
    if (newUrl === currentUrl && trigger !== "load") {
      return;
    }

    const oldUrl = currentUrl;
    currentUrl = newUrl;

    callback({
      url: newUrl,
      oldUrl,
      trigger,
    });
  };

  // Browser events
  const onPopState = () => notify("popstate");
  const onHashChange = () => notify("hashchange");

  window.addEventListener("popstate", onPopState);
  window.addEventListener("hashchange", onHashChange);

  listeners.push(() => window.removeEventListener("popstate", onPopState));
  listeners.push(() => window.removeEventListener("hashchange", onHashChange));

  // Patch history methods globally once
  if (!historyRef.__mazeyUrlChangePatched__) {
    historyRef.__mazeyUrlChangePatched__ = true;
    historyRef.__mazeyUrlChangeSubscribers__ = new Set<URLChangeSubscriber>();

    historyRef.__mazeyRawPushState__ = history.pushState.bind(history);
    historyRef.__mazeyRawReplaceState__ = history.replaceState.bind(history);

    history.pushState = function (...args: Parameters<History["pushState"]>): void {
      historyRef.__mazeyRawPushState__!(...args);
      historyRef.__mazeyUrlChangeSubscribers__!.forEach((fn) => fn("pushState"));
    };

    history.replaceState = function (...args: Parameters<History["replaceState"]>): void {
      historyRef.__mazeyRawReplaceState__!(...args);
      historyRef.__mazeyUrlChangeSubscribers__!.forEach((fn) => fn("replaceState"));
    };
  }

  const historySubscriber: URLChangeSubscriber = (trigger) => notify(trigger);
  historyRef.__mazeyUrlChangeSubscribers__!.add(historySubscriber);
  listeners.push(() => historyRef.__mazeyUrlChangeSubscribers__!.delete(historySubscriber));

  if (fireOnInit) {
    notify("load");
  }

  // unsubscribe
  return () => {
    listeners.forEach((off) => off());
  };
}
