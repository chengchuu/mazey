/** @jest-environment node */
/* eslint-env jest, node */

import pkg from "../package.json";
import projectConfig from "../project.config";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import vm from "node:vm";
import {
  createManifest,
  fingerprintPages,
  normalizeHeadingOrder,
  renderServiceWorker,
  transformApiHtml,
} from "../scripts/build-pages";
import {
  packageDetails,
  repositoryDetails,
} from "../scripts/project-config-utils";
import { parseHtmlAttributes } from "../scripts/html-attributes";
import { findTag, manifestMetadataFailures } from "../scripts/validate-pwa";
import {
  attribute,
  hasNavigationToggle,
  jsonLdBlocks,
  localFragmentError,
  localFragmentErrors,
} from "../scripts/validate-seo";

const typeDocHtml = `<!doctype html><html><head><title>mazey</title></head><body><header><div class="tsd-toolbar-contents container"><a href="index.html" class="title">mazey</a><button id="tsd-search-trigger" class="tsd-widget" aria-label="Search"></button><dialog id="tsd-search" aria-label="Search"><input role="combobox" id="tsd-search-input" aria-controls="tsd-search-results"><ul role="listbox" id="tsd-search-results"></ul></dialog></div></header><div class="tsd-page-title"><h2>mazey</h2></div><main><p>Public API documentation content.</p></main></body></html>`;

test("HTML helpers parse production-minified unquoted attributes", () => {
  const html = `<!doctype html><html lang=en data-bs-theme=light><head><meta name=description content="Mazey utilities"><link rel=canonical href=https://chengchuu.github.io/mazey/ ><link rel=manifest href=/mazey/manifest.webmanifest><script type=application/ld+json>{"url":"https://chengchuu.github.io/mazey/"}</script></head><body><button aria-expanded=false data-nav-toggle>Menu</button></body></html>`;

  expect(
    parseHtmlAttributes("<html lang=en data-bs-theme=light>")
  ).toMatchObject({
    lang: "en",
    "data-bs-theme": "light",
  });
  expect(attribute(html, "meta", "name", "description").content).toBe(
    "Mazey utilities"
  );
  expect(attribute(html, "link", "rel", "canonical").href).toBe(
    "https://chengchuu.github.io/mazey/"
  );
  expect(findTag(html, "link", "rel", "manifest").href).toBe(
    "/mazey/manifest.webmanifest"
  );
  expect(jsonLdBlocks(html)).toEqual([
    '{"url":"https://chengchuu.github.io/mazey/"}',
  ]);
  expect(hasNavigationToggle(html)).toBe(true);
});

test("project configuration derives deployment identity from package metadata", () => {
  expect(pkg.private).not.toBe(true);
  expect(pkg.scripts.prepublishOnly).toBeUndefined();
  expect(projectConfig.package).toMatchObject({
    name: pkg.name,
    version: pkg.version,
    installCommand: `npm install ${pkg.name}`,
  });
  expect(projectConfig.site).toMatchObject({
    url: pkg.homepage,
    basePath: "/mazey/",
  });
  expect(projectConfig.pwa.serviceWorkerUrl).toBe("/mazey/service-worker.js");
  expect(projectConfig.pwa).toMatchObject({
    name: projectConfig.brand.displayName,
    shortName: projectConfig.brand.shortName,
  });
  expect(projectConfig.site.theme.storageKey).toBe("mazey-theme");
  expect(projectConfig.urls.cdn).toBe(
    "https://cdn.jsdelivr.net/npm/mazey@latest/lib/mazey.min.js"
  );
});

test("README CDN examples track the latest npm release", () => {
  const expected = "https://cdn.jsdelivr.net/npm/mazey@latest/lib/mazey.min.js";
  for (const file of ["README.md", "README.zh-CN.md"]) {
    const readme = fs.readFileSync(path.join(process.cwd(), file), "utf8");
    expect(readme).toContain(expected);
    expect(readme).not.toMatch(
      /cdn\.jsdelivr\.net\/npm\/mazey@(?!latest\/)[^/]+\/lib\/mazey\.min\.js/
    );
  }

  const homepage = fs.readFileSync(
    path.join(process.cwd(), "site", "index.html"),
    "utf8"
  );
  expect(homepage).toContain("<%= CDN_URL %>");
  expect(homepage).not.toContain("Pin an exact version");
});

test("site fragment labels and targets stay aligned", () => {
  const home = fs.readFileSync(
    path.join(process.cwd(), "site", "index.html"),
    "utf8"
  );
  const playground = fs.readFileSync(
    path.join(process.cwd(), "examples", "index.html"),
    "utf8"
  );

  expect(home).toContain('href="#install">Install</a>');
  expect(home).toContain('id="install"');
  expect(home).toContain('<h2 id="install-title">Install</h2>');
  expect(home).toContain('href="#usage">Usage</a>');
  expect(home).toContain('id="usage"');
  expect(home).toContain('<h2 id="usage-title">Usage</h2>');
  expect(playground).toContain('href="../#install">Install</a>');
  expect(playground).toContain('href="../#usage">Usage</a>');
  expect(home).not.toContain("#installation");
  expect(playground).not.toContain("#installation");
});

test("generated cross-page fragments require a real target ID", () => {
  const rootDir = fs.mkdtempSync(path.join(tmpdir(), "mazey-fragments-"));
  const homeFile = path.join(rootDir, "index.html");
  const playgroundFile = path.join(rootDir, "playground", "index.html");

  try {
    fs.mkdirSync(path.dirname(playgroundFile), { recursive: true });
    fs.writeFileSync(homeFile, '<section id="install"></section>');
    fs.writeFileSync(playgroundFile, "<main></main>");

    expect(
      localFragmentError(playgroundFile, "../#install", rootDir)
    ).toBeNull();
    expect(localFragmentError(playgroundFile, "../#missing", rootDir)).toBe(
      "fragment target #missing is missing for ../#missing"
    );

    expect(
      localFragmentErrors(
        playgroundFile,
        '<a href="../#install">Install</a><a href="#">Menu</a>',
        rootDir
      )
    ).toEqual([]);
    expect(
      localFragmentErrors(
        playgroundFile,
        '<a href="../#missing">Missing</a>',
        rootDir
      )
    ).toEqual(["fragment target #missing is missing for ../#missing"]);

    fs.writeFileSync(homeFile, '<section data-id="install"></section>');
    expect(localFragmentError(playgroundFile, "../#install", rootDir)).toBe(
      "fragment target #install is missing for ../#install"
    );

    fs.writeFileSync(
      homeFile,
      "<script>const sample = '<section id=\"install\"></section>';</script>"
    );
    expect(localFragmentError(playgroundFile, "../#install", rootDir)).toBe(
      "fragment target #install is missing for ../#install"
    );
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test("Pages CI builds package outputs before running Jest normally", () => {
  const workflow = fs.readFileSync(
    path.join(process.cwd(), ".github", "workflows", "pages.yml"),
    "utf8"
  );
  const build = workflow.indexOf("run: npm run build");
  const test = workflow.indexOf("run: npm test");

  expect(build).toBeGreaterThan(-1);
  expect(test).toBeGreaterThan(build);
  expect(workflow).not.toContain("--runInBand");
});

test.each([
  "github:example/library",
  "example/library",
  "git@github.com:example/library.git",
  "git+https://github.com/example/library.git",
])("normalizes GitHub repository metadata from %s", (repository) => {
  expect(repositoryDetails(repository)).toEqual({
    name: "library",
    owner: "example",
    slug: "example/library",
    url: "https://github.com/example/library",
  });
});

test("package identity supports scoped package names", () => {
  expect(packageDetails({ name: "@example/library" })).toMatchObject({
    bundleBaseName: "library",
    iifeGlobal: "library",
    installCommand: "npm install @example/library",
  });
});

test("API transformation is complete, idempotent, and promotes a page h1", () => {
  const transformed = transformApiHtml(typeDocHtml, "modules.html");
  const theme = projectConfig.site.theme;
  expect(transformApiHtml(transformed, "modules.html")).toBe(transformed);
  expect(transformed).toContain(
    `rel="canonical" href="${projectConfig.site.pages.api.url}modules.html"`
  );
  expect(transformed).toContain('href="../assets/api.css"');
  expect(transformed).toContain('src="../assets/api.js"');
  expect(transformed).toContain(
    `<meta name="theme-color" content="${theme.colorPrimary}" data-theme-color data-theme-color-light="${theme.colorLight}" data-theme-color-dark="${theme.colorDark}"/>`
  );
  expect(transformed).toContain("data-pwa-status");
  expect(transformed).not.toContain("data-pwa-update");
  expect(transformed.match(/<h1\b/g)).toHaveLength(1);
});

test("API transformation removes an update notice from prior output", () => {
  const marker = projectConfig.site.markerPrefix;
  const priorOutput = transformApiHtml(typeDocHtml, "index.html").replace(
    "</body>",
    `<!-- ${marker}-pwa-ui:start --><aside data-pwa-update><button data-pwa-update-now>Update now</button></aside><!-- ${marker}-pwa-ui:end --></body>`
  );

  const cleaned = transformApiHtml(priorOutput, "index.html");
  expect(cleaned).toBe(transformApiHtml(typeDocHtml, "index.html"));
  expect(transformApiHtml(cleaned, "index.html")).toBe(cleaned);
});

test("website templates keep installation feedback without update controls", () => {
  for (const file of ["site/index.html", "examples/index.html"]) {
    const html = fs.readFileSync(path.join(process.cwd(), file), "utf8");
    expect(html).toContain("data-pwa-install");
    expect(html).toContain("data-pwa-status");
    expect(html).not.toContain("data-pwa-update");
  }
});

test("site navbar uses the same mode background as browser chrome", () => {
  const siteCss = fs.readFileSync(
    path.join(process.cwd(), "site", "site.css"),
    "utf8"
  );

  expect(siteCss).toMatch(
    /\.site-header\s*{[^}]*background:\s*var\(--mz-bg\);[^}]*}/
  );
});

test("playground primary section uses compact vertical spacing", () => {
  const playground = fs.readFileSync(
    path.join(process.cwd(), "examples", "index.html"),
    "utf8"
  );
  const siteCss = fs.readFileSync(
    path.join(process.cwd(), "site", "site.css"),
    "utf8"
  );

  expect(playground).toContain('class="section-band section-band--compact"');
  expect(siteCss).toMatch(
    /\.section-band--compact\s*{[^}]*padding:\s*3\.5rem 0;[^}]*}/
  );
  expect(siteCss).toMatch(
    /@media \(max-width: 575\.98px\)\s*{[\s\S]*?\.section-band--compact\s*{[^}]*padding:\s*2rem 0;[^}]*}/
  );
});

test("playground layout fills the dynamic viewport above the footer", () => {
  const playground = fs.readFileSync(
    path.join(process.cwd(), "examples", "index.html"),
    "utf8"
  );
  const siteCss = fs.readFileSync(
    path.join(process.cwd(), "site", "site.css"),
    "utf8"
  );

  expect(playground).toContain(
    '<body class="playground-page d-flex flex-column">'
  );
  expect(playground).toContain(
    '<main id="main-content" class="d-flex flex-column flex-grow-1">'
  );
  expect(playground).toContain(
    'class="section-band section-band--muted flex-grow-1"'
  );
  expect(siteCss).toMatch(
    /\.playground-page\s*{[^}]*min-height:\s*100dvh;[^}]*}/
  );
});

test("API toolbar preserves TypeDoc's search dialog", () => {
  const transformed = transformApiHtml(typeDocHtml, "index.html");
  const apiCss = fs.readFileSync(
    path.join(process.cwd(), "site", "api.css"),
    "utf8"
  );

  expect(transformed).toContain('id="tsd-search-trigger"');
  expect(transformed).toContain('<dialog id="tsd-search"');
  expect(transformed).toContain('id="tsd-search-input"');
  expect(transformed).toContain('id="tsd-search-results"');
  expect(apiCss).toMatch(
    /@media \(max-width: 600px\)\s*{[\s\S]*?\.tsd-toolbar-contents > a\.title\s*{[^}]*display:\s*none;[^}]*}/
  );
  expect(apiCss).not.toContain(
    ".tsd-page-toolbar .tsd-toolbar-contents > #tsd-search"
  );
});

test("API theme controls use readable native option colors", () => {
  const apiCss = fs.readFileSync(
    path.join(process.cwd(), "site", "api.css"),
    "utf8"
  );

  expect(apiCss).toMatch(
    /\.site-project-links select,\s*\.tsd-theme-toggle select\s*{[^}]*color-scheme:\s*var\(--color-scheme\);[^}]*background-color:\s*var\(--color-background-secondary\);[^}]*}/
  );
  expect(apiCss).toMatch(
    /\.site-project-links select option,\s*\.tsd-theme-toggle select option\s*{[^}]*color:\s*var\(--color-text\);[^}]*background-color:\s*var\(--color-background-secondary\);[^}]*}/
  );
});

test("API index uses the TypeDoc page title as its primary heading", () => {
  const transformed = transformApiHtml(
    typeDocHtml.replace("<main><p>", "<main><h1>Mazey</h1><p>"),
    "index.html"
  );
  const headings = [...transformed.matchAll(/<h([1-6])\b/g)].map(
    (match) => match[1]
  );

  expect(headings[0]).toBe("1");
  expect(headings.filter((level) => level === "1")).toHaveLength(1);
  expect(transformed).toContain("<h2>Mazey</h2>");
});

test("API function pages retain one primary heading", () => {
  const transformed = transformApiHtml(
    `<!doctype html><html><head><title>addClass | mazey API Reference</title></head><body><header><div class="tsd-toolbar-contents container"></div></header><div class="tsd-page-title"><ul><li>mazey</li></ul><h1>Function addClass</h1></div><main><h2>Parameters</h2><h3>Returns</h3></main></body></html>`,
    "functions/addClass.html"
  );
  const headings = [...transformed.matchAll(/<h([1-6])\b/g)].map(
    (match) => match[1]
  );

  expect(headings.slice(0, 3)).toEqual(["1", "2", "3"]);
  expect(headings.filter((level) => level === "1")).toHaveLength(1);
});

test("API theme bootstrap rejects corrupted stored preferences", () => {
  const transformed = transformApiHtml(typeDocHtml, "index.html");
  const initializer = [...transformed.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1])
    .find((script) => script.includes("tsd-theme"));
  const values = new Map([["mazey-theme", "corrupted"]]);
  const theme = projectConfig.site.theme;
  const meta = {
    content: theme.colorPrimary,
    dataset: {
      themeColorDark: theme.colorDark,
      themeColorLight: theme.colorLight,
    },
  };
  const documentElement = { dataset: {}, style: {} };

  vm.runInNewContext(initializer, {
    document: {
      documentElement,
      querySelector: () => meta,
    },
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
    matchMedia: () => ({ matches: false }),
  });

  expect(documentElement.dataset.bsTheme).toBe("light");
  expect(values.get("tsd-theme")).toBe("os");
});

test("API theme bootstrap applies a valid URL override before rendering", () => {
  const transformed = transformApiHtml(typeDocHtml, "index.html");
  const initializer = [...transformed.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1])
    .find((script) => script.includes("tsd-theme"));
  const values = new Map();
  const theme = projectConfig.site.theme;
  const meta = {
    content: theme.colorPrimary,
    dataset: {
      themeColorDark: theme.colorDark,
      themeColorLight: theme.colorLight,
    },
  };
  const documentElement = { dataset: {}, style: {} };

  vm.runInNewContext(initializer, {
    URL,
    location: { href: "https://example.com/api/?theme=dark" },
    document: {
      documentElement,
      querySelector: () => meta,
    },
    localStorage: {
      getItem: () => {
        throw new DOMException("Storage unavailable", "SecurityError");
      },
      setItem: (key, value) => values.set(key, value),
    },
    matchMedia: () => ({ matches: false }),
  });

  expect(documentElement.dataset.bsTheme).toBe("dark");
  expect(meta.content).toBe(theme.colorDark);
  expect(values.get("tsd-theme")).toBe("dark");
});

test("heading normalization prevents skipped levels", () => {
  expect(
    normalizeHeadingOrder(
      "<main><h1>Entry</h1><h4>Signature</h4><h6>Returns</h6></main>"
    )
  ).toBe("<main><h1>Entry</h1><h2>Signature</h2><h3>Returns</h3></main>");
});

test("manifest and service worker stay scoped to the Pages base path", () => {
  const manifest = createManifest();
  expect(manifest).toMatchObject({
    id: "/mazey/",
    start_url: "/mazey/",
    scope: "/mazey/",
  });
  expect(manifest.icons).toHaveLength(3);

  const worker = renderServiceWorker(
    'const base = "__PWA_PROJECT_BASE__"; const prefix = "__PWA_CACHE_PREFIX__"; const version = "__PWA_CACHE_VERSION__"; const shellAssets = JSON.parse("__PWA_SHELL_ASSETS__");',
    "test-version",
    ["/mazey/api/assets/main.js"]
  );
  expect(worker).toContain('const base = "/mazey/"');
  expect(worker).toContain("test-version");
  expect(worker).toContain("/mazey/api/assets/main.js");
  expect(worker).not.toMatch(/__PWA_[A-Z_]+__/);
});

test("Pages fingerprint changes when the service worker source changes", () => {
  const directory = fs.mkdtempSync(path.join(tmpdir(), "mazey-pages-"));
  try {
    fs.writeFileSync(path.join(directory, "index.html"), "same page");
    const first = fingerprintPages(directory, [
      { name: "site/service-worker.js", contents: "worker version one" },
    ]);
    const second = fingerprintPages(directory, [
      { name: "site/service-worker.js", contents: "worker version two" },
    ]);

    expect(second).not.toBe(first);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("manifest validation rejects malformed metadata", () => {
  expect(
    manifestMetadataFailures({
      ...createManifest(),
      short_name: " ",
      display: "native-window",
      theme_color: "purple",
      background_color: "#fff",
    })
  ).toEqual(
    expect.arrayContaining([
      "Manifest short_name must be a non-empty string",
      "Manifest display mode is invalid: native-window",
      "Manifest theme_color must be a six-digit hex color",
      "Manifest background_color must be a six-digit hex color",
    ])
  );
});
