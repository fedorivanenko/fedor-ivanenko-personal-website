import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { DocumentNode, FileSystemNode } from "./filesystem";

function parseDocument(
  source: string,
): Pick<DocumentNode, "summary" | "content"> {
  const lines = source.split(/\r?\n/);
  const summary = lines[0]?.startsWith("> ")
    ? lines.shift()?.slice(2)
    : undefined;
  return { summary, content: lines.join("\n") };
}

export async function loadFilesystem(): Promise<FileSystemNode[]> {
  const contentDir = path.join(process.cwd(), "content");
  async function visit(
    id: string,
    parentId?: string,
  ): Promise<FileSystemNode[]> {
    const entries = (
      await readdir(path.join(contentDir, id), { withFileTypes: true })
    )
      .filter(
        (entry) =>
          !entry.name.startsWith(".") &&
          (entry.isDirectory() ||
            (entry.isFile() && entry.name.endsWith(".md"))),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "en"));
    const children = await Promise.all(
      entries.map(async (entry): Promise<FileSystemNode[]> => {
        const childId = `${id}/${entry.name}`;
        if (entry.isDirectory()) return visit(childId, id);
        const source = await readFile(path.join(contentDir, childId), "utf8");
        return [
          {
            kind: "document",
            id: childId,
            parentId: id,
            name: entry.name,
            title: path.basename(entry.name, ".md").replaceAll("-", " "),
            ...parseDocument(source),
          },
        ];
      }),
    );
    return [
      {
        kind: "folder",
        id,
        parentId,
        name: `${path.basename(id)}/`,
        title: parentId
          ? path.basename(id).replaceAll("-", " ")
          : "Fedor Ivanenko",
        summary: parentId ? undefined : "I build AI agents",
      },
      ...children.flat(),
    ];
  }
  return visit("fedor");
}
