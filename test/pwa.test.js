/** @jest-environment jsdom */
/* eslint-env browser, jest */

import { jest } from "@jest/globals";
import projectConfig from "../project.config";
import {
  initializeInstallExperience,
  registerSiteServiceWorker,
} from "../site/pwa";

const appName = projectConfig.brand.displayName;

function renderPwaControls() {
  document.body.innerHTML = `
    <section data-pwa-install-help>
      <span data-pwa-install-container hidden>
        <button type="button" data-pwa-install hidden>Install app</button>
      </span>
    </section>
    <p data-pwa-status></p>
  `;
}

test.each([true, false])(
  "intercepts installation only with a visible replacement control (button: %s)",
  (hasButton) => {
    renderPwaControls();
    const button = document.querySelector("[data-pwa-install]");
    if (!hasButton) button.remove();
    const windowRef = Object.assign(new EventTarget(), {
      matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    });
    const cleanup = initializeInstallExperience(
      document,
      windowRef,
      navigator,
      appName
    );
    const event = new Event("beforeinstallprompt", { cancelable: true });
    windowRef.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(hasButton);
    if (hasButton) expect(button.hidden).toBe(false);
    cleanup();
  }
);

test("iOS standalone mode still hides install help without a usable media query", () => {
  renderPwaControls();
  const windowRef = Object.assign(new EventTarget(), {
    matchMedia() {
      throw new Error("blocked");
    },
  });
  const cleanup = initializeInstallExperience(
    document,
    windowRef,
    { standalone: true },
    appName
  );
  expect(document.querySelector("[data-pwa-install-help]").hidden).toBe(true);
  cleanup();
});

test("a new install prompt is actionable after leaving standalone mode", () => {
  renderPwaControls();
  const media = Object.assign(new EventTarget(), { matches: true });
  const windowRef = Object.assign(new EventTarget(), {
    matchMedia: () => media,
  });
  const cleanup = initializeInstallExperience(
    document,
    windowRef,
    navigator,
    appName
  );
  const help = document.querySelector("[data-pwa-install-help]");
  expect(help.hidden).toBe(true);
  media.matches = false;
  media.dispatchEvent(new Event("change"));
  const event = new Event("beforeinstallprompt", { cancelable: true });
  windowRef.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(
    document.querySelector("[data-pwa-install]").closest("[hidden]")
  ).toBeNull();
  cleanup();
});

test("a blocked standalone flag does not abort install setup", () => {
  renderPwaControls();
  const windowRef = new EventTarget();
  const navigatorRef = {
    get standalone() {
      throw new Error("blocked");
    },
  };
  const cleanup = initializeInstallExperience(
    document,
    windowRef,
    navigatorRef,
    appName
  );
  const event = new Event("beforeinstallprompt", { cancelable: true });
  windowRef.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  cleanup();
});

test("install state changes use standard MediaQueryList listeners", () => {
  renderPwaControls();
  const media = {
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  };
  const windowRef = Object.assign(new EventTarget(), {
    matchMedia: () => media,
  });
  const cleanup = initializeInstallExperience(
    document,
    windowRef,
    navigator,
    appName
  );

  expect(media.addEventListener).toHaveBeenCalledTimes(1);
  cleanup();
  expect(media.removeEventListener).toHaveBeenCalledTimes(1);
});

test("service worker registration uses the configured URL and scope", async () => {
  renderPwaControls();
  const waiting = { postMessage: jest.fn() };
  const registration = Object.assign(new EventTarget(), {
    installing: null,
    waiting,
  });
  const registrationListener = jest.spyOn(registration, "addEventListener");
  const serviceWorker = Object.assign(new EventTarget(), {
    controller: {},
    register: jest.fn().mockResolvedValue(registration),
  });
  const serviceWorkerListener = jest.spyOn(serviceWorker, "addEventListener");
  const reload = jest.fn();
  const location = {
    hostname: "chengchuu.github.io",
    pathname: projectConfig.site.basePath,
    protocol: "https:",
    reload,
  };

  await registerSiteServiceWorker(
    {
      appName,
      enabled: true,
      scope: projectConfig.site.basePath,
      serviceWorkerUrl: projectConfig.pwa.serviceWorkerUrl,
    },
    { location },
    { serviceWorker }
  );

  expect(serviceWorker.register).toHaveBeenCalledWith(
    projectConfig.pwa.serviceWorkerUrl,
    { scope: projectConfig.site.basePath }
  );
  expect(registrationListener).not.toHaveBeenCalled();
  expect(serviceWorkerListener).not.toHaveBeenCalled();
  serviceWorker.dispatchEvent(new Event("controllerchange"));
  expect(waiting.postMessage).not.toHaveBeenCalled();
  expect(reload).not.toHaveBeenCalled();
  expect(document.querySelector("[data-pwa-status]").textContent).toBe("");
});
