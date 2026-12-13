import * as React from "react";
import { NODE_HEIGHT, type PositionedNode } from "@/content/filesystem";
import { MAX_SCALE, MIN_SCALE, CARD_FADE_DURATION as VIEWPORT_ANIMATION_DURATION } from "./constants";

const TAP_SLOP = 8;
export function useCanvasViewport(
  layout: { width: number; height: number },
  node?: PositionedNode,
) {
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const dragRef = React.useRef<{
    pointerId: number;
    x: number;
    y: number;
  } | null>(null);
  const pointersRef = React.useRef(new Map<number, { x: number; y: number }>());
  // Touches that started on a node stay uncaptured until they move past
  // TAP_SLOP, so a plain tap still delivers its click to the node button.
  const pendingTapsRef = React.useRef(
    new Map<number, { x: number; y: number }>(),
  );
  const pinchRef = React.useRef<{
    distance: number;
    scale: number;
    worldX: number;
    worldY: number;
  } | null>(null);
  const hasInitialFitRef = React.useRef(false);
  const viewportAnimationTimerRef = React.useRef<
    ReturnType<typeof setTimeout> | undefined
  >(undefined);
  const [scale, setScale] = React.useState(0.8);
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const [isCanvasReady, setIsCanvasReady] = React.useState(false);
  const [isViewportAnimating, setIsViewportAnimating] = React.useState(false);
  const fitCanvas = React.useCallback(
    (animate = true) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      if (viewportAnimationTimerRef.current) {
        clearTimeout(viewportAnimationTimerRef.current);
      }
      setIsViewportAnimating(animate);
      if (animate) {
        viewportAnimationTimerRef.current = setTimeout(
          () => setIsViewportAnimating(false),
          VIEWPORT_ANIMATION_DURATION,
        );
      }

      const availableWidth = viewport.clientWidth;
      const availableHeight = viewport.clientHeight;
      const fitScale = Math.min(
        0.9,
        (availableWidth - 80) / layout.width,
        (availableHeight - 80) / layout.height,
      );
      const nextScale = Math.max(MIN_SCALE, fitScale);

      setScale(nextScale);
      setOffset({
        x: (availableWidth - layout.width * nextScale) / 2,
        y: (availableHeight - layout.height * nextScale) / 2,
      });
    },
    [layout.height, layout.width],
  );

  React.useLayoutEffect(() => {
    if (hasInitialFitRef.current) return;
    hasInitialFitRef.current = true;
    fitCanvas(false);
    setIsCanvasReady(true);
  }, [fitCanvas]);

  React.useEffect(
    () => () => {
      if (viewportAnimationTimerRef.current) {
        clearTimeout(viewportAnimationTimerRef.current);
      }
    },
    [],
  );

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const preventBrowserZoom = (event: Event) => event.preventDefault();
    viewport.addEventListener("gesturestart", preventBrowserZoom, {
      passive: false,
    });
    viewport.addEventListener("gesturechange", preventBrowserZoom, {
      passive: false,
    });
    viewport.addEventListener("touchmove", preventBrowserZoom, {
      passive: false,
    });
    viewport.addEventListener("wheel", preventBrowserZoom, {
      passive: false,
    });

    return () => {
      viewport.removeEventListener("gesturestart", preventBrowserZoom);
      viewport.removeEventListener("gesturechange", preventBrowserZoom);
      viewport.removeEventListener("touchmove", preventBrowserZoom);
      viewport.removeEventListener("wheel", preventBrowserZoom);
    };
  }, []);

  const revealCard = React.useCallback((card: HTMLElement) => {
    const bounds = viewportRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const rect = card.getBoundingClientRect();
    const dx = Math.max(0, bounds.left + 12 - rect.left) - Math.max(0, rect.right - bounds.right + 12);
    const dy = Math.max(0, bounds.top + 12 - rect.top) - Math.max(0, rect.bottom - bounds.bottom + 12);
    if (dx || dy) setOffset(current => ({ x: current.x + dx, y: current.y + dy }));
  }, []);

  function goToCurrent() {
    const viewport = viewportRef.current;
    if (!viewport || !node) return;

    if (viewportAnimationTimerRef.current) {
      clearTimeout(viewportAnimationTimerRef.current);
    }
    setIsViewportAnimating(true);
    viewportAnimationTimerRef.current = setTimeout(
      () => setIsViewportAnimating(false),
      VIEWPORT_ANIMATION_DURATION,
    );

    setOffset({
      x: viewport.clientWidth / 2 - (node.x + node.width / 2) * scale,
      y: viewport.clientHeight / 2 - (node.y + NODE_HEIGHT / 2) * scale,
    });
  }

  function changeScale(nextScale: number) {
    const viewport = viewportRef.current;
    if (!viewport) return;

    setIsViewportAnimating(false);
    const clampedScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale));
    const centerX = viewport.clientWidth / 2;
    const centerY = viewport.clientHeight / 2;
    const worldCenterX = (centerX - offset.x) / scale;
    const worldCenterY = (centerY - offset.y) / scale;

    setScale(clampedScale);
    setOffset({
      x: centerX - worldCenterX * clampedScale,
      y: centerY - worldCenterY * clampedScale,
    });
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    setIsViewportAnimating(false);
    const target = event.target as HTMLElement;
    const nodeTarget = target.closest("[data-node]");
    const isControl = target.closest("button") && !nodeTarget;
    if (
      target.closest("a, input, textarea") ||
      isControl ||
      (nodeTarget && event.pointerType !== "touch")
    ) {
      return;
    }

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (nodeTarget) {
      pendingTapsRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
    } else {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    if (pointersRef.current.size === 1) {
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      return;
    }

    for (const pointerId of pendingTapsRef.current.keys()) {
      event.currentTarget.setPointerCapture(pointerId);
    }
    pendingTapsRef.current.clear();

    const [first, second] = [...pointersRef.current.values()];
    const centerX = (first.x + second.x) / 2;
    const centerY = (first.y + second.y) / 2;
    pinchRef.current = {
      distance: Math.hypot(second.x - first.x, second.y - first.y),
      scale,
      worldX: (centerX - offset.x) / scale,
      worldY: (centerY - offset.y) / scale,
    };
    dragRef.current = null;
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return;

    const tapStart = pendingTapsRef.current.get(event.pointerId);
    if (
      tapStart &&
      Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) >
        TAP_SLOP
    ) {
      pendingTapsRef.current.delete(event.pointerId);
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const pinch = pinchRef.current;
    if (pointersRef.current.size >= 2 && pinch) {
      const [first, second] = [...pointersRef.current.values()];
      const centerX = (first.x + second.x) / 2;
      const centerY = (first.y + second.y) / 2;
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      const nextScale = Math.min(
        MAX_SCALE,
        Math.max(
          MIN_SCALE,
          pinch.scale * (distance / Math.max(pinch.distance, 1)),
        ),
      );

      setScale(nextScale);
      setOffset({
        x: centerX - pinch.worldX * nextScale,
        y: centerY - pinch.worldY * nextScale,
      });
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    dragRef.current = { ...drag, x: event.clientX, y: event.clientY };
    setOffset((current) => ({
      x: current.x + deltaX,
      y: current.y + deltaY,
    }));
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return;

    pointersRef.current.delete(event.pointerId);
    pendingTapsRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    pinchRef.current = null;
    const remainingPointer = [...pointersRef.current.entries()][0];
    dragRef.current = remainingPointer
      ? {
          pointerId: remainingPointer[0],
          x: remainingPointer[1].x,
          y: remainingPointer[1].y,
        }
      : null;
  }

  function handleWheel(event: React.WheelEvent<HTMLDivElement>) {
    setIsViewportAnimating(false);
    if (!event.ctrlKey && !event.metaKey) {
      setOffset((current) => ({
        x: current.x - event.deltaX,
        y: current.y - event.deltaY,
      }));
      return;
    }

    changeScale(scale * (event.deltaY > 0 ? 0.9 : 1.1));
  }

  return {
    viewportRef,
    offset,
    scale,
    isCanvasReady,
    isViewportAnimating,
    fitCanvas,
    changeScale,
    goToCurrent,
    revealCard,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onWheel: handleWheel,
    },
  };
}
