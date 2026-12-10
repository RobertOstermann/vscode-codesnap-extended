import { $, $$, once, redraw } from "@webview/utilities/dom";
import { vscode } from "@webview/utilities/vscode";
import domtoimage from "dom-to-image-more";

export type SnapAction = "copy" | "save";

export const cameraFlashAnimation = async () => {
  const flashFx = $("#flash-fx");
  if (!flashFx) return;

  flashFx.style.display = "block";
  redraw(flashFx);
  flashFx.style.opacity = "0";
  await once(flashFx, "transitionend");
  flashFx.style.display = "none";
  flashFx.style.opacity = "1";
};

/**
 * Marks the pieces of code that are on one row in the preview, so they stay on
 * one row in the image; see `styles.css`. The image keeps each piece's size but
 * draws its text again, at times a bit wider: a piece with a space in it could
 * then wrap, and the next line would draw over it. Returns a function that
 * removes the marks.
 */
export const keepRows = (target: HTMLElement) => {
  const pieces = $$(".line-code > span > span", target);
  const heights = pieces.map((piece) => piece.offsetHeight);
  const row = Math.min(...heights.filter(Boolean));
  const kept = pieces.filter((_, i) => heights[i] && heights[i] < row * 1.5);

  for (const piece of kept) piece.classList.add("one-row");
  return () => {
    for (const piece of kept) piece.classList.remove("one-row");
  };
};

/**
 * Renders the window, or the window and its background, as a PNG, and copies it
 * or sends it to the extension to save.
 */
export const takeSnap = async (action: SnapAction) => {
  // Always the container: without the background it fits the window, so the
  // image is what the preview shows
  const target = $("#snippet-container");
  if (!target) return;

  void cameraFlashAnimation();
  // Hides the resize handle; see `styles.css`
  document.body.classList.add("snapping");
  const removeMarks = keepRows(target);

  try {
    const options = { bgcolor: "transparent" };
    // The first render can miss fonts, so render once before
    await domtoimage.toBlob(target, options);

    if (action === "copy") {
      const blob = await domtoimage.toBlob(target, options);
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
    } else {
      const url = await domtoimage.toPng(target, options);
      vscode.postMessage({
        type: "save",
        data: url.slice(url.indexOf(",") + 1),
      });
    }
  } catch (error) {
    vscode.postMessage({
      type: "error",
      message: `CodeSnap could not ${action} the image: ${String(error)}`,
    });
  } finally {
    removeMarks();
    document.body.classList.remove("snapping");
  }
};
