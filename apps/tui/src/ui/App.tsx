import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ScrollBoxRenderable, TabSelectRenderable } from "@opentui/core";
import { useKeyboard, useRenderer } from "@opentui/react";
import type { PortfolioContent } from "../content/types";
import { fromOpenTuiKey, type Key } from "../tui/key-event";
import {
  initialModel,
  SCREENS,
  update,
  type Model,
  type ScreenId,
} from "../tui/model";
import { rowsFor } from "./rows";
import { BlogScreen } from "./screens/BlogScreen";
import { ExperienceScreen } from "./screens/ExperienceScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { OpenSourceScreen } from "./screens/OpenSourceScreen";
import { ProjectsScreen } from "./screens/ProjectsScreen";
import {
  BG,
  MAX_CONTENT_WIDTH,
  MIN_HEIGHT,
  MIN_WIDTH,
  TEXT,
  TEXT_FAINT,
  TEXT_MUTED,
  YEAR,
  createSyntaxStyle,
} from "./theme";
import { useScrollSelectedIntoView, useTerminalSize } from "./useTerminalSize";

const TABS: { id: ScreenId; name: string; description: string }[] = [
  { id: "home", name: "Home", description: "Intro & socials" },
  { id: "opensource", name: "Open Source", description: "PR contributions" },
  { id: "experience", name: "Experience", description: "Career timeline" },
  { id: "projects", name: "Projects", description: "Selected work" },
  { id: "blog", name: "Blog", description: "Recent writing" },
];

function reducer(content: PortfolioContent) {
  return (model: Model, key: Key): Model => {
    const next: Model = { ...model, selected: { ...model.selected } };
    return update(next, key, content);
  };
}

export function App({
  content,
  onQuit,
}: {
  content: PortfolioContent;
  onQuit: () => void;
}) {
  const renderer = useRenderer();
  const tabsRef = useRef<TabSelectRenderable>(null);
  const scrollRef = useRef<ScrollBoxRenderable>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [width, height] = useTerminalSize(renderer);
  const [model, dispatch] = useReducer(reducer(content), undefined, () =>
    initialModel(renderer.width, renderer.height),
  );
  const syntaxStyle = useMemo(() => createSyntaxStyle(renderer), [renderer]);

  useEffect(() => {
    if (model.quit) onQuit();
  }, [model.quit, onQuit]);

  useEffect(() => {
    tabsRef.current?.setSelectedIndex(SCREENS.indexOf(model.screen));
  }, [model.screen]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(t);
  }, [copied]);

  const { title, rows } = rowsFor(model, content);
  const selected = model.selected[model.screen];
  const selectedLink = rows[selected]?.link;

  useScrollSelectedIntoView(scrollRef, model.screen, selected, model.expanded);

  useKeyboard((event) => {
    if (event.eventType === "release") return;
    const key = fromOpenTuiKey(event);
    if (key.type === "char" && key.char === "y") {
      if (selectedLink) {
        try {
          if (renderer.copyToClipboardOSC52(selectedLink))
            setCopied(`Copied: ${selectedLink}`);
        } catch {
          setCopied(selectedLink);
        }
      }
      return;
    }
    setCopied(null);
    dispatch(key);
  });

  if (width < MIN_WIDTH || height < MIN_HEIGHT) {
    return (
      <box
        width="100%"
        height="100%"
        alignItems="center"
        justifyContent="center"
        backgroundColor={BG}
      >
        <text
          fg={TEXT}
        >{`Terminal too small (${width}x${height}).\nResize to at least ${MIN_WIDTH}x${MIN_HEIGHT}.\nPress q to exit.`}</text>
      </box>
    );
  }

  const contentWidth = Math.min(width - 6, MAX_CONTENT_WIDTH);
  const bodyHeight = Math.max(8, Math.min(height - 10, 30));
  const tabWidth = Math.max(12, Math.floor(contentWidth / TABS.length) - 2);
  const screenProps = { content, model, syntaxStyle };

  return (
    <box
      width="100%"
      height="100%"
      alignItems="center"
      justifyContent="center"
      backgroundColor={BG}
    >
      <box flexDirection="column" width={contentWidth}>
        <box alignItems="center" flexShrink={0}>
          <tab-select
            ref={tabsRef}
            width={tabWidth * TABS.length}
            tabWidth={tabWidth}
            options={TABS.map((t) => ({
              name: t.name,
              description: t.description,
            }))}
            backgroundColor={BG}
            focusedBackgroundColor={BG}
            focusedTextColor={TEXT}
            selectedBackgroundColor={BG}
            selectedTextColor={TEXT}
            selectedDescriptionColor={TEXT}
            textColor={TEXT_MUTED}
            showDescription={false}
            showScrollArrows={false}
            showUnderline
            wrapSelection
          />
        </box>

        <box alignItems="center" flexShrink={0} marginTop={1} height={1}>
          <text fg={TEXT}>{title || "Home"}</text>
        </box>

        <box alignItems="center" flexShrink={0} height={1}>
          <text fg={TEXT_FAINT}>
            {model.screen === "opensource" || model.screen === "projects"
              ? "press y to copy link"
              : ""}
          </text>
        </box>

        <scrollbox
          key={model.screen}
          ref={scrollRef}
          height={bodyHeight}
          flexShrink={0}
          focused={false}
          backgroundColor={BG}
          verticalScrollbarOptions={{
            showArrows: false,
            trackOptions: { foregroundColor: TEXT_FAINT, backgroundColor: BG },
          }}
        >
          {model.screen === "home" && (
            <HomeScreen
              content={content}
              selected={selected}
              syntaxStyle={syntaxStyle}
            />
          )}
          {model.screen === "opensource" && (
            <OpenSourceScreen {...screenProps} />
          )}
          {model.screen === "experience" && (
            <ExperienceScreen {...screenProps} />
          )}
          {model.screen === "projects" && <ProjectsScreen {...screenProps} />}
          {model.screen === "blog" && <BlogScreen {...screenProps} />}
        </scrollbox>

        <box alignItems="center" flexShrink={0} marginTop={1} height={1}>
          <text fg={copied ? TEXT : TEXT_MUTED} height={1}>
            {copied ??
              "↑/↓ j/k move · Enter details · y copy link · ←/→ Tab screen · 1-5 jump · Esc home · q quit"}
          </text>
        </box>
        <box alignItems="center" flexShrink={0} height={1}>
          <text fg={TEXT_FAINT}>{`Portfolio © ${YEAR}`}</text>
        </box>
      </box>
    </box>
  );
}
