import { cn } from "cn";
import type { PropsWithChildren } from "react";
import { useLayoutEffect, useRef, useState } from "react";

type PreviewProps = PropsWithChildren<{ className?: string }>;

/**
 * Shows its content at full size, or scaled down to fit the width. The scale is
 * on this wrapper, outside the snapped element, so the image is always at full
 * size.
 *
 * The content keeps its own height, and a negative margin takes back the space
 * that scaling frees. So until it is measured, or if it never is, the content
 * shows at full size instead of not at all.
 */
export function Preview({ className, children }: PreviewProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const update = () => {
      // Hidden, so there is nothing to measure yet
      if (outer.clientWidth === 0) return;

      // `offsetWidth` and `offsetHeight` ignore the transform
      const scale = Math.min(
        1,
        outer.clientWidth / Math.max(1, inner.offsetWidth),
      );
      const height = inner.offsetHeight;
      setFit((previous) =>
        previous.scale === scale && previous.height === height
          ? previous
          : { scale, height },
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={outerRef}
      // `items-start`, so the content keeps its own height. `clip`, so the
      // content can be wider before it is scaled, without a scroll bar.
      className={cn(
        "flex w-full items-start justify-center overflow-x-clip",
        className,
      )}
    >
      <div
        ref={innerRef}
        className="image-frame w-max shrink-0 origin-top"
        style={{
          transform: `scale(${fit.scale})`,
          marginBottom: fit.height * (fit.scale - 1),
        }}
      >
        {children}
      </div>
    </div>
  );
}
