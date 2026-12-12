import { Article } from "@/components/layout/article";
import { Section } from "@/components/layout/section";

export default function PlayGlassButtonPage() {
  return (
    <Article>
      <Section card className="glass-button-card">
        <button className="glass-button" type="button">
          <span data-text="Hello">Hello</span>
        </button>
      </Section>
    </Article>
  );
}
