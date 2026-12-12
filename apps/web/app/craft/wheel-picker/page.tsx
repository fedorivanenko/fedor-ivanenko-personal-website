import { Article } from "@/components/layout/article";
import { Section } from "@/components/layout/section";
import { InlineLinkButton } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

import { Example } from "./example";

export default function Page() {
  return (
    <Article>
      <h1
        className={["animate-blur-fade stagger-0", "wheel-picker-title"].join(
          " ",
        )}
      >
        Wheel Picker
      </h1>
      <Section>
        <p>
          React component made with{" "}
          <span className="wheel-picker-inline">
            <InlineLinkButton href="https://react-spring.dev/docs">
              @react-spring
            </InlineLinkButton>{" "}
            and{" "}
            <InlineLinkButton href="https://use-gesture.netlify.app/docs/">
              @use-gesture
            </InlineLinkButton>
          </span>
          .
        </p>
        <ul className="wheel-picker-copy-list">
          <li>Validation, a11y, and keyboard controls are included.</li>
          <li>
            Compatible&nbsp;with&nbsp;
            <InlineLinkButton href="https://ui.shadcn.com/docs">
              shadcn-ui
            </InlineLinkButton>{" "}
            and{" "}
            <InlineLinkButton href="https://base-ui.com/react/overview/quick-start">
              base-ui
            </InlineLinkButton>
            .
          </li>
        </ul>
        <p>
          Source lives in the{" "}
          <InlineLinkButton href="https://github.com/fedorivanenko/fedor-ivanenko-personal-website/tree/main/packages/wheel-picker">
            GitHub repo
          </InlineLinkButton>
          .
        </p>
      </Section>
      <Section card className="wheel-picker-example-card">
        <Example />
        <KbdGroup className="wheel-picker-kbd-group">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          <Kbd>Esc</Kbd>
        </KbdGroup>
      </Section>
    </Article>
  );
}
