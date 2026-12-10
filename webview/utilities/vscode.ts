import type { WebviewMessage } from "@/helpers/types/messages";

/**
 * The `acquireVsCodeApi()` object, which sends messages to the extension. It
 * may only be acquired once, and it does not exist when the page is opened in a
 * normal browser.
 */
const api =
  typeof acquireVsCodeApi === "function" ? acquireVsCodeApi() : undefined;

export const vscode = {
  /** Sends a message to the extension, or logs it in a normal browser. */
  postMessage(message: WebviewMessage): void {
    if (api) {
      api.postMessage(message);
    } else {
      console.log(message);
    }
  },
};
