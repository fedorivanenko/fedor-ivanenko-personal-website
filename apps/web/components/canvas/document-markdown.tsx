import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function DocumentMarkdown({ source }: { source: string }) {
  return (
    <article className="document-markdown">
      <Markdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, href, ...props }) => {
            const external = /^https?:\/\//i.test(href ?? "");
            return (
              <a
                {...props}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
                onClick={(event) => {
                  if (!href?.startsWith("#") || href.startsWith("#/")) return;
                  const article = event.currentTarget.closest("article");
                  const target = article?.querySelector(
                    `#${CSS.escape(href.slice(1))}`,
                  );
                  if (target) {
                    event.preventDefault();
                    target.scrollIntoView({ block: "nearest" });
                  }
                }}
              />
            );
          },
        }}
      >
        {source}
      </Markdown>
    </article>
  );
}
