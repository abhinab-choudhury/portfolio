import type { SyntaxStyle } from "@opentui/core";
import type { PortfolioContent } from "../../content/types";
import type { Model, ScreenId } from "../../tui/model";
import { rowsFor, type Row } from "../rows";
import {
  BG,
  BORDER,
  SELECTED_BG,
  TEXT,
  TEXT_FAINT,
  TEXT_MUTED,
  TEXT_SECONDARY,
} from "../theme";

export interface ScreenProps {
  content: PortfolioContent;
  model: Model;
  syntaxStyle: SyntaxStyle;
}

interface ListScreenProps extends ScreenProps {
  screen: ScreenId;
}

function stripMarkdown(text: string): string {
  return text.replace(/[#>*_`]/g, "").trim();
}

function RowPreview({ screen, row }: { screen: ScreenId; row: Row }) {
  if (screen !== "projects" && screen !== "blog") return null;
  return (
    <box flexDirection="column">
      <text fg={TEXT_MUTED} height={1}>
        {`  ${stripMarkdown(row.detail[0] ?? "")}`}
      </text>
      {screen === "blog" && (
        <text fg={TEXT_FAINT}>{`  ${row.detail[1] ?? ""}`}</text>
      )}
    </box>
  );
}

export function ListScreen({
  screen,
  content,
  model,
  syntaxStyle,
}: ListScreenProps) {
  const { rows } = rowsFor(model, content);
  const selected = model.selected[model.screen];

  if (rows.length === 0) {
    return (
      <box alignItems="center" width="100%">
        <text fg={TEXT_MUTED}>
          {screen === "projects"
            ? "Projects coming soon."
            : "Nothing here yet — publish content in Sanity Studio."}
        </text>
      </box>
    );
  }

  return (
    <box flexDirection="column" width="100%" padding={2}>
      {rows.map((row, index) => {
        const isSelected = index === selected;
        const isExpanded = isSelected && model.expanded;
        return (
          <box
            key={`${row.title}-${index}`}
            id={`row-${screen}-${index}`}
            flexDirection="column"
            width="100%"
            backgroundColor={isSelected ? SELECTED_BG : BG}
            paddingX={2}
            paddingY={1}
            marginBottom={1}
          >
            <text fg={isSelected ? TEXT : TEXT_SECONDARY}>
              {`${isSelected ? "›" : " "} ${row.title}`}
            </text>
            {!isExpanded && <RowPreview screen={screen} row={row} />}
            {isExpanded && (
              <box
                id={`expanded-${screen}-${index}`}
                marginTop={1}
                marginLeft={2}
                marginRight={1}
                border
                borderStyle="single"
                borderColor={BORDER}
                paddingX={2}
                paddingY={1}
              >
                <markdown
                  content={row.detail.join("\n\n")}
                  syntaxStyle={syntaxStyle}
                  conceal
                  width="100%"
                />
              </box>
            )}
          </box>
        );
      })}
    </box>
  );
}
