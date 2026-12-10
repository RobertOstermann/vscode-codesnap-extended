import type { EditorSettings } from "@/helpers/types/editorSettings";
import type { ExtensionSettings } from "@/helpers/types/extensionSettings";

/** The settings that the extension sends to the webview. */
export type ConfigurationSettings = EditorSettings & ExtensionSettings;
