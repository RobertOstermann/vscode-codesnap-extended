// @vitest-environment happy-dom
import type { RenderOptions } from "@webview/utilities/snippet";
import { getClipboardHtml, renderSnippet } from "@webview/utilities/snippet";
import { beforeEach, describe, expect, it } from "vitest";

/** A clipboard with only the given formats. */
const clipboard = (data: Record<string, string>) =>
  ({ getData: (format: string) => data[format] ?? "" }) as DataTransfer;

/** What "Copy With Syntax Highlighting" puts on the clipboard. */
const vscodeHtml = (...lines: string[]) =>
  `<meta charset="utf-8"><div style="font-size: 14px; line-height: 19px;">${lines
    .map((line) => (line ? `<div><span>${line}</span></div>` : "<br>"))
    .join("")}</div>`;

let node: HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '<div id="snippet"></div>';
  node = document.getElementById("snippet") as HTMLElement;
});

/** Renders `html` into the node, with all the options off by default. */
const render = (html: string, options: Partial<RenderOptions> = {}) =>
  renderSnippet(node, html, {
    realLineNumbers: false,
    showLineNumbers: false,
    startLine: 0,
    trimEmptyLines: false,
    ...options,
  });

const lineNumbers = () =>
  Array.from(node.querySelectorAll(".line-number"), (line) => line.textContent);

const code = () =>
  Array.from(node.querySelectorAll(".line-code"), (line) =>
    line.textContent.trimEnd(),
  );

describe("getClipboardHtml", () => {
  it("prefers the HTML", () => {
    const html = vscodeHtml("a");

    expect(getClipboardHtml(clipboard({ "text/html": html }))).toBe(html);
  });

  it("escapes plain text", () => {
    const html = getClipboardHtml(
      clipboard({ "text/plain": "<div>a & b</div>\r\n\nc" }),
    );

    expect(html).toBe(
      "<div><div><span>&lt;div&gt;a &amp; b&lt;/div&gt;</span></div><br><div><span>c</span></div></div>",
    );
  });
});

describe("renderSnippet", () => {
  it("shows plain text as text", () => {
    const html = getClipboardHtml(clipboard({ "text/plain": "a < b" }));

    render(html);

    expect(code()).toEqual(["a < b"]);
  });

  it("removes the common indent", () => {
    render(vscodeHtml("    if (a)", "      b();"));

    expect(code()).toEqual(["if (a)", "  b();"]);
  });

  it("keeps the indent when a line has none", () => {
    render(vscodeHtml("if (a)", "  b();"));

    expect(code()).toEqual(["if (a)", "  b();"]);
  });

  it("trims empty lines at the start and the end", () => {
    render(vscodeHtml("", "a();", "", "b();", ""), {
      trimEmptyLines: true,
    });

    expect(code()).toHaveLength(3);
    expect(code()[0]).toBe("a();");
    expect(code()[2]).toBe("b();");
  });

  it("does not indent a line with one character", () => {
    render(vscodeHtml("if (a) {", "\u00a0\u00a0b();", "}"));

    expect(code()).toEqual(["if (a) {", "\u00a0\u00a0b();", "}"]);
  });

  it("numbers the lines from 1", () => {
    render(vscodeHtml("a", "b"), {
      showLineNumbers: true,
      startLine: 9,
    });

    expect(lineNumbers()).toEqual(["1", "2"]);
  });

  it("numbers the lines from the selection with real line numbers", () => {
    render(vscodeHtml("", "a"), {
      showLineNumbers: true,
      realLineNumbers: true,
      trimEmptyLines: true,
      startLine: 9,
    });

    // The trimmed line was line 10
    expect(lineNumbers()).toEqual(["11"]);
  });

  it("renders again with other settings", () => {
    const html = vscodeHtml("a();", "b();");
    render(html, { showLineNumbers: false });
    render(html, { showLineNumbers: true });

    expect(lineNumbers()).toEqual(["1", "2"]);
    expect(code()).toEqual(["a();", "b();"]);
  });

  it("cycles the highlights when a line or its number is clicked", () => {
    render(vscodeHtml("a", "}"), { showLineNumbers: true });
    const [, line] = Array.from(node.querySelectorAll<HTMLElement>(".line"));
    const lineNumber = line?.querySelector<HTMLElement>(".line-number");
    const classes = () => line?.className;

    lineNumber?.click();
    expect(classes()).toBe("line line-highlight");
    expect(lineNumber?.classList.contains("line-number-highlight")).toBe(true);

    line?.querySelector<HTMLElement>(".line-code")?.click();
    expect(classes()).toBe("line line-highlight-git-add");

    lineNumber?.click();
    expect(classes()).toBe("line line-highlight-git-remove");

    lineNumber?.click();
    expect(classes()).toBe("line");
    expect(lineNumber?.classList.contains("line-number-highlight")).toBe(false);
  });
});
