"use client";

import { useIsHydrated, useMeasure, useSplitText } from "@fedor/layout-hooks";
import { useRef } from "react";

export function Example() {
  const ref = useRef<HTMLHeadingElement>(null);
  const hydrated = useIsHydrated(ref);
  const { chars } = useSplitText(ref);
  useMeasure(chars, ref);

  return (
    <p
      ref={ref}
      className="measure-example"
      data-hydrated={hydrated}
    >
      Added a standalone package definition plus TS/Vite bundler config so
      layout-hooks builds exactly like the other libraries
    </p>
  );
}
