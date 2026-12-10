/** The editor's settings, and the selection, for the active file. */
export type EditorSettings = {
  /** `true`, `false`, or the CSS `font-feature-settings` to use. */
  fontLigatures: boolean | string;
  letterSpacing: number;
  /** The selection's first line, from 0. */
  startLine: number;
  tabSize: string | number;
};
