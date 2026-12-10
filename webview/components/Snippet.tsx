import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";

type SnippetProps = {
  /** Undefined until the first update. */
  configuration: ConfigurationSettings | undefined;
};

export function Snippet({ configuration }: SnippetProps) {
  const style = configuration?.windowControlStyle ?? "None";
  const hideWindowControls = style !== "Windows";
  const hideMacControls = style !== "OS X" && style !== "Gray dots";
  const hideWindowTitle = !configuration?.showWindowTitle;
  // Hidden only when there is nothing to show in it
  const hideNavbar = style === "None" && hideWindowTitle;

  return (
    // What the image has, so the preview shows the same; see `styles.css`
    <div
      id="snippet-container"
      data-target={configuration?.target}
      data-transparent={configuration?.transparentBackground || undefined}
    >
      <div id="snippet-window">
        <div id="window">
          <div id="navbar" hidden={hideNavbar}>
            <div id="window-controls" hidden={hideWindowControls}>
              <svg
                width="58"
                height="14"
                viewBox="0 0 58 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M1 7H11"
                  stroke="#878787"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M35 1H25C24.4477 1 24 1.44772 24 2V12C24 12.5523 24.4477 13 25 13H35C35.5523 13 36 12.5523 36 12V2C36 1.44772 35.5523 1 35 1Z"
                  stroke="#878787"
                />
                <path
                  d="M47 2L57 12"
                  stroke="#878787"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M47 12L57 2"
                  stroke="#878787"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div id="mac-controls" hidden={hideMacControls}>
              <div id="red-dot" className="red dot" />
              <div id="yellow-dot" className="yellow dot" />
              <div id="green-dot" className="green dot" />
            </div>

            <div id="window-title" hidden={hideWindowTitle}>
              {configuration?.windowTitle}
            </div>
          </div>

          <div id="snippet" />
        </div>
      </div>
    </div>
  );
}
