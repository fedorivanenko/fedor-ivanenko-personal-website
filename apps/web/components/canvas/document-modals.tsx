import * as React from "react";
import type { DocumentNode } from "@/content/filesystem";
import { DocumentWindow, type WindowPosition } from "./document-window";

const WINDOW_WIDTH = 480;
const WINDOW_MARGIN = 16;
const VISIBLE_HEADER_HEIGHT = 80;

interface DocumentModalsProps {
  documents: DocumentNode[];
  onClose: (documentId: string) => void;
  onActivate: (documentId: string) => void;
}

function getInitialPosition(index: number, z: number): WindowPosition {
  const step = (index % 7) * 28;
  const maxX = Math.max(
    WINDOW_MARGIN,
    window.innerWidth - WINDOW_WIDTH - WINDOW_MARGIN,
  );

  return {
    x: Math.min(
      maxX,
      Math.max(WINDOW_MARGIN, (window.innerWidth - WINDOW_WIDTH) / 2 + step),
    ),
    y: Math.min(window.innerHeight - VISIBLE_HEADER_HEIGHT, 48 + step),
    z,
  };
}

export function DocumentModals({
  documents,
  onClose,
  onActivate,
}: DocumentModalsProps) {
  const currentDocument = documents.at(-1);
  const documentIds = documents.map((document) => document.id).join(",");
  const zIndexRef = React.useRef(0);
  const dragRef = React.useRef<{
    documentId: string;
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [positions, setPositions] = React.useState<
    Record<string, WindowPosition>
  >({});
  const [selectedDocumentId, setSelectedDocumentId] = React.useState<string>();

  const bringToFront = React.useCallback(
    (documentId: string) => {
      const nextZ = ++zIndexRef.current;
      setSelectedDocumentId(documentId);
      onActivate(documentId);
      setPositions((current) => ({
        ...current,
        [documentId]: current[documentId]
          ? { ...current[documentId], z: nextZ }
          : getInitialPosition(Object.keys(current).length, nextZ),
      }));
    },
    [onActivate],
  );

  React.useLayoutEffect(() => {
    const ids = documentIds ? documentIds.split(",") : [];
    setPositions((current) => {
      const next: Record<string, WindowPosition> = {};
      ids.forEach((documentId, index) => {
        next[documentId] =
          current[documentId] ?? getInitialPosition(index, ++zIndexRef.current);
      });
      return next;
    });

    const nextCurrentId = ids.at(-1);
    if (nextCurrentId) bringToFront(nextCurrentId);
    else setSelectedDocumentId(undefined);
  }, [bringToFront, documentIds]);

  React.useEffect(() => {
    if (!currentDocument) return;

    const closeCurrent = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onClose(selectedDocumentId ?? currentDocument.id);
    };

    window.addEventListener("keydown", closeCurrent);
    return () => window.removeEventListener("keydown", closeCurrent);
  }, [currentDocument, onClose, selectedDocumentId]);

  React.useEffect(() => {
    const keepWindowsVisible = () => {
      setPositions((current) =>
        Object.fromEntries(
          Object.entries(current).map(([documentId, position]) => [
            documentId,
            {
              ...position,
              x: Math.min(
                Math.max(
                  WINDOW_MARGIN,
                  window.innerWidth - WINDOW_WIDTH - WINDOW_MARGIN,
                ),
                Math.max(WINDOW_MARGIN, position.x),
              ),
              y: Math.min(
                window.innerHeight - VISIBLE_HEADER_HEIGHT,
                Math.max(0, position.y),
              ),
            },
          ]),
        ),
      );
    };

    window.addEventListener("resize", keepWindowsVisible);
    return () => window.removeEventListener("resize", keepWindowsVisible);
  }, []);

  function startDrag(
    event: React.PointerEvent<HTMLElement>,
    documentId: string,
  ) {
    if ((event.target as HTMLElement).closest("button")) return;

    event.stopPropagation();
    const position = positions[documentId];
    if (!position) return;

    bringToFront(documentId);
    dragRef.current = {
      documentId,
      pointerId: event.pointerId,
      offsetX: event.clientX - position.x,
      offsetY: event.clientY - position.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function dragWindow(event: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const maxX = Math.max(
      WINDOW_MARGIN,
      window.innerWidth - WINDOW_WIDTH - WINDOW_MARGIN,
    );
    const x = Math.min(
      maxX,
      Math.max(WINDOW_MARGIN, event.clientX - drag.offsetX),
    );
    const y = Math.min(
      window.innerHeight - VISIBLE_HEADER_HEIGHT,
      Math.max(0, event.clientY - drag.offsetY),
    );

    setPositions((current) => ({
      ...current,
      [drag.documentId]: { ...current[drag.documentId], x, y },
    }));
  }

  function endDrag(event: React.PointerEvent<HTMLElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  if (!currentDocument) return null;

  return (
    <>
      <div className="document-mobile-layer">
        <DocumentWindow
          key={currentDocument.id}
          document={currentDocument}
          onClose={() => onClose(currentDocument.id)}
          mobile
        />
      </div>

      <div className="document-desktop-layer">
        {documents.map((document) => (
          <DocumentWindow
            key={document.id}
            document={document}
            position={positions[document.id]}
            selected={selectedDocumentId === document.id}
            onSelect={() => bringToFront(document.id)}
            onClose={() => onClose(document.id)}
            onDragStart={(event) => startDrag(event, document.id)}
            onDrag={dragWindow}
            onDragEnd={endDrag}
          />
        ))}
      </div>
    </>
  );
}
