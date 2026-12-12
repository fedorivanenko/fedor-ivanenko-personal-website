import { InlineLinkButton } from "../ui/button";

export default function Footer() {
  return (
    <footer className={["footer", "animate-blur-fade", "stagger-2"].join(" ")}>
      <div className="footer-inner">
        <span className="footer-line">
          <span>{new Date().getFullYear()}</span>
          <span>Talk is cheap, show me your code</span>
        </span>
        <span className="footer-links">
          <InlineLinkButton
            className="footer-muted-link"
            href="https://github.com/fedorivanenko/fedor-ivanenko-personal-website"
          >
            Website Code
          </InlineLinkButton>
          <InlineLinkButton
            className="footer-muted-link"
            href="https://github.com/fedorivanenko/fedor-ivanenko-personal-website/blob/main/license.md"
          >
            MIT
          </InlineLinkButton>
        </span>
      </div>
    </footer>
  );
}
