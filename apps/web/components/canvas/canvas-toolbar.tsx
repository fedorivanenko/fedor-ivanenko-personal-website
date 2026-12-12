import { EnterFullScreenIcon, TargetIcon } from "@radix-ui/react-icons";
import ThemeToggle from "@/components/theme-toggle";
import type { useCanvasViewport } from "./use-canvas-viewport";
export function CanvasToolbar({
  scale,
  changeScale,
  fitCanvas,
  goToCurrent,
}: Pick<
  ReturnType<typeof useCanvasViewport>,
  "scale" | "changeScale" | "fitCanvas" | "goToCurrent"
>) {
  return (
    <div className="canvas-toolbar">
      <button
        type="button"
        className="canvas-zoom-button"
        onClick={() => changeScale(scale - 0.1)}
        aria-label="Zoom out"
      >
        -
      </button>
      <span className="canvas-zoom-label">{Math.round(scale * 100)}%</span>
      <button
        type="button"
        className="canvas-zoom-button"
        onClick={() => changeScale(scale + 0.1)}
        aria-label="Zoom in"
      >
        +
      </button>
      <button
        type="button"
        className="canvas-tool-button"
        onClick={() => fitCanvas(true)}
        aria-label="Fit canvas"
        title="Fit canvas"
      >
        <EnterFullScreenIcon className="canvas-tool-icon" />
      </button>
      <button
        type="button"
        className="canvas-tool-button"
        onClick={goToCurrent}
        aria-label="Go to current folder"
        title="Go to current folder"
      >
        <TargetIcon className="canvas-tool-icon" />
      </button>
      <span className="canvas-theme-control">
        <ThemeToggle />
      </span>
    </div>
  );
}
