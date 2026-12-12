import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { DocumentNode, FileSystemNode } from "./filesystem";

function parseDocument(
  source: string,
): Pick<DocumentNode, "summary" | "content" | "links"> {
  const lines = source.trim().split(/\r?\n/);
  const summary = lines[0]?.startsWith("> ")
    ? lines.shift()?.slice(2)
    : undefined;
  const links = [];
  const body = [];
  for (const line of lines) {
    const link = /^- \[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s]+)\)$/.exec(
      line,
    );
    if (link) links.push({ label: link[1], href: link[2] });
    else body.push(line);
  }
  return {
    summary: summary ?? "Markdown document",
    content: body.join("\n").trim(),
    links,
  };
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
        summary: `${entries.length} ${entries.length === 1 ? "item" : "items"}`,
      },
      ...children.flat(),
    ];
  }
  return visit("fedor");
}
