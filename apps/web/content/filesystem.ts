export const GRID_SIZE = 20;
export const NODE_WIDTH = GRID_SIZE * 14;
export const NODE_HEIGHT = GRID_SIZE * 6;

const COLUMN_GAP = GRID_SIZE * 6;
const ROW_GAP = GRID_SIZE;
const WORLD_PADDING = GRID_SIZE * 3;

interface BaseNode {
  id: string;
  parentId?: string;
  name: string;
  summary: string;
}

export interface FolderNode extends BaseNode {
  kind: "folder";
}

export interface DocumentNode extends BaseNode {
  kind: "document";
  parentId: string;
  content: string;
  links?: { href: string; label: string }[];
}

export type FileSystemNode = FolderNode | DocumentNode;

export type PositionedNode = FileSystemNode & {
  x: number;
  y: number;
  width: number;
};

export function layoutVisibleNodes(
  nodes: FileSystemNode[],
  expandedFolders: Set<string>,
  hiddenNodeIds: Set<string> = new Set(),
): {
  nodes: PositionedNode[];
  width: number;
  height: number;
} {
  const childrenByParentId = new Map<string, FileSystemNode[]>();
  for (const node of nodes) {
    if (!node.parentId) continue;
    const children = childrenByParentId.get(node.parentId) ?? [];
    children.push(node);
    childrenByParentId.set(node.parentId, children);
  }

  const positions = new Map<string, PositionedNode>();
  let lastRowY = WORLD_PADDING;
  let maximumVisibleDepth = 0;

  function placeNode(node: FileSystemNode, depth: number, y: number) {
    maximumVisibleDepth = Math.max(maximumVisibleDepth, depth);
    positions.set(node.id, {
      ...node,
      x: WORLD_PADDING + depth * (NODE_WIDTH + COLUMN_GAP),
      y,
      width: NODE_WIDTH,
    });

    const children =
      node.kind === "folder" && expandedFolders.has(node.id)
        ? (childrenByParentId.get(node.id) ?? []).filter(
            (child) => !hiddenNodeIds.has(child.id),
          )
        : [];
    children.forEach((child, index) => {
      if (index > 0) lastRowY += NODE_HEIGHT + ROW_GAP;
      placeNode(child, depth + 1, index === 0 ? y : lastRowY);
    });
  }

  const roots = nodes.filter(
    (node) => !node.parentId && !hiddenNodeIds.has(node.id),
  );
  roots.forEach((root, index) => {
    if (index > 0) lastRowY += NODE_HEIGHT + ROW_GAP;
    placeNode(root, 0, lastRowY);
  });

  return {
    nodes: nodes.flatMap((node) => {
      const positionedNode = positions.get(node.id);
      return positionedNode ? [positionedNode] : [];
    }),
    width:
      WORLD_PADDING * 2 +
      (maximumVisibleDepth + 1) * NODE_WIDTH +
      maximumVisibleDepth * COLUMN_GAP,
    height: Math.max(
      NODE_HEIGHT + WORLD_PADDING * 2,
      lastRowY + NODE_HEIGHT + WORLD_PADDING,
    ),
  };
}
