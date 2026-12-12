import { FileTextIcon } from "@radix-ui/react-icons";
import * as React from "react";
import { FolderIcon } from "@/components/icons";
import { NODE_HEIGHT } from "@/content/filesystem";
import { CARD_FADE_DURATION, ROW_TRAVEL_DURATION } from "./constants";
import type { useCanvasTree } from "./use-canvas-tree";

const edgeMoveAndFade = `${ROW_TRAVEL_DURATION}ms, ${ROW_TRAVEL_DURATION}ms, ${ROW_TRAVEL_DURATION}ms, ${CARD_FADE_DURATION}ms`;

export function CanvasTree({
  layout: { nodes: visibleNodes },
  concealedNodeIds,
  expandedFolders,
  selectedNodeId,
  selectNode,
}: Pick<
  ReturnType<typeof useCanvasTree>,
  | "layout"
  | "concealedNodeIds"
  | "expandedFolders"
  | "selectedNodeId"
  | "selectNode"
>) {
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
          const parentY = parent.y + NODE_HEIGHT / 2;
          const childYs = children.map((child) => child.y + NODE_HEIGHT / 2);
          const middleX = parentX + (childX - parentX) / 2;

          return (
            <React.Fragment key={parent.id}>
              <span
                className="canvas-edge-horizontal"
                data-concealed={children.every((child) => concealedNodeIds.has(child.id)) || undefined}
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
        const isExpanded = expandedFolders.has(node.id);

        return (
          <button
            key={node.id}
            type="button"
            data-node="true"
            data-kind={node.kind}
            data-selected={selectedNodeId === node.id ? "true" : undefined}
            data-concealed={concealedNodeIds.has(node.id) ? "true" : undefined}
            disabled={concealedNodeIds.has(node.id)}
            className="canvas-node"
            style={{
              width: node.width,
              transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
              transitionDuration: `${ROW_TRAVEL_DURATION}ms, ${CARD_FADE_DURATION}ms`,
            }}
            onClick={() => selectNode(node.id)}
          >
            {isFolder ? (
              <FolderIcon className="canvas-node-icon" />
            ) : (
              <FileTextIcon className="canvas-node-icon" />
            )}
            <span className="canvas-node-parent">
              <span>{node.parentId ?? "~"}</span>
            </span>
            <strong className="canvas-node-name">{node.name}</strong>
            <span className="canvas-node-summary">
              <span>{node.summary}</span>
              {isFolder ? <span>{isExpanded ? "OPEN" : "CLOSED"}</span> : null}
            </span>
          </button>
        );
      })}
    </>
  );
}
