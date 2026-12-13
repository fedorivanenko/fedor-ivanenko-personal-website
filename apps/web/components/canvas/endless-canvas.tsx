"use client";
import { type FileSystemNode, GRID_SIZE } from "@/content/filesystem";
import { CanvasOnboarding } from "./canvas-onboarding";
import { CanvasToolbar } from "./canvas-toolbar";
import { CanvasTree } from "./canvas-tree";
import { canvasMotionStyle } from "./constants";
import { DocumentModals } from "./document-modals";
import { useCanvasKeyboard } from "./use-canvas-keyboard";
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
  useCanvasKeyboard(viewportRef, layout.nodes, tree.selectedNodeId, viewport.revealCard);
  const gridStep = GRID_SIZE * scale;
  return (
    <div className="canvas" style={canvasMotionStyle}>
      <div ref={viewportRef} className="canvas-viewport" {...handlers}>
        <div
          className="canvas-grid"
          style={{
            // Each tile's dot is centered; place it at the world-grid origin.
            backgroundPosition: `${offset.x - gridStep / 2}px ${offset.y - gridStep / 2}px`,
            backgroundSize: `${gridStep}px ${gridStep}px`,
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
          <CanvasTree {...tree} revealCard={viewport.revealCard} />
        </div>

        <CanvasToolbar {...viewport} />
      </div>

      <CanvasOnboarding hasExplored={tree.selectedNodeId !== nodes[0]?.id} />
      <DocumentModals
        documents={tree.openDocuments}
        activeId={tree.activeDocumentId}
        onMinimize={tree.minimizeDocument}
        onRestore={tree.selectNode}
        onClose={tree.closeDocument}
      />
    </div>
  );
}
