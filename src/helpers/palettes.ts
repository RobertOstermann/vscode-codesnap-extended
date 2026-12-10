import type {
  BackgroundPalette,
  ExtensionSettings,
} from "@/helpers/types/extensionSettings";

/**
 * The gradient of each palette, in the order the webview shows them. `custom`
 * uses `codesnap.containerBackground`. The webview imports this too, so it must
 * not import `vscode`.
 */
export const palettes: Partial<Record<BackgroundPalette, string>> = {
  magnum: "linear-gradient(140deg, rgb(207, 47, 152), rgb(106, 61, 236))",
  pinky: "linear-gradient(140deg, rgb(165, 142, 251), rgb(233, 191, 248))",
  passion: "linear-gradient(140deg, rgb(255, 99, 99), rgb(115, 52, 52))",
  steel: "linear-gradient(140deg, rgb(189, 227, 236), rgb(54, 54, 84))",
  tropic: "linear-gradient(140deg, rgb(89, 212, 153), rgb(160, 135, 45))",
  forest: "linear-gradient(140deg, rgb(76, 200, 200), rgb(32, 32, 51))",
  blueman: "linear-gradient(140deg, rgb(142, 199, 251), rgb(28, 85, 170))",
  sand: "linear-gradient(140deg, rgb(255, 207, 115), rgb(255, 122, 47))",
};

/** The CSS background of the container: the palette's, or the custom one. */
export const backgroundOf = ({
  backgroundPalette,
  containerBackground,
}: Pick<ExtensionSettings, "backgroundPalette" | "containerBackground">) =>
  palettes[backgroundPalette] ?? containerBackground;
