import * as React from "react";
import {
  type FileSystemNode,
  layoutVisibleNodes,
  type PositionedNode,
} from "@/content/filesystem";
import {
  CARD_FADE_DURATION,
  ROW_TRAVEL_DURATION,
  TREE_MOTION_LEAD,
} from "./constants";
import { readSelection, writeSelection } from "./selection-route";

export function useCanvasTree(nodes: FileSystemNode[]) {
  const nodeById = React.useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodes],
  );
  const animationTimersRef = React.useRef(
    new Set<ReturnType<typeof setTimeout>>(),
  );
  const [selectedNodeId, setSelectedNodeId] = React.useState(
    nodes[0]?.id ?? "",
  );
  const [activeDocumentId, setActiveDocumentId] = React.useState<string | null>(
    null,
  );
  const [openDocumentIds, setOpenDocumentIds] = React.useState<string[]>([]);
  const [expandedFolders, setExpandedFolders] = React.useState(
    () => new Set(nodes[0]?.kind === "folder" ? [nodes[0].id] : []),
  );
  const [hiddenNodeIds, setHiddenNodeIds] = React.useState(
    () => new Set<string>(),
  );
  const [concealedNodeIds, setConcealedNodeIds] = React.useState(
    () => new Set<string>(),
  );

  const layout = React.useMemo(
    () => layoutVisibleNodes(nodes, expandedFolders, hiddenNodeIds),
    [nodes, expandedFolders, hiddenNodeIds],
  );
  const visibleNodes = layout.nodes;
  // Keep departing cards painted while their former rows start collapsing.
  const [exitingNodes, setExitingNodes] = React.useState<PositionedNode[]>([]);
  const openDocuments = openDocumentIds.flatMap((documentId) => {
    const node = nodeById.get(documentId);
    return node?.kind === "document" ? [node] : [];
  });

  React.useEffect(
    () => () => {
      for (const timer of animationTimersRef.current) clearTimeout(timer);
    },
    [],
  );

  React.useEffect(() => {
    function restoreSelection() {
      const id = readSelection();
      const node = (id && nodeById.get(id)) || nodes[0];
      if (!node) return;
      for (const timer of animationTimersRef.current) clearTimeout(timer);
      animationTimersRef.current.clear();
      setExitingNodes([]);
      setHiddenNodeIds(new Set());
      setConcealedNodeIds(new Set());
      const expanded = new Set<string>();
      let parentId = node.parentId;
      while (parentId) {
        expanded.add(parentId);
        parentId = nodeById.get(parentId)?.parentId;
      }
      if (node.kind === "folder") expanded.add(node.id);
      setExpandedFolders(expanded);
      setSelectedNodeId(node.id);
      setActiveDocumentId(node.kind === "document" ? node.id : null);
      if (node.kind === "document") {
        setOpenDocumentIds((current) =>
          current.includes(node.id) ? current : [...current, node.id],
        );
      }
    }
    restoreSelection();
    window.addEventListener("hashchange", restoreSelection);
    return () => window.removeEventListener("hashchange", restoreSelection);
  }, [nodeById, nodes]);

  function scheduleAnimation(delay: number, callback: () => void) {
    const timer = setTimeout(() => {
      callback();
      animationTimersRef.current.delete(timer);
    }, delay);
    animationTimersRef.current.add(timer);
  }

  function selectNode(nodeId: string) {
    const node = nodeById.get(nodeId);
    if (!node) return;

    writeSelection(nodeId);
    setSelectedNodeId(nodeId);
    if (node.kind === "document") {
      setActiveDocumentId(nodeId);
      setOpenDocumentIds((current) => [
        ...current.filter((documentId) => documentId !== nodeId),
        nodeId,
      ]);
      return;
    }

    if (animationTimersRef.current.size > 0) return;

    const nextExpandedFolders = new Set(expandedFolders);
    const isExpanding = !nextExpandedFolders.has(nodeId);
    if (isExpanding) nextExpandedFolders.add(nodeId);
    else nextExpandedFolders.delete(nodeId);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setExpandedFolders(nextExpandedFolders);
      return;
    }

    const nextVisibleNodes = layoutVisibleNodes(
      nodes,
      nextExpandedFolders,
    ).nodes;
    const currentNodeIds = new Set(
      visibleNodes.map((visibleNode) => visibleNode.id),
    );
    const nextNodeIds = new Set(
      nextVisibleNodes.map((visibleNode) => visibleNode.id),
    );
    const rowDuration = ROW_TRAVEL_DURATION;

    if (isExpanding) {
      const addedNodeIds = nextVisibleNodes
        .filter((visibleNode) => !currentNodeIds.has(visibleNode.id))
        .map((visibleNode) => visibleNode.id);
      const initiallyHiddenNodeIds = addedNodeIds.slice(2);

      setHiddenNodeIds(
        (current) => new Set([...current, ...initiallyHiddenNodeIds]),
      );
      setConcealedNodeIds(new Set(addedNodeIds));
      setExpandedFolders(nextExpandedFolders);

      addedNodeIds.forEach((addedNodeId, index) => {
        const nextReservedNodeId = addedNodeIds[index + 2];
        if (nextReservedNodeId)
          scheduleAnimation((index + 1) * rowDuration, () => {
            setHiddenNodeIds((current) => {
              const next = new Set(current);
              next.delete(nextReservedNodeId);
              return next;
            });
          });
        scheduleAnimation(index * rowDuration + TREE_MOTION_LEAD, () => {
          setConcealedNodeIds((current) => {
            const next = new Set(current);
            next.delete(addedNodeId);
            return next;
          });
        });
      });
      return;
    }

    const removedNodeIds = visibleNodes
      .filter((visibleNode) => !nextNodeIds.has(visibleNode.id))
      .map((visibleNode) => visibleNode.id)
      .reverse();

    removedNodeIds.forEach((removedNodeId, index) => {
      scheduleAnimation(index * rowDuration, () => {
        setConcealedNodeIds((current) => new Set([...current, removedNodeId]));
      });
      const fadeEnd = index * rowDuration + CARD_FADE_DURATION;
      scheduleAnimation(fadeEnd - TREE_MOTION_LEAD, () => {
        const card = visibleNodes.find((node) => node.id === removedNodeId);
        if (card) setExitingNodes((current) => [...current, card]);
        setHiddenNodeIds((current) => new Set([...current, removedNodeId]));
      });
      scheduleAnimation(fadeEnd, () => {
        setExitingNodes((current) =>
          current.filter((node) => node.id !== removedNodeId),
        );
      });
    });
    scheduleAnimation(
      removedNodeIds.length * rowDuration + CARD_FADE_DURATION,
      () => {
        setExpandedFolders(nextExpandedFolders);
        setConcealedNodeIds(new Set());
        setHiddenNodeIds((current) => {
          const next = new Set(current);
          for (const removedNodeId of removedNodeIds)
            next.delete(removedNodeId);
          return next;
        });
      },
    );
  }
  function minimizeDocument() {
    const parentId =
      activeDocumentId && nodeById.get(activeDocumentId)?.parentId;
    if (parentId) {
      writeSelection(parentId);
      setSelectedNodeId(parentId);
    }
    setActiveDocumentId(null);
  }
  function closeDocument(id: string) {
    if (activeDocumentId === id) minimizeDocument();
    setOpenDocumentIds((current) => current.filter((openId) => openId !== id));
  }
  return {
    layout,
    exitingNodes,
    selectedNodeId,
    selectNode,
    openDocuments,
    activeDocumentId,
    minimizeDocument,
    closeDocument,
    expandedFolders,
    concealedNodeIds,
  };
}
