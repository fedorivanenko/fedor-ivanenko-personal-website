import { Cross1Icon, MinusIcon } from "@radix-ui/react-icons";
import * as React from "react";

import type { DocumentNode } from "@/content/filesystem";
import { DocumentMarkdown } from "./document-markdown";

interface DocumentWindowProps {
  document: DocumentNode;
  active: boolean;
  onMinimize: () => void;
  onClose: () => void;
}

export function DocumentWindow({
  document,
  active,
  onMinimize,
  onClose,
}: DocumentWindowProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!active) return;
    dialog?.showModal();
    return () => dialog?.close();
  }, [active]);
  const [closing, setClosing] = React.useState(false);
  React.useLayoutEffect(() => {
    if (!closing) return;
    let active = true;
    const animations = dialogRef.current?.getAnimations() ?? [];
    Promise.allSettled(animations.map((animation) => animation.finished)).then(
      () => {
        if (active) onClose();
      },
    );
    return () => {
      active = false;
    };
  }, [closing, onClose]);
  const titleId = React.useId();
  const parentPath = `~/${document.parentId}/`;

  return (
    <dialog
      ref={dialogRef}
      className="document-overlay"
      data-closing={closing}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        setClosing(true);
      }}
    >
      <header className="document-window-header">
        <h2 id={titleId} className="document-title">
          <span className="document-path">{parentPath}</span>
          <span className="document-name">{document.name}</span>
        </h2>
        <button
          type="button"
          className="document-close ml-auto"
          title="Minimize"
          aria-label={`Minimize ${document.name}`}
          onClick={onMinimize}
          disabled={closing}
        >
          <MinusIcon className="document-close-icon" />
        </button>
        <button
          type="button"
          className="document-close"
          aria-label={`Close ${document.name}`}
          title="Close"
          onClick={() => setClosing(true)}
        >
          <Cross1Icon className="document-close-icon" />
        </button>
      </header>

      <div className="document-body">
        <DocumentMarkdown source={document.content} />
      </div>
    </dialog>
  );
}
