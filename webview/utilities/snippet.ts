import { $, $$, calcTextWidth, setVar } from "@webview/utilities/dom";

import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";

/** The settings that change the lines. */
export type RenderOptions = Pick<
  ConfigurationSettings,
  "realLineNumbers" | "showLineNumbers" | "startLine" | "trimEmptyLines"
>;

/** The highlight classes of a line, in the order that clicking cycles them. */
const highlights = [
  "line-highlight",
  "line-highlight-git-add",
  "line-highlight-git-remove",
];

export function toggleLineHighlight(line: HTMLElement) {
  const current = highlights.findIndex((name) => line.classList.contains(name));
  const next = highlights[current + 1];

  line.classList.remove(...highlights);
  if (next) line.classList.add(next);
  line
    .querySelector(":scope > .line-number")
    ?.classList.toggle("line-number-highlight", next !== undefined);
}

function setupLines(
  node: HTMLElement,
  startLine: number,
  showLineNumbers: boolean,
) {
  for (const row of $$(":scope > br", node)) {
    row.outerHTML = "<div>&nbsp;</div>";
  }

  const rows = $$(":scope > div", node);
  setVar("line-number-width", calcTextWidth(rows.length + startLine, node));

  rows.forEach((row, index) => {
    const newRow = document.createElement("div");
    newRow.classList.add("line");
    // The whole row, so that the line number can be clicked too
    newRow.addEventListener("click", () => toggleLineHighlight(newRow));
    row.replaceWith(newRow);

    if (showLineNumbers) {
      const lineNumber = document.createElement("div");
      lineNumber.classList.add("line-number");
      lineNumber.textContent = String(index + 1 + startLine);
      newRow.appendChild(lineNumber);
    }

    // Before the space below, which belongs after the code, not in the indent
    const withoutSpace = row.innerHTML;
    const space = document.createElement("span");
    space.textContent = " ";
    row.appendChild(space);

    const lineCodeDiv = document.createElement("div");
    lineCodeDiv.classList.add("line-code");

    const text = row.innerText.trim();
    if (text.length === 1 && row.childNodes.length === 2) {
      const withoutText = document.createElement("span");
      withoutText.innerHTML = withoutSpace.split(text).join("");
      lineCodeDiv.appendChild(withoutText);

      const withoutSpaces = document.createElement("span");
      withoutSpaces.innerHTML = row.innerHTML.replace(/&nbsp;/gi, "");
      lineCodeDiv.appendChild(withoutSpaces);
    } else {
      const lineCode = document.createElement("span");
      lineCode.innerHTML = row.innerHTML;
      lineCodeDiv.appendChild(lineCode);
    }

    newRow.appendChild(lineCodeDiv);
  });
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The code on the clipboard as HTML. "Copy With Syntax Highlighting" puts an
 * outer `div` with the font, a `div` of `span`s for each line, and a `br` for
 * each empty line. Plain text is turned into the same shape.
 */
export function getClipboardHtml(clipboard: DataTransfer): string {
  const html = clipboard.getData("text/html");
  if (html) return html;

  const lines = clipboard
    .getData("text/plain")
    .split(/\r?\n/)
    .map((line) =>
      line ? `<div><span>${escapeHtml(line)}</span></div>` : "<br>",
    )
    .join("");

  return `<div>${lines}</div>`;
}

function stripInitialIndent(node: HTMLElement) {
  const regIndent = /^\s+/u;
  const initialSpans = $$(":scope > div > span:first-child", node);
  if (initialSpans.some((span) => !regIndent.test(span.textContent))) return;

  const minIndent = Math.min(
    ...initialSpans.map(
      (span) => regIndent.exec(span.textContent)?.[0].length ?? 0,
    ),
  );
  for (const span of initialSpans) {
    span.textContent = span.textContent.slice(minIndent);
  }
}

const isEmptyLine = (node: ChildNode | null): node is ChildNode =>
  /^\s*$/.test((node as HTMLElement | null)?.innerText ?? "-");

/**
 * Removes the empty lines at the start and the end, and returns how many were
 * at the start.
 */
function trimEmptyLines(node: HTMLElement): number {
  let removedAtStart = 0;
  while (isEmptyLine(node.firstChild)) {
    node.firstChild.remove();
    removedAtStart++;
  }
  while (isEmptyLine(node.lastChild)) {
    node.lastChild.remove();
  }

  return removedAtStart;
}

/**
 * Renders the code from `getClipboardHtml` into `node`. It can run again with
 * other settings, which removes the highlights.
 */
export function renderSnippet(
  node: HTMLElement,
  html: string,
  options: RenderOptions,
) {
  node.innerHTML = html;
  const code = $("div", node);
  if (!code) {
    node.innerHTML = "";
    return;
  }

  node.style.fontSize = code.style.fontSize;
  node.style.lineHeight = code.style.lineHeight;
  node.innerHTML = code.innerHTML;
  stripInitialIndent(node);

  let startLine = options.realLineNumbers ? options.startLine : 0;
  if (options.trimEmptyLines) {
    const removedAtStart = trimEmptyLines(node);
    if (options.realLineNumbers) startLine += removedAtStart;
  }

  setupLines(node, startLine, options.showLineNumbers);
}
