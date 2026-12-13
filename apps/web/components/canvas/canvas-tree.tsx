import { FileTextIcon } from "@radix-ui/react-icons";
import * as React from "react";
import { FolderIcon } from "@/components/icons";
import { GRID_SIZE, NODE_HEIGHT } from "@/content/filesystem";
import { CARD_FADE_DURATION, ROW_TRAVEL_DURATION } from "./constants";
import type { useCanvasTree } from "./use-canvas-tree";

const edgeAnchorY = Math.round(NODE_HEIGHT / (2 * GRID_SIZE)) * GRID_SIZE;
const edgeMoveAndFade = `${ROW_TRAVEL_DURATION}ms, ${ROW_TRAVEL_DURATION}ms, ${ROW_TRAVEL_DURATION}ms, ${CARD_FADE_DURATION}ms`;

export function CanvasTree({
  layout: { nodes: visibleNodes },
  concealedNodeIds,
  expandedFolders,
  selectedNodeId,
  selectNode,
  revealCard,
}: Pick<
  ReturnType<typeof useCanvasTree>,
  | "layout"
  | "concealedNodeIds"
  | "expandedFolders"
  | "selectedNodeId"
  | "selectNode"
> & { revealCard: (card: HTMLElement) => void }) {
  const [lastFocusedId, setLastFocusedId] = React.useState<string>();
  const available = visibleNodes.filter(
    (node) => !concealedNodeIds.has(node.id),
  );
  const tabStopId =
    [lastFocusedId, selectedNodeId].find((id) =>
      available.some((node) => node.id === id),
    ) ?? available[0]?.id;
  return (
    <>
      <div className="canvas-edges" aria-hidden="true">
        {visibleNodes.map((parent) => {
          const children = visibleNodes.filter(
            (node) => node.parentId === parent.id,
          );
          if (children.length === 0) return null;

          const parentX = parent.x + parent.width;
          const childX = children[0].x;
          const parentY = parent.y + edgeAnchorY;
          const childYs = children.map((child) => child.y + edgeAnchorY);
          const middleX = parentX + (childX - parentX) / 2;

          return (
            <React.Fragment key={parent.id}>
              <span
                className="canvas-edge-horizontal"
                data-concealed={
                  children.every((child) => concealedNodeIds.has(child.id)) ||
                  undefined
                }
                style={{
                  left: parentX,
                  top: parentY,
                  width: middleX - parentX,
                  transitionDuration: edgeMoveAndFade,
                }}
              />
              {children.map((child, index) => {
                const childY = childYs[index] ?? parentY;
                const previousY = childYs[index - 1] ?? parentY;
                const isConcealed = concealedNodeIds.has(child.id);

                return (
                  <React.Fragment key={child.id}>
                    {index > 0 ? (
                      <span
                        className="canvas-edge-vertical"
                        data-concealed={isConcealed ? "true" : undefined}
                        style={{
                          left: middleX,
                          top: Math.min(previousY, childY),
                          height: Math.abs(childY - previousY),
                          transitionDuration: `${CARD_FADE_DURATION}ms`,
                        }}
                      />
                    ) : null}
                    <span
                      className="canvas-edge-horizontal"
                      data-concealed={isConcealed ? "true" : undefined}
                      style={{
                        left: middleX,
                        top: childY,
                        width: childX - middleX,
                        transitionDuration: edgeMoveAndFade,
                      }}
                    />
                  </React.Fragment>
                );
              })}
            </React.Fragment>
          );
        })}
      </div>

      {visibleNodes.map((node) => {
        const isFolder = node.kind === "folder";

        return (
          <button
            key={node.id}
            type="button"
            data-node={node.id}
            tabIndex={node.id === tabStopId ? 0 : -1}
            onFocus={(event) => {
              setLastFocusedId(node.id);
              if (event.currentTarget.matches(":focus-visible"))
                revealCard(event.currentTarget);
            }}
            data-kind={node.kind}
            aria-expanded={isFolder ? expandedFolders.has(node.id) : undefined}
            aria-haspopup={isFolder ? undefined : "dialog"}
            data-concealed={concealedNodeIds.has(node.id) ? "true" : undefined}
            disabled={concealedNodeIds.has(node.id)}
            className="canvas-node"
            style={{
              width: node.width,
              height: NODE_HEIGHT,
              transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
              transitionDuration: `${ROW_TRAVEL_DURATION}ms, ${CARD_FADE_DURATION}ms`,
            }}
            onClick={() => selectNode(node.id)}
          >
            <span className="canvas-node-parent">
              <span className="truncate">{node.name}</span>
              {isFolder ? (
                <FolderIcon className="canvas-node-icon" />
              ) : (
                <FileTextIcon className="canvas-node-icon" />
              )}
            </span>
            <span className="canvas-node-copy">
              <strong className="canvas-node-name">{node.title}</strong>
              {node.summary && (
                <span className="canvas-node-subtitle">{node.summary}</span>
              )}
            </span>
          </button>
        );
      })}
    </>
  );
}
