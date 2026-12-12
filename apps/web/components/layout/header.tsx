import Link from "next/link";

import { BackIcon } from "@/components/icons";

export function ReturnButton({ className }: { className?: string }) {
  return (
    <div
      className={["header-return-shell", className].filter(Boolean).join(" ")}
    >
      <Link href="/" target="_self" className="header-return-link">
        <BackIcon className="header-icon" /> Index
      </Link>
    </div>
  );
}

export function Header() {
  return (
    <header className={["header", "animate-blur-fade", "stagger-0"].join(" ")}>
      <ReturnButton />
    </header>
  );
}
