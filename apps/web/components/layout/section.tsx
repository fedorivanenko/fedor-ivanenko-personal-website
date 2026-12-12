import * as React from "react";

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  className?: string;
  as?: "section" | "div";
  animated?: boolean;
  card?: boolean;
}

function Section({
  className,
  animated = true,
  card = false,
  as = "section",
  ...props
}: SectionProps) {
  const classes = [
    "section",
    animated ? "section-animated" : "",
    card ? "section-card" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return React.createElement(
    as,
    { className: classes, ...props },
    props.children,
  );
}

export { Section };
