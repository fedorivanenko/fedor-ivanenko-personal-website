import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import type { DocumentNode, FileSystemNode } from "./filesystem";

const cardMetadata = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
});

function readMetadata(source: string, filename: string) {
  try {
    return cardMetadata.parse(parse(source) ?? {});
  } catch (cause) {
    throw new Error(`Invalid card metadata in ${filename}`, { cause });
  }
}

function parseDocument(
  source: string,
  filename: string,
): Pick<DocumentNode, "title" | "summary" | "content"> {
  const title = path.basename(filename, ".md").replaceAll("-", " ");
  const frontmatter = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m;
  const match = source.startsWith("---") ? frontmatter.exec(source) : null;
  if (match?.index === 0) {
    const meta = readMetadata(match[1], filename);
    return {
      title: meta.title ?? title,
      summary: meta.subtitle,
      content: source.slice(match[0].length),
    };
  }
  const lines = source.split(/\r?\n/);
  const summary = lines[0]?.startsWith("> ")
    ? lines.shift()?.slice(2)
    : undefined;
  return { title, summary, content: lines.join("\n") };
}

export async function loadFilesystem(): Promise<FileSystemNode[]> {
  const contentDir = path.join(process.cwd(), "content");
  async function visit(
    id: string,
    parentId?: string,
  ): Promise<FileSystemNode[]> {
    const directory = path.join(contentDir, id);
    const files = await readdir(directory, { withFileTypes: true });
    const metaFile = path.join(directory, ".folder.yaml");
    const meta = files.some(
      (file) => file.isFile() && file.name === ".folder.yaml",
    )
      ? readMetadata(await readFile(metaFile, "utf8"), metaFile)
      : {};
    const order = new Map<string, number>();
    if (files.some((file) => file.isFile() && file.name === ".order")) {
      const source = await readFile(path.join(directory, ".order"), "utf8");
      for (const line of source.split(/\r?\n/)) {
        const name = line.trim();
        if (name && !order.has(name)) order.set(name, order.size);
      }
    }
    const entries = files
      .filter(
        (entry) =>
          !entry.name.startsWith(".") &&
          (entry.isDirectory() ||
            (entry.isFile() && entry.name.endsWith(".md"))),
      )
      .sort(
        (a, b) =>
          (order.get(a.name) ?? order.size) -
            (order.get(b.name) ?? order.size) ||
          a.name.localeCompare(b.name, "en"),
      );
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
            ...parseDocument(source, childId),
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
        title: meta.title ?? path.basename(id).replaceAll("-", " "),
        summary: meta.subtitle,
      },
      ...children.flat(),
    ];
  }
  return visit("fedor");
}
