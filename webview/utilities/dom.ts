export const $ = (query: string, context: ParentNode = document) =>
  context.querySelector<HTMLElement>(query);

export const $$ = (query: string, context: ParentNode = document) =>
  Array.from(context.querySelectorAll<HTMLElement>(query));

export const once = (element: EventTarget, event: string) =>
  new Promise((done) => {
    element.addEventListener(event, done, { once: true });
  });

export const redraw = (node: Element) => node.clientHeight;

/** Sets a CSS variable. `undefined` leaves it as it is; 0 and "" set it. */
export const setVar = (
  key: string,
  value: string | number | undefined,
  node = document.body,
) => {
  if (value !== undefined) {
    node.style.setProperty(`--${key}`, value.toString());
  }
};

/** The width of `value` as text in `parent`'s font, for the line numbers. */
export const calcTextWidth = (value: number, parent: HTMLElement) => {
  if (!value) return "0px";

  const span = parent.appendChild(document.createElement("span"));
  span.style.position = "absolute";
  span.style.visibility = "hidden";
  span.textContent = value.toString();
  const width = span.getBoundingClientRect().width;
  span.remove();

  return `${Math.ceil(width) + 1}px`;
};
