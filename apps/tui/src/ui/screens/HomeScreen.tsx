import type { SyntaxStyle } from "@opentui/core";
import type { PortfolioContent } from "../../content/types";
import { socialIcon } from "@repo/icons";
import { BG, SELECTED_BG, TEXT_MUTED } from "../theme";

interface HomeScreenProps {
  content: PortfolioContent;
  selected: number;
  syntaxStyle: SyntaxStyle;
}

export function HomeScreen({
  content,
  selected,
  syntaxStyle,
}: HomeScreenProps) {
  return (
    <box flexDirection="column" width="100%" padding={2}>
      <markdown
        content={[
          "# Abhinab Choudhury",
          "",
          "I'm a passionate developer driven by curiosity, creativity, and consistency. I specialize in Web2 technologies, and I'm always exploring ways to build smarter, faster, and more impactful digital products.",
          "",
          "-- Eat. Sleep. Code. Repeat. --",
          "",
          "**Socials** — `j/k` select, `y` copies",
        ].join("\n")}
        syntaxStyle={syntaxStyle}
        conceal
      />
      <box flexDirection="column" width="100%" marginTop={1}>
        {content.socials.map((social, index) => (
          <box
            key={social._id}
            id={`row-home-${index}`}
            width="100%"
            backgroundColor={index === selected ? SELECTED_BG : BG}
            paddingX={1}
          >
            <markdown
              content={`- ${socialIcon(social.name, social.url)} **${social.name}** — ${social.url}`}
              syntaxStyle={syntaxStyle}
              conceal
            />
          </box>
        ))}
      </box>
      <box alignItems="center" marginTop={1}>
        <text fg={TEXT_MUTED}>
          {"`2` Open Source · `3` Experience · `4` Projects · `5` Blog"}
        </text>
      </box>
    </box>
  );
}
