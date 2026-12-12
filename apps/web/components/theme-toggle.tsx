"use client";

import { useTheme } from "next-themes";
import * as React from "react";

import { MoonIcon, SunIcon } from "@/components/icons";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <span className="theme-toggle-placeholder" aria-hidden="true" />;
  }

  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
  const label = `Switch to ${nextTheme} theme`;

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(nextTheme)}
      aria-label={label}
      title={label}
    >
      {nextTheme === "dark" ? (
        <MoonIcon className="theme-toggle-icon" />
      ) : (
        <SunIcon className="theme-toggle-icon" />
      )}
    </button>
  );
}
