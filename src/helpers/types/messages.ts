import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";
import type { ExtensionSettings } from "@/helpers/types/extensionSettings";

/** The messages that the extension sends to the webview. */
export type ExtensionMessage =
  | {
      /**
       * The selection was copied to the clipboard: paste it, then reply with
       * `pasted`, so the extension can put back what was on the clipboard.
       */
      type: "update";
      settings: ConfigurationSettings;
    }
  | {
      /**
       * The settings changed, or there is no selection yet. The code, its
       * `startLine` and its `windowTitle` stay as they are.
       */
      type: "settings";
      settings: ConfigurationSettings;
    };

/** A change of one `codesnap.*` setting, made in the webview. */
export type SettingChange = {
  [K in keyof ExtensionSettings]: {
    type: "setSetting";
    key: K;
    value: ExtensionSettings[K];
  };
}[keyof ExtensionSettings];

/** The messages that the webview sends to the extension. */
export type WebviewMessage =
  | {
      /** The webview listens for messages, and wants the settings. */
      type: "ready";
    }
  | {
      /** The webview pasted the code of the last `update`. */
      type: "pasted";
    }
  | {
      /** Save the image, a PNG in base64. */
      type: "save";
      data: string;
    }
  | {
      /** Show an error to the user. */
      type: "error";
      message: string;
    }
  | SettingChange;
