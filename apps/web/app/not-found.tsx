import { Article } from "@/components/layout/article";
import { Section } from "@/components/layout/section";
import { InlineLinkButton } from "@/components/ui/button";

export default function defaultNotFound() {
  return (
    <Article className="not-found-container">
      <Section>
        <h1 className="not-found-title">404</h1>
        <div className="not-found-copy">
          <p>There is no such page</p>
          <p>
            Return to{" "}
            <InlineLinkButton href="/" target="_self">
              index
            </InlineLinkButton>
          </p>
        </div>
      </Section>
    </Article>
  );
}
