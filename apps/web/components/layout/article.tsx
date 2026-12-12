import type { HTMLAttributes } from "react";

function Article({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <article
      className={["article", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export { Article };
