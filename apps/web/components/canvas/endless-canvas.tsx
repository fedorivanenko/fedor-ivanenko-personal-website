"use client";
import { type FileSystemNode, GRID_SIZE } from "@/content/filesystem";
import { CanvasToolbar } from "./canvas-toolbar";
import { CanvasTree } from "./canvas-tree";
import { DocumentModals } from "./document-modals";
import { useCanvasTree } from "./use-canvas-tree";
import { useCanvasViewport } from "./use-canvas-viewport";
export function EndlessCanvas({ nodes }: { nodes: FileSystemNode[] }) {
  const tree = useCanvasTree(nodes);
  const { layout } = tree;
  const viewport = useCanvasViewport(
    layout,
    layout.nodes.find((node) => node.id === tree.selectedNodeId),
  );
  const {
    viewportRef,
    offset,
    scale,
    isCanvasReady,
    isViewportAnimating,
    handlers,
  } = viewport;
  return (
    <div className="canvas">
      <div ref={viewportRef} className="canvas-viewport" {...handlers}>
        <div
          className="canvas-grid"
          style={{
            backgroundPosition: `${offset.x}px ${offset.y}px`,
            backgroundSize: `${GRID_SIZE * scale}px ${GRID_SIZE * scale}px`,
            opacity: isCanvasReady ? Math.min(1, Math.max(0.05, scale)) : 0,
          }}
          aria-hidden="true"
        />

        <div
          className="canvas-world"
          data-ready={isCanvasReady ? "true" : undefined}
          data-animate={isViewportAnimating ? "true" : undefined}
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
        >
          <CanvasTree {...tree} />
        </div>

        <CanvasToolbar {...viewport} />
      </div>

      <DocumentModals
        documents={tree.openDocuments}
        onActivate={tree.activateDocument}
        onClose={tree.closeDocument}
      />
    </div>
  );
}
