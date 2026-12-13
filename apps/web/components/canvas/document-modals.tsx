import type { DocumentNode } from "@/content/filesystem";
import { DocumentWindow } from "./document-window";

interface DocumentModalsProps {
  documents: DocumentNode[];
  activeId: string | null;
  onMinimize: () => void;
  onRestore: (id: string) => void;
  onClose: (id: string) => void;
}

export function DocumentModals({
  documents,
  activeId,
  onMinimize,
  onRestore,
  onClose,
}: DocumentModalsProps) {
  const minimized = documents.filter((doc) => doc.id !== activeId);
  return (
    <>
      {minimized.length > 0 && (
        <nav aria-label="Minimized documents" className="document-stack">
          {minimized.map((doc) => (
            <button
              key={doc.id}
              type="button"
              className="document-stack-item"
              title={`Restore ${doc.id}`}
              aria-label={`Restore ${doc.id}`}
              onClick={() => onRestore(doc.id)}
            >
              {doc.name}
            </button>
          ))}
        </nav>
      )}
      {documents.map((doc) => (
        <DocumentWindow
          key={doc.id}
          document={doc}
          active={doc.id === activeId}
          onMinimize={onMinimize}
          onClose={() => onClose(doc.id)}
        />
      ))}
    </>
  );
}
