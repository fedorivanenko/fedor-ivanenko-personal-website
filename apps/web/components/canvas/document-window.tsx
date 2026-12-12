import { Cross1Icon } from "@radix-ui/react-icons";
import * as React from "react";

import { type DocumentNode, nodeById } from "@/content/filesystem";

export interface WindowPosition {
  x: number;
  y: number;
  z: number;
}

interface DocumentWindowProps {
  document: DocumentNode;
  onClose: () => void;
  mobile?: boolean;
  position?: WindowPosition;
  selected?: boolean;
  onSelect?: () => void;
  onDragStart?: (event: React.PointerEvent<HTMLElement>) => void;
  onDrag?: (event: React.PointerEvent<HTMLElement>) => void;
  onDragEnd?: (event: React.PointerEvent<HTMLElement>) => void;
}

function getDocumentPath(document: DocumentNode): string {
  const names = [document.name];
  let parentId: string | undefined = document.parentId;

  while (parentId) {
    const parent = nodeById.get(parentId);
    if (!parent) break;
    names.unshift(parent.name);
    parentId = parent.parentId;
  }

  return `~/${names.join("")}`;
}

export function DocumentWindow({
  document,
  onClose,
  mobile,
  position,
  selected,
  onSelect,
  onDragStart,
  onDrag,
  onDragEnd,
}: DocumentWindowProps) {
  const titleId = React.useId();
  const fullPath = getDocumentPath(document);
  const parentPath = fullPath.slice(0, -document.name.length);

  return (
    <article
      className={mobile ? "document-mobile-window" : "document-floating-window"}
      style={
        position
          ? { left: position.x, top: position.y, zIndex: position.z }
          : undefined
      }
      data-selected={selected ? "true" : undefined}
      role="dialog"
      aria-modal={mobile ? true : undefined}
      aria-labelledby={titleId}
      onPointerDown={onSelect}
    >
      <header
        className="document-window-header"
        onPointerDown={onDragStart}
        onPointerMove={onDrag}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
      >
        <h2 id={titleId} className="document-title">
          <span className="document-path">{parentPath}</span>
          <span className="document-name">{document.name}</span>
        </h2>
        <button
          type="button"
          className="document-close"
          aria-label={`Close ${document.name}`}
          title="Close"
          onClick={onClose}
        >
          <Cross1Icon className="document-close-icon" />
        </button>
      </header>

      <div className="document-body">
        <p className="document-copy">{document.content}</p>
        {document.links ? (
          <ul className="document-links">
            {document.links.map((link) => (
              <li key={link.href}>
                <a
                  className="document-link"
                  href={link.href}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
