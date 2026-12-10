export type BackgroundPalette =
  | "custom"
  | "magnum"
  | "pinky"
  | "passion"
  | "steel"
  | "tropic"
  | "forest"
  | "blueman"
  | "sand";

export type ShutterAction = "save" | "copy";

export type Target = "container" | "window";

export type WindowControlStyle = "Windows" | "OS X" | "Gray dots" | "None";

/**
 * The `codesnap.*` settings. Each one has a default in `package.json`, so none
 * is missing.
 */
export type ExtensionSettings = {
  advancedSettings: boolean;
  backgroundPalette: BackgroundPalette;
  boxShadow: string;
  /** The CSS background with the `custom` palette; see `backgroundOf`. */
  containerBackground: string;
  containerPadding: string;
  realLineNumbers: boolean;
  showLineNumbers: boolean;
  showWindowTitle: boolean;
  shutterAction: ShutterAction;
  /** Whether a change in the webview is saved to the VS Code settings. */
  syncSettings: boolean;
  target: Target;
  transparentBackground: boolean;
  trimEmptyLines: boolean;
  windowBorderRadius: string;
  windowControlStyle: WindowControlStyle;
  /**
   * The title, with the variables filled in for the active file. Empty without
   * an editor. The webview shows it when `showWindowTitle` is on.
   */
  windowTitle: string;
};
