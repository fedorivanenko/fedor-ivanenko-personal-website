import { type RefObject, useEffect } from "react";
import type { PositionedNode } from "@/content/filesystem";

export function useCanvasKeyboard(
  viewport: RefObject<HTMLDivElement | null>,
  nodes: PositionedNode[],
  selectedId: string,
  reveal: (card: HTMLElement) => void,
) {
  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        document.querySelector("dialog[open]")
      )
        return;
      const root = viewport.current;
      const target = event.target;
      if (!root || !(target instanceof HTMLElement)) return;
      const focused = target.closest<HTMLButtonElement>("button[data-node]");
      if (target !== document.body && (!focused || !root.contains(focused)))
        return;
      const buttons = new Map(
        Array.from(
          root.querySelectorAll<HTMLButtonElement>("button[data-node]:enabled"),
          (button) => [button.dataset.node, button],
        ),
      );
      const visible = nodes.filter((node) => buttons.has(node.id));
      const current =
        visible.find(
          (node) => node.id === (focused?.dataset.node ?? selectedId),
        ) ?? visible[0];
      if (!current) return;
      if (event.key === "Enter" || event.key === " ") {
        if (focused) return; // Buttons already implement Enter and Space activation.
        event.preventDefault();
        if (event.repeat) return;
        const button = buttons.get(current.id);
        button?.focus({ preventScroll: true });
        button?.click();
        return;
      }
      let next: PositionedNode | undefined;
      switch (event.key) {
        case "ArrowLeft":
          next = visible.find((node) => node.id === current.parentId);
          break;
        case "ArrowRight": {
          const button = buttons.get(current.id);
          if (button?.getAttribute("aria-expanded") === "false") {
            event.preventDefault();
            if (focused === button) reveal(button);
            else button.focus({ preventScroll: true });
            if (!event.repeat) button.click();
            return;
          }
          next = visible.find((node) => node.parentId === current.id);
          break;
        }
        case "ArrowUp":
        case "ArrowDown": {
          const siblings = visible
            .filter((node) => node.parentId === current.parentId)
            .sort((a, b) => a.y - b.y);
          next =
            siblings[
              siblings.indexOf(current) + (event.key === "ArrowDown" ? 1 : -1)
            ];
          break;
        }
        default:
          return;
      }
      event.preventDefault();
      const button = buttons.get((next ?? current).id);
      if (button) {
        if (focused === button) reveal(button);
        else button.focus({ preventScroll: true });
      }
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [viewport, nodes, selectedId, reveal]);
}
