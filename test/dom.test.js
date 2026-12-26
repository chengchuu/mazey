/**
 * @jest-environment jsdom
 */
/* eslint-disable no-undef */
import {
  genStyleString, getDomain, getBrowserInfo,
  setClass, setImgSizeBySrc, addClass,
  newLine, hasClass, removeClass, addStyle, addInlineStyle, injectStyle,
  renderTable, resetForm, customScrollBarForTransformEle,
  extractElementText, getPageMeta, hide, hideElements, isValidCssSelector,
  resolveElementTarget, show, showElements,
} from "../lib/index.esm";

test("newLine: Transfer 'a\nb\nc' to 'a<br />b<br />c'?", () => {
  expect(newLine("a\nb\nc")).toBe("a<br />b<br />c");
});

test("newLine: Transfer 'a\n\nbc' to 'a<br /><br />bc'?", () => {
  expect(newLine("a\n\nbc")).toBe("a<br /><br />bc");
});

test("Can get Domain's params correctly? 'http://example.com/test'?", async () => {
  const res = await getDomain("http://example.com/test/thanks?t1=1&t2=2&t3=3&t4=4", [ "hostname", "pathname" ]); // example.com/test/thanks
  expect(res).toBe("example.com/test/thanks");
});

// Simulate the async.
function wasteTime (ms) {
  return new Promise(resolve => setTimeout(() => {
    resolve(ms);
  }, ms));
}

test("Can run async test?", async () => {
  const res = await wasteTime(1000);
  expect(res).toBe(1000);
});

test("Can get browser info correctly?", () => {
  const res = getBrowserInfo();
  expect(res).toHaveProperty("engine");
  expect(res).toHaveProperty("engineVs");
  expect(res).toHaveProperty("platform");
  expect(res).toHaveProperty("supporter");
  expect(res).toHaveProperty("supporterVs");
  expect(res).toHaveProperty("system");
  expect(res).toHaveProperty("systemVs");
});

describe("genStyleString", () => {
  it("should generate the correct style string for a class selector and one style property", () => {
    const selector = ".a";
    const styleArray = [ "color:red" ];
    const expected = ".a{color:red;}";
    const result = genStyleString(selector, styleArray);
    expect(result).toEqual(expected);
  });

  it("should generate the correct style string for an ID selector and multiple style properties", () => {
    const selector = "#b";
    const styleArray = [ "color:red", "font-size:12px" ];
    const expected = "#b{color:red;font-size:12px;}";
    const result = genStyleString(selector, styleArray);
    expect(result).toEqual(expected);
  });

  it("should return an empty string if no style properties are provided", () => {
    const selector = ".c";
    const styleArray = [];
    const expected = ".c{}";
    const result = genStyleString(selector, styleArray);
    expect(result).toEqual(expected);
  });

  it("should handle selectors with multiple classes", () => {
    const selector = ".d.e.f";
    const styleArray = [ "color:blue", "font-weight:bold" ];
    const expected = ".d.e.f{color:blue;font-weight:bold;}";
    const result = genStyleString(selector, styleArray);
    expect(result).toEqual(expected);
  });
});

// Test case 1: Object has the specified class
test("Object has the specified class", () => {
  const obj = document.createElement("div");
  obj.className = "foo bar baz";
  const cls = "bar";
  expect(hasClass(obj, cls)).toBe(true);
});

// Test case 2: Object does not have the specified class
test("Object does not have the specified class", () => {
  const obj = document.createElement("div");
  obj.className = "foo baz";
  const cls = "bar";
  expect(hasClass(obj, cls)).toBe(false);
});

// Test case 3: Object has multiple classes and one of them matches the specified class
test("Object has multiple classes and one of them matches the specified class", () => {
  const obj = document.createElement("div");
  obj.className = "foo bar baz";
  const cls = "baz";
  expect(hasClass(obj, cls)).toBe(true);
});

// Test case 4: Object has no classes
test("Object has no classes", () => {
  const obj = document.createElement("div");
  const cls = "bar";
  expect(hasClass(obj, cls)).toBe(false);
});

describe("setClass", () => {
  it("does not rewrite the class attribute for no-op additions or removals", () => {
    const element = document.createElement("div");
    element.className = "one  two";
    const observer = new MutationObserver(() => {});
    observer.observe(element, { attributes: true });
    addClass(element, "one");
    removeClass(element, "absent");
    expect(observer.takeRecords()).toHaveLength(0);
    observer.disconnect();
  });

  it("should add a class to the element", () => {
    // Arrange
    const element = document.createElement("div");
    const className = "test-class";

    // Act
    setClass(element, className);

    // Assert
    expect(element.className).toContain(className);
  });

  it("should not add duplicate classes", () => {
    // Arrange
    const element = document.createElement("div");
    const className = "test-class";

    // Act
    setClass(element, className);
    setClass(element, className);

    // Assert
    expect(element.className.split(" ")).toEqual([ className ]);
  });

  it("should handle elements with existing classes", () => {
    // Arrange
    const element = document.createElement("div");
    element.className = "existing-class";
    const className = "test-class";

    // Act
    setClass(element, className);

    // Assert
    expect(element.className).toContain(className);
    expect(element.className).toContain("existing-class");
  });

  it("ignores empty class names", () => {
    const element = document.createElement("div");

    expect(() => addClass(element, [ "", "valid" ])).not.toThrow();
    expect(element.className).toBe("valid");
  });

  it("adds whitespace-separated tokens only once in either input form", () => {
    const element = document.createElement("div");
    addClass(element, "one two");
    addClass(element, [ "two three", " " ]);
    expect(element.className).toBe("one two three");
  });
});

describe("removeClass", () => {
  it("removes repeated tokens and never treats empty text as a class", () => {
    const element = document.createElement("div");
    expect(hasClass(element, "")).toBe(false);
    element.className = "foo foo bar";
    removeClass(element, "foo");
    expect(element.className).toBe("bar");
  });

  it("should remove the specified class from the element", () => {
    // Create a dummy element with a class
    const element = document.createElement("div");
    element.className = "foo bar baz";

    // Call the removeClass function
    removeClass(element, "bar");

    // Assert that the class has been removed
    expect(element.className).toBe("foo baz");
  });

  it("should not modify the class if the specified class is not present", () => {
    // Create a dummy element with a class
    const element = document.createElement("div");
    element.className = "foo bar baz";

    // Call the removeClass function with a class that is not present
    removeClass(element, "qux");

    // Assert that the class remains unchanged
    expect(element.className).toBe("foo bar baz");
  });
});

describe("injectStyle", () => {
  it("updates a style adopted from another document", () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const style = frame.contentDocument.createElement("style");
    style.id = "adopted-style";
    document.head.append(style);
    frame.remove();
    expect(injectStyle("body { color: red; }", { id: style.id })).toBe(true);
    expect(style.textContent).toBe("body { color: red; }");
  });

  it("leaves unrelated elements with the requested ID intact", () => {
    const div = document.createElement("div");
    div.id = "occupied";
    div.textContent = "Keep me";
    document.body.appendChild(div);
    expect(injectStyle("body { color: red; }", { id: div.id })).toBe(false);
    expect(div.textContent).toBe("Keep me");
    div.remove();
  });

  beforeEach(() => {
    // Clear the document head before each test
    document.head.innerHTML = "";
  });

  it("should add style to the document head without an ID", () => {
    const style = "body { background-color: red; }";
    const result = injectStyle(style);
    
    expect(result).toBe(true);
    expect(document.head.innerHTML).toContain(style);
  });

  it("should add style to the document head with a new ID", () => {
    const style = "body { background-color: blue; }";
    const options = { id: "custom-style" };
    const result = injectStyle(style, options);
    
    expect(result).toBe(true);
    expect(document.head.innerHTML).toContain(style);
    expect(document.getElementById(options.id)?.innerHTML).toBe(style);
  });

  it("should update existing style with the same ID", () => {
    const style1 = "body { background-color: green; }";
    const style2 = "body { background-color: yellow; }";
    const options = { id: "custom-style" };

    // Add initial style
    injectStyle(style1, options);

    // Update style
    const result = injectStyle(style2, options);

    expect(result).toBe(true);
    expect(document.head.innerHTML).toContain(style2);
    expect(document.getElementById(options.id)?.innerHTML).toBe(style2);
  });

  it("should return false if style is empty", () => {
    const style = "";
    const result = injectStyle(style);
    
    expect(result).toBe(false);
    expect(document.head.innerHTML).toBe("");
  });

  it("exposes addStyle as the same function", () => {
    expect(addStyle).toBe(injectStyle);
  });

  it("keeps addInlineStyle as an object-argument wrapper", () => {
    const style = "body { background-color: orange; }";
    expect(addInlineStyle({ inlineStyle: style, id: "legacy-style" })).toBe(true);
    expect(document.getElementById("legacy-style")?.innerHTML).toBe(style);
    expect(addInlineStyle()).toBe(false);
  });
});

describe("renderTable", () => {
  beforeEach(() => {
    document.body.innerHTML = "<table id=\"orders\"><tbody></tbody></table>";
  });

  it("renders cells and replaces null with N.A.", () => {
    renderTable("orders", [ { name: "Mazey", count: null } ], [ "name", "count" ]);
    expect(document.querySelector("#orders tbody").innerHTML)
      .toBe("<tr><td>Mazey</td><td>N.A.</td></tr>");
  });

  it("renders the empty state", () => {
    renderTable("orders", [], [ "name", "count" ]);
    expect(document.querySelector("#orders tbody").innerHTML)
      .toBe("<tr><td colspan=\"2\">No data</td></tr>");
  });

  it("inserts cell values as text", () => {
    const markup = "<img src=x onerror=\"alert(1)\">";
    renderTable("orders", [ { name: markup, count: 2 } ], [ "name", "count" ]);
    const cells = document.querySelectorAll("#orders td");
    expect(cells[0].textContent).toBe(markup);
    expect(cells[0].querySelector("img")).toBeNull();
    expect(cells[1].textContent).toBe("2");
    expect(document.querySelector("#orders tbody").innerHTML).not.toContain("<img");
  });

  it("inserts cell values as HTML when trustedHtml is true", () => {
    renderTable("orders", [ { name: "<b>Mazey</b>" } ], [ "name" ], { trustedHtml: true });
    expect(document.querySelector("#orders b").textContent).toBe("Mazey");
  });

  it.each([ "42", "orders:2026" ])("renders a table with id %s", id => {
    document.body.innerHTML = `<table id="${id}"><tbody><tr><td>old</td></tr></tbody></table>`;
    renderTable(id, [ { name: "Mazey" } ], [ "name" ]);
    expect(document.getElementById(id).querySelector("td").textContent).toBe("Mazey");
  });

  it("returns when the table or tbody is missing", () => {
    document.body.innerHTML = "";
    expect(() => {
      renderTable("orders", [ { name: "Mazey" } ], [ "name" ]);
    }).not.toThrow();
    document.body.innerHTML = "<table id=\"orders\"></table>";
    expect(() => {
      renderTable("orders", [ { name: "Mazey" } ], [ "name" ]);
    }).not.toThrow();
    expect(document.getElementById("orders").innerHTML).toBe("");
  });
});

describe("resetForm", () => {
  it("clears an input and selects the first option", () => {
    document.body.innerHTML = [
      "<input name=\"username\" value=\"Mazey\">",
      "<select name=\"city\"><option>Shanghai</option><option selected>Beijing</option></select>",
    ].join("");
    resetForm("username", "city");
    expect(document.getElementsByName("username")[0].value).toBe("");
    expect(document.getElementsByName("city")[0].selectedIndex).toBe(0);
  });

  it("skips a missing control and an empty select", () => {
    document.body.innerHTML = [
      "<input name=\"username\" value=\"Mazey\">",
      "<select name=\"empty\"></select>",
    ].join("");
    expect(() => {
      resetForm("missing", "empty", "username");
    }).not.toThrow();
    expect(document.getElementsByName("username")[0].value).toBe("");
    expect(document.getElementsByName("empty")[0].selectedIndex).toBe(-1);
  });
});

function scrollBarStyleId(containerClassName, part) {
  return `mazey-scrollbar-${part}-${encodeURIComponent(containerClassName)}`;
}

describe("customScrollBarForTransformEle", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = [
      "<div class=\"stage\">",
      "<div class=\"frame\"><img class=\"photo\"></div>",
      "</div>",
    ].join("");
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("hides the bar immediately", () => {
    expect(customScrollBarForTransformEle({
      containerClassName: "stage",
      action: "hide",
    })).toBe(true);
    expect(document.getElementById(scrollBarStyleId("stage", "hide")).innerHTML).toContain("display: none");
  });

  it("warns when the image is missing and still returns true", () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    document.body.innerHTML = "<div class=\"stage\"></div>";
    expect(customScrollBarForTransformEle({
      containerClassName: "stage",
      imgClassName: "missing",
      imgBoxClassName: "frame",
    })).toBe(true);
    jest.advanceTimersByTime(25);
    expect(warn).toHaveBeenCalledWith("Need element's Dom instance.");
    expect(document.getElementById(scrollBarStyleId("stage", "init"))).not.toBeNull();
    warn.mockRestore();
  });

  it("places the bar from the transform and element heights", () => {
    jest.useFakeTimers();
    const stage = document.querySelector(".stage");
    const frame = document.querySelector(".frame");
    const photo = document.querySelector(".photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    frame.style.transform = "matrix(1, 0, 0, 1, 0, -40)";
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)" };
      }
      return { transform: "none" };
    });

    expect(customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    })).toBe(true);
    jest.advanceTimersByTime(25);

    expect(document.getElementById(scrollBarStyleId("stage", "top")).innerHTML).toContain("top: 10.00%");
    expect(document.getElementById(scrollBarStyleId("stage", "bottom")).innerHTML).toContain("bottom: 40.00%");
    expect(document.getElementById(scrollBarStyleId("stage", "hide")).innerHTML).toContain("display: block");
    window.getComputedStyle.mockRestore();
  });

  it("cancels a pending placement when the same container is hidden", () => {
    jest.useFakeTimers();
    const stage = document.querySelector(".stage");
    const photo = document.querySelector(".photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    jest.spyOn(window, "getComputedStyle").mockReturnValue({
      transform: "matrix(1, 0, 0, 1, 0, -40)",
    });

    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    customScrollBarForTransformEle({
      containerClassName: "stage",
      action: "hide",
    });
    jest.advanceTimersByTime(25);

    expect(document.getElementById(scrollBarStyleId("stage", "hide")).innerHTML).toContain("display: none");
    expect(document.getElementById(scrollBarStyleId("stage", "top"))).toBeNull();

    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    jest.advanceTimersByTime(25);
    expect(document.getElementById(scrollBarStyleId("stage", "hide")).innerHTML).toContain("display: block");
    window.getComputedStyle.mockRestore();
  });

  it("warns instead of querying an empty image class", () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    expect(customScrollBarForTransformEle({
      containerClassName: "stage",
    })).toBe(true);
    expect(() => {
      jest.advanceTimersByTime(25);
    }).not.toThrow();
    expect(warn).toHaveBeenCalledWith("Need element's Dom instance.");
    warn.mockRestore();
  });

  it("warns instead of querying an empty box class", () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const photo = document.querySelector(".photo");
    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgDom: photo,
    });
    jest.advanceTimersByTime(25);
    expect(warn).toHaveBeenCalledWith("Need element box's Dom instance.");
    warn.mockRestore();
  });

  it.each([
    [ "none", "0.00%", "50.00%" ],
    [ "matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -40, 0, 1)", "10.00%", "40.00%" ],
  ])("places the bar for transform %s", (transform, top, bottom) => {
    jest.useFakeTimers();
    const stage = document.querySelector(".stage");
    const frame = document.querySelector(".frame");
    const photo = document.querySelector(".photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame) {
        return { transform };
      }
      return { transform: "none" };
    });

    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    jest.advanceTimersByTime(25);

    expect(document.getElementById(scrollBarStyleId("stage", "top")).innerHTML).toContain(`top: ${top}`);
    expect(document.getElementById(scrollBarStyleId("stage", "bottom")).innerHTML).toContain(`bottom: ${bottom}`);
    expect(document.getElementById(scrollBarStyleId("stage", "hide")).innerHTML).toContain("display: block");
    window.getComputedStyle.mockRestore();
  });

  it("keeps style rules for each container", () => {
    jest.useFakeTimers();
    document.body.innerHTML = [
      "<div class=\"stage\"><div class=\"frame\"><img class=\"photo\"></div></div>",
      "<div class=\"panel\"><div class=\"panel-frame\"><img class=\"panel-photo\"></div></div>",
    ].join("");
    const stage = document.querySelector(".stage");
    const panel = document.querySelector(".panel");
    const frame = document.querySelector(".frame");
    const panelFrame = document.querySelector(".panel-frame");
    const photo = document.querySelector(".photo");
    const panelPhoto = document.querySelector(".panel-photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(panel, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    Object.defineProperty(panelPhoto, "clientHeight", { value: 400 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame || element === panelFrame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)" };
      }
      return { transform: "none" };
    });

    customScrollBarForTransformEle({
      containerClassName: "stage",
      action: "hide",
    });
    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    customScrollBarForTransformEle({
      containerClassName: "panel",
      imgBoxClassName: "panel-frame",
      imgClassName: "panel-photo",
    });
    jest.advanceTimersByTime(25);

    const stageInit = document.getElementById(scrollBarStyleId("stage", "init"));
    const panelInit = document.getElementById(scrollBarStyleId("panel", "init"));
    const stageHide = document.getElementById(scrollBarStyleId("stage", "hide"));
    const panelHide = document.getElementById(scrollBarStyleId("panel", "hide"));
    expect(stageInit.innerHTML).toContain(".stage::after");
    expect(panelInit.innerHTML).toContain(".panel::after");
    expect(stageHide.innerHTML).toContain(".stage::after");
    expect(stageHide.innerHTML).toContain("display: block");
    expect(panelHide.innerHTML).toContain(".panel::after");
    expect(panelHide.innerHTML).toContain("display: block");
    expect(document.getElementById(scrollBarStyleId("stage", "top")).innerHTML).toContain("top: 10.00%");
    expect(document.getElementById(scrollBarStyleId("panel", "top")).innerHTML).toContain("top: 10.00%");
    window.getComputedStyle.mockRestore();
  });

  it("keeps the first deadline and applies the latest arguments", () => {
    jest.useFakeTimers();
    const stage = document.querySelector(".stage");
    const frame = document.querySelector(".frame");
    const photo = document.querySelector(".photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)", position: "static" };
      }
      return { transform: "none", position: "static" };
    });

    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "missing",
      customStyle: "opacity: 0.2;",
    });
    jest.advanceTimersByTime(16);
    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
      customStyle: "outline: 1px solid red;",
    });
    jest.advanceTimersByTime(9);

    const init = document.getElementById(scrollBarStyleId("stage", "init")).innerHTML;
    expect(init).toContain("outline: 1px solid red;");
    expect(init).not.toContain("opacity: 0.2;");
    expect(document.getElementById(scrollBarStyleId("stage", "top")).innerHTML).toContain("top: 10.00%");
    window.getComputedStyle.mockRestore();
  });

  it("positions the bar inside the container", () => {
    jest.useFakeTimers();
    const stage = document.querySelector(".stage");
    const frame = document.querySelector(".frame");
    const photo = document.querySelector(".photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)", position: "static" };
      }
      return { transform: "none", position: stage.style.position || "static" };
    });

    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    jest.advanceTimersByTime(25);
    expect(stage.style.position).toBe("relative");
    const init = document.getElementById(scrollBarStyleId("stage", "init")).innerHTML;
    expect(init).toContain("position: absolute");
    expect(init).not.toContain("position: fixed");
    expect(init).not.toContain("100vh");

    stage.style.position = "fixed";
    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    jest.advanceTimersByTime(25);
    expect(stage.style.position).toBe("fixed");
    window.getComputedStyle.mockRestore();
  });

  it("escapes class names that contain CSS syntax", () => {
    jest.useFakeTimers();
    document.body.innerHTML = [
      "<div class=\"stage:large\">",
      "<div class=\"frame:box\"><img class=\"photo:large\"></div>",
      "</div>",
    ].join("");
    const stage = document.getElementsByClassName("stage:large")[0];
    const frame = document.getElementsByClassName("frame:box")[0];
    const photo = document.getElementsByClassName("photo:large")[0];
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)", position: "relative" };
      }
      return { transform: "none", position: "relative" };
    });

    expect(customScrollBarForTransformEle({
      containerClassName: "stage:large",
      imgBoxClassName: "frame:box",
      imgClassName: "photo:large",
    })).toBe(true);
    expect(() => {
      jest.advanceTimersByTime(25);
    }).not.toThrow();
    const selector = ".stage\\:large::after";
    expect(document.getElementById(scrollBarStyleId("stage:large", "init")).innerHTML).toContain(selector);
    expect(document.getElementById(scrollBarStyleId("stage:large", "top")).innerHTML).toContain("top: 10.00%");
    window.getComputedStyle.mockRestore();
  });

  it("reads each container's own image and box", () => {
    jest.useFakeTimers();
    document.body.innerHTML = [
      "<div class=\"stage\"><div class=\"frame\"><img class=\"photo\"></div></div>",
      "<div class=\"panel\"><div class=\"frame\"><img class=\"photo\"></div></div>",
    ].join("");
    const stage = document.querySelector(".stage");
    const panel = document.querySelector(".panel");
    const stageFrame = stage.querySelector(".frame");
    const panelFrame = panel.querySelector(".frame");
    const stagePhoto = stage.querySelector(".photo");
    const panelPhoto = panel.querySelector(".photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(panel, "clientHeight", { value: 200 });
    Object.defineProperty(stagePhoto, "clientHeight", { value: 400 });
    Object.defineProperty(panelPhoto, "clientHeight", { value: 200 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === stageFrame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)", position: "static" };
      }
      if (element === panelFrame) {
        return { transform: "none", position: "static" };
      }
      return { transform: "none", position: "static" };
    });

    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    customScrollBarForTransformEle({
      containerClassName: "panel",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    jest.advanceTimersByTime(25);

    expect(document.getElementById(scrollBarStyleId("stage", "top")).innerHTML).toContain("top: 10.00%");
    expect(document.getElementById(scrollBarStyleId("panel", "hide")).innerHTML).toContain("display: none");
    expect(document.getElementById(scrollBarStyleId("panel", "top"))).toBeNull();
    window.getComputedStyle.mockRestore();
  });

  it("uses a supplied image element before the class lookup", () => {
    jest.useFakeTimers();
    const stage = document.querySelector(".stage");
    const frame = document.querySelector(".frame");
    const photo = document.querySelector(".photo");
    const supplied = document.createElement("img");
    supplied.className = "photo";
    document.body.appendChild(supplied);
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { value: 400 });
    Object.defineProperty(supplied, "clientHeight", { value: 100 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)", position: "static" };
      }
      return { transform: "none", position: "static" };
    });

    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
      imgDom: supplied,
    });
    jest.advanceTimersByTime(25);

    expect(document.getElementById(scrollBarStyleId("stage", "top")).innerHTML).toContain("top: 40.00%");
    expect(document.getElementById(scrollBarStyleId("stage", "bottom")).innerHTML).toContain("bottom: 0.00%");
    window.getComputedStyle.mockRestore();
  });

  it("hides the bar when the image height is zero", () => {
    jest.useFakeTimers();
    const stage = document.querySelector(".stage");
    const frame = document.querySelector(".frame");
    const photo = document.querySelector(".photo");
    Object.defineProperty(stage, "clientHeight", { value: 200 });
    Object.defineProperty(photo, "clientHeight", { configurable: true, value: 400 });
    jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
      if (element === frame) {
        return { transform: "matrix(1, 0, 0, 1, 0, -40)", position: "static" };
      }
      return { transform: "none", position: "static" };
    });
    const place = () => {
      customScrollBarForTransformEle({
        containerClassName: "stage",
        imgBoxClassName: "frame",
        imgClassName: "photo",
      });
      jest.advanceTimersByTime(25);
    };

    place();
    expect(document.getElementById(scrollBarStyleId("stage", "hide")).innerHTML).toContain("display: block");

    Object.defineProperty(photo, "clientHeight", { configurable: true, value: 0 });
    place();

    const hide = document.getElementById(scrollBarStyleId("stage", "hide")).innerHTML;
    const top = document.getElementById(scrollBarStyleId("stage", "top")).innerHTML;
    const bottom = document.getElementById(scrollBarStyleId("stage", "bottom")).innerHTML;
    expect(hide).toContain("display: none");
    expect(`${top} ${bottom}`).not.toMatch(/Infinity|NaN/);
    window.getComputedStyle.mockRestore();
  });

  it("warns when the container is missing or removed", () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    customScrollBarForTransformEle({ containerClassName: "" });
    expect(() => {
      jest.advanceTimersByTime(25);
    }).not.toThrow();
    expect(warn).toHaveBeenCalledWith("Need container's Dom instance.");

    warn.mockClear();
    customScrollBarForTransformEle({
      containerClassName: "stage",
      imgBoxClassName: "frame",
      imgClassName: "photo",
    });
    document.querySelector(".stage").remove();
    expect(() => {
      jest.advanceTimersByTime(25);
    }).not.toThrow();
    expect(warn).toHaveBeenCalledWith("Need container's Dom instance.");
    expect(document.getElementById(scrollBarStyleId("stage", "init"))).toBeNull();
    warn.mockRestore();
  });
});

describe("setImgSizeBySrc", () => {
  it("does not interpret a literal question mark in a parameter name as a delimiter", () => {
    document.body.innerHTML = "<img src=\"a.jpg??width=100&height=20\">";
    setImgSizeBySrc();
    expect(document.images[0].style.width).toBe("");
    expect(document.images[0].style.height).toBe("20px");
  });

  it("handles numeric and encoded dimensions and ignores fragments", () => {
    document.body.innerHTML = "<img src=\"a.jpg?width=100&height=50%25\"><img src=\"b.jpg#?width=20px\">";
    setImgSizeBySrc();
    expect(document.images[0].style.width).toBe("100px");
    expect(document.images[0].style.height).toBe("50%");
    expect(document.images[1].style.width).toBe("");
  });

  it("does not invoke an unrelated global $ as jQuery", () => {
    const original = window.$;
    try {
      window.$ = jest.fn();
      setImgSizeBySrc();
      expect(window.$).not.toHaveBeenCalled();
      expect(document.images[0].style.width).toBe("100px");
    } finally {
      if (original === undefined) delete window.$;
      else window.$ = original;
    }
  });

  it("passes normalized dimensions to jQuery when available", () => {
    const original = window.jQuery;
    const width = jest.fn();
    const height = jest.fn();
    try {
      window.jQuery = () => ({ width, height });
      document.body.innerHTML = "<img src=\"a.jpg?width=100&height=50%25\">";
      setImgSizeBySrc();
      expect(width).toHaveBeenCalledWith("100px");
      expect(height).toHaveBeenCalledWith("50%");
    } finally {
      if (original === undefined) delete window.jQuery;
      else window.jQuery = original;
    }
  });

  beforeEach(() => {
    // Setup a mock document body for each test
    document.body.innerHTML = `
      <img src="image1.jpg?width=100px&height=200px" />
      <img src="image2.jpg?width=50%&height=75%" />
      <img src="image3.jpg" />
    `;
  });

  it("should set image sizes using vanilla JavaScript if jQuery is not available", () => {
    expect(setImgSizeBySrc()).toBe(true);
    const images = document.getElementsByTagName("img");
    expect(images[0].style.width).toBe("100px");
    expect(images[0].style.height).toBe("200px");
    expect(images[1].style.width).toBe("50%");
    expect(images[1].style.height).toBe("75%");
  });

  it("should return false if no images are present", () => {
    document.body.innerHTML = ""; // Clear the body
    expect(setImgSizeBySrc()).toBe(false);
  });

  it("should handle images without width and height parameters in their src", () => {
    document.body.innerHTML = "<img src=\"image3.jpg\" />";
    expect(setImgSizeBySrc()).toBe(true);
    const image = document.getElementsByTagName("img")[0];
    expect(image.style.width).toBeFalsy();
    expect(image.style.height).toBeFalsy();
  });

  it("does not mistake text containing width or height for query parameters", () => {
    document.body.innerHTML = "<img src=\"image-maxwidth=100px-height=200px.jpg\" />";

    expect(setImgSizeBySrc()).toBe(true);
    const image = document.getElementsByTagName("img")[0];
    expect(image.style.width).toBe("");
    expect(image.style.height).toBe("");
  });
});

describe("getPageMeta", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
  });

  it("matches meta names exactly without interpolating them into a selector", () => {
    const meta = document.createElement("meta");
    meta.name = "quoted\"name";
    meta.content = "safe value";
    document.head.appendChild(meta);

    expect(getPageMeta("quoted\"name")).toBe("safe value");
    expect(getPageMeta("quoted")).toBe("");
  });
});

describe("addClass", () => {
  let mockElement;

  beforeEach(() => {
    mockElement = document.createElement("div");
  });

  test("adds a single class to the element", () => {
    addClass(mockElement, "test");
    expect(mockElement.className).toBe("test");
  });

  test("adds multiple classes to the element", () => {
    addClass(mockElement, [ "test1", "test2" ]);
    expect(mockElement.className).toBe("test1 test2");
  });

  test("does not add duplicate classes", () => {
    mockElement.className = "test";
    addClass(mockElement, "test");
    expect(mockElement.className).toBe("test");
  });

  test("adds a class to an element with existing classes", () => {
    mockElement.className = "existing-class";
    addClass(mockElement, "test");
    expect(mockElement.className).toBe("existing-class test");
  });

  test("adds multiple classes to an element with existing classes", () => {
    mockElement.className = "existing-class";
    addClass(mockElement, [ "test1", "test2" ]);
    expect(mockElement.className).toBe("existing-class test1 test2");
  });

  test("does not add duplicate classes when adding multiple classes", () => {
    mockElement.className = "test1 test2";
    addClass(mockElement, [ "test1", "test3" ]);
    expect(mockElement.className).toBe("test1 test2 test3");
  });
});

describe("isValidCssSelector", () => {
  it("validates supported selectors without throwing", () => {
    expect(isValidCssSelector(".message > img[alt]")).toBe(true);
    expect(isValidCssSelector("[")).toBe(false);
    expect(isValidCssSelector(123)).toBe(false);
  });

  it("allows empty selectors only when requested", () => {
    expect(isValidCssSelector("")).toBe(false);
    expect(isValidCssSelector("   ")).toBe(false);
    expect(isValidCssSelector("", { allowEmpty: true })).toBe(true);
  });

  it("uses a caller-provided query root", () => {
    const root = document.createDocumentFragment();
    const child = document.createElement("div");
    child.className = "child";
    root.appendChild(child);

    expect(isValidCssSelector(".child", { root })).toBe(true);
    expect(isValidCssSelector("[", { root })).toBe(false);
  });
});

describe("resolveElementTarget", () => {
  let root;
  let target;

  beforeEach(() => {
    root = document.createDocumentFragment();
    target = document.createElement("div");
    target.id = "target";
    root.appendChild(target);
  });

  it("resolves direct elements and selectors against the supplied root", () => {
    expect(resolveElementTarget(target, { root })).toBe(target);
    expect(resolveElementTarget("#target", { root })).toBe(target);
    expect(resolveElementTarget("#outside", { root })).toBeNull();
  });

  it("returns null for invalid selectors without throwing", () => {
    expect(resolveElementTarget("[", { root })).toBeNull();
  });

  it("uses the default only for an undefined target", () => {
    expect(
      resolveElementTarget(undefined, { root, defaultElement: target })
    ).toBe(target);
    expect(
      resolveElementTarget(null, { root, defaultElement: target })
    ).toBeNull();
    expect(
      resolveElementTarget("#missing", { root, defaultElement: target })
    ).toBeNull();
    expect(
      resolveElementTarget(undefined, { root, defaultElement: {} })
    ).toBeNull();
  });

  it("resolves component-like and adapter-unwrapped values", () => {
    expect(resolveElementTarget({ $el: target }, { root })).toBe(target);

    const elementRef = { value: { $el: target } };
    const unwrap = jest.fn(value => value.value);
    expect(resolveElementTarget(elementRef, { root, unwrap })).toBe(target);
    expect(unwrap).toHaveBeenCalledTimes(1);
    expect(unwrap).toHaveBeenCalledWith(elementRef);
  });

  it("rejects unsupported values and invalid component elements", () => {
    expect(resolveElementTarget({ nodeType: 1 }, { root })).toBeNull();
    expect(resolveElementTarget({ $el: null }, { root })).toBeNull();
    expect(resolveElementTarget(42, { root })).toBeNull();
  });
});

describe("hideElements and showElements", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = "";
  });

  it("mutates a direct element and returns the original target", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);

    expect(hideElements(element)).toBe(element);
    expect(element.style.display).toBe("none");
    expect(showElements(element)).toBe(element);
    expect(element.style.display).toBe("");
  });

  it("resolves selectors and restores a visible inline display value", () => {
    document.body.innerHTML = `
      <span class="notice" style="display: inline-block"></span>
      <span class="notice"></span>
    `;
    const target = ".notice";
    const elements = Array.from(document.querySelectorAll(target));

    expect(hideElements(target)).toBe(target);
    expect(elements.map(element => element.style.display)).toEqual([
      "none",
      "none",
    ]);

    expect(showElements(target)).toBe(target);
    expect(elements.map(element => element.style.display)).toEqual([
      "inline-block",
      "",
    ]);
  });

  it("preserves the original display value across repeated hide calls", () => {
    const element = document.createElement("span");
    element.style.display = "inline-flex";
    document.body.appendChild(element);

    hideElements(element);
    hideElements(element);
    showElements(element);

    expect(element.style.display).toBe("inline-flex");
  });

  it("supports iterable and array-like collections", () => {
    const first = document.createElement("div");
    const second = document.createElement("div");
    document.body.append(first, second);
    const iterable = new Set([ first, second ]);
    const arrayLike = { 0: first, 1: second, length: 2 };

    expect(hideElements(iterable)).toBe(iterable);
    expect(first.style.display).toBe("none");
    expect(second.style.display).toBe("none");
    expect(showElements(arrayLike)).toBe(arrayLike);
    expect(first.style.display).toBe("");
    expect(second.style.display).toBe("");
  });

  it("recovers document defaults when a stylesheet keeps elements hidden", () => {
    document.head.innerHTML = "<style>button, span, tr { display: none; }</style>";
    document.body.innerHTML = `
      <button id="action" style="display: none"></button>
      <span id="message" style="display: none"></span>
      <table><tbody><tr id="row" style="display: none"><td></td></tr></tbody></table>
    `;
    const action = document.querySelector("#action");
    const message = document.querySelector("#message");
    const row = document.querySelector("#row");

    showElements([ action, message, row ]);

    expect(action.style.display).toBe("inline-block");
    expect(message.style.display).toBe("inline");
    expect(row.style.display).toBe("table-row");
  });

  it("does not instantiate a custom element while recovering its display", () => {
    let connectionCount = 0;
    class VisibilityTestElement extends HTMLElement {
      connectedCallback() {
        connectionCount += 1;
      }
    }
    customElements.define("mazey-visibility-test", VisibilityTestElement);
    document.head.innerHTML = "<style>mazey-visibility-test { display: none; }</style>";
    const element = document.createElement("mazey-visibility-test");
    element.style.display = "none";
    document.body.appendChild(element);

    showElements(element);

    expect(element.style.display).toBe("inline");
    expect(connectionCount).toBe(1);
  });

  it("ignores invalid targets and invalid selectors", () => {
    const invalidObject = { value: document.createElement("div") };

    expect(hideElements("[")).toBe("[");
    expect(showElements("[")).toBe("[");
    expect(hideElements(null)).toBeNull();
    expect(showElements(undefined)).toBeUndefined();
    expect(hideElements(invalidObject)).toBe(invalidObject);
    expect(showElements(42)).toBe(42);
  });

  it("deduplicates repeated elements before mutation", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const observer = new MutationObserver(() => {});
    observer.observe(element, { attributes: true, attributeFilter: [ "style" ] });

    hideElements([ element, element ]);

    expect(observer.takeRecords()).toHaveLength(1);
    observer.disconnect();
  });

  it("keeps hide and show as equivalent deprecated aliases", () => {
    const element = document.createElement("span");
    element.style.display = "inline-flex";
    document.body.appendChild(element);

    expect(hide(element)).toBe(element);
    expect(element.style.display).toBe("none");
    expect(show(element)).toBe(element);
    expect(element.style.display).toBe("inline-flex");
  });
});

describe("extractElementText", () => {
  it("excludes matching images before substituting alt text", () => {
    const element = document.createElement("div");
    element.innerHTML = "<img class=\"skip\" alt=\"hidden\"><img alt=\"visible\">";
    expect(extractElementText(element, { excludeSelector: "img.skip" })).toBe("visible");
    expect(element.querySelectorAll("img")).toHaveLength(2);
  });

  it("replaces images, removes excluded descendants, and normalizes text", () => {
    const element = document.createElement("article");
    element.innerHTML = `
      Hello&nbsp;
      <img src="wave.png" alt="wave" />
      <span data-exclude>secret</span>
      <strong>world</strong>
    `;

    expect(
      extractElementText(element, { excludeSelector: "[data-exclude]" })
    ).toBe("Hello wave world");
    expect(element.querySelector("img")).not.toBeNull();
    expect(element.querySelector("[data-exclude]")).not.toBeNull();
  });

  it("can preserve whitespace and omit image alternative text", () => {
    const element = document.createElement("div");
    element.innerHTML = " Before <img alt=\"icon\" /> After ";

    const text = extractElementText(element, {
      normalizeWhitespace: false,
      replaceImagesWithAlt: false,
    });

    expect(text).toBe(" Before  After ");
  });

  it("ignores an invalid exclusion selector", () => {
    const element = document.createElement("div");
    element.textContent = "kept";

    expect(extractElementText(element, { excludeSelector: "[" })).toBe(
      "kept"
    );
  });
});
