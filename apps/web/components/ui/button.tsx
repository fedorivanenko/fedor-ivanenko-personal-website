import { ExternalLinkIcon } from "@radix-ui/react-icons";
import { Slot } from "@radix-ui/react-slot";
import Link from "next/link";
import * as React from "react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "tiny" | "sm" | "lg" | "icon" | "inline";
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      asChild = false,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const classes = [
      size === "inline" || variant === "link" ? "button-link-button" : "button",
      size === "inline" ? "button-inline" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return <Comp className={classes} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export interface InlineLinkButtonProps
  extends Omit<
      ButtonProps,
      keyof React.AnchorHTMLAttributes<HTMLAnchorElement> | "asChild"
    >,
    React.ComponentProps<typeof Link> {}

function InlineLinkButton({
  href,
  target = "_blank",
  children,
  className,
  ...props
}: InlineLinkButtonProps) {
  const isExternal = typeof href === "string" && /^https?:\/\//.test(href);

  return (
    <Button className={className} variant="link" size="inline" asChild>
      <Link href={href} target={target} {...props}>
        {children}
        {isExternal ? (
          <ExternalLinkIcon
            className="button-external-icon"
            aria-hidden="true"
          />
        ) : null}
      </Link>
    </Button>
  );
}

export { Button, InlineLinkButton };
