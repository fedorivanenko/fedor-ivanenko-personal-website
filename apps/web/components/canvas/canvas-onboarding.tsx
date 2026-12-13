import { Cross1Icon } from "@radix-ui/react-icons";
import { useEffect, useState } from "react";

const storageKey = "canvas:welcome-dismissed";

function isDebugPreview() {
  return new URLSearchParams(window.location.search).has("debugger");
}

function rememberDismissal() {
  if (isDebugPreview()) return;
  try {
    localStorage.setItem(storageKey, "1");
  } catch {
    // The hint still disappears for this visit if storage is unavailable.
  }
}

export function CanvasOnboarding({ folderOpened }: { folderOpened: boolean }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try {
      setVisible(isDebugPreview() || !localStorage.getItem(storageKey));
    } catch {
      setVisible(true);
    }
  }, []);

  useEffect(() => {
    if (folderOpened) {
      setVisible(false);
      rememberDismissal();
    }
  }, [folderOpened]);

  function dismiss() {
    setVisible(false);
    rememberDismissal();
  }

  if (!visible || folderOpened) return null;
  return (
    <aside className="canvas-onboarding" aria-label="Canvas quick start">
      <div>
        <p>Open the folder to explore</p>
        <p className="canvas-onboarding-keys">
          <kbd>← ↑ ↓ →</kbd> to navigate <span aria-hidden="true">·</span>{" "}
          <kbd>Space</kbd> / <kbd>Enter</kbd> to open
        </p>
      </div>
      <button type="button" onClick={dismiss} aria-label="Dismiss canvas hint">
        <Cross1Icon aria-hidden="true" />
      </button>
    </aside>
  );
}
