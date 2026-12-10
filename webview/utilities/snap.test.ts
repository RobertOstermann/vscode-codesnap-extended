// @vitest-environment happy-dom
import { keepRows } from "@webview/utilities/snap";
import { describe, expect, it, vi } from "vitest";

vi.mock("@webview/utilities/vscode", () => ({
  vscode: { postMessage: vi.fn() },
}));

/** A line with pieces of these heights; happy-dom has no layout. */
const line = (...heights: number[]) => {
  const target = document.createElement("div");
  target.innerHTML = `<div class="line"><div class="line-code"><span>${heights
    .map(() => "<span>a b</span>")
    .join("")}</span></div></div>`;
  const pieces = Array.from(target.querySelectorAll<HTMLElement>("span span"));
  pieces.forEach((piece, i) => {
    Object.defineProperty(piece, "offsetHeight", { value: heights[i] });
  });
  return { target, pieces };
};

describe("keepRows", () => {
  it("marks the pieces on one row, and not those that wrap", () => {
    const { target, pieces } = line(18, 36, 18, 0);
    keepRows(target);

    expect(pieces.map((piece) => piece.className)).toEqual([
      "one-row",
      "",
      "one-row",
      "",
    ]);
  });

  it("removes the marks", () => {
    const { target, pieces } = line(18, 18);
    keepRows(target)();

    expect(pieces.every((piece) => !piece.className)).toBe(true);
  });

  it("does nothing without code", () => {
    const target = document.createElement("div");
    expect(() => keepRows(target)()).not.toThrow();
  });
});
