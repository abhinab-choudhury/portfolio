import type { Key } from "./key-event";
import type { PortfolioContent } from "../content/types";

export const SCREENS = [
  "home",
  "opensource",
  "experience",
  "projects",
  "blog",
] as const;
export type ScreenId = (typeof SCREENS)[number];

export interface Model {
  screen: ScreenId;
  selected: Record<ScreenId, number>;
  expanded: boolean;
  width: number;
  height: number;
  quit: boolean;
}

export function initialModel(width: number, height: number): Model {
  return {
    screen: "home",
    selected: { home: 0, opensource: 0, projects: 0, experience: 0, blog: 0 },
    expanded: false,
    width,
    height,
    quit: false,
  };
}

function listLength(model: Model, content: PortfolioContent): number {
  switch (model.screen) {
    case "opensource":
      return content.openSource.length;
    case "projects":
      return content.projects.length;
    case "experience":
      return content.experience.length;
    case "blog":
      return content.blogs.length;
    default:
      return content.socials.length;
  }
}

function move(model: Model, delta: number, content: PortfolioContent): void {
  const len = listLength(model, content);
  if (len === 0) return;
  const cur = model.selected[model.screen];
  model.selected[model.screen] = (((cur + delta) % len) + len) % len;
  model.expanded = false;
}

function goTo(model: Model, screen: ScreenId): void {
  model.screen = screen;
  model.expanded = false;
}

export function update(
  model: Model,
  key: Key,
  content: PortfolioContent,
): Model {
  const idx = SCREENS.indexOf(model.screen);
  switch (key.type) {
    case "ctrl-c":
    case "ctrl-d":
      model.quit = true;
      break;
    case "right":
    case "tab":
      goTo(model, SCREENS[(idx + 1) % SCREENS.length]!);
      break;
    case "left":
    case "shift-tab":
      goTo(model, SCREENS[(idx - 1 + SCREENS.length) % SCREENS.length]!);
      break;
    case "down":
      move(model, 1, content);
      break;
    case "up":
      move(model, -1, content);
      break;
    case "pagedown":
      move(model, 10, content);
      break;
    case "pageup":
      move(model, -10, content);
      break;
    case "home":
      model.selected[model.screen] = 0;
      model.expanded = false;
      break;
    case "enter":
      if (listLength(model, content) > 0) model.expanded = !model.expanded;
      break;
    case "esc":
      goTo(model, "home");
      break;
    case "char": {
      const c = key.char.toLowerCase();
      if (c === "q") model.quit = true;
      else if (c === "l" || c === "h")
        goTo(
          model,
          SCREENS[
            (idx + (c === "l" ? 1 : -1) + SCREENS.length) % SCREENS.length
          ]!,
        );
      else if (c === "j") move(model, 1, content);
      else if (c === "k") move(model, -1, content);
      else if (c === "g") {
        model.selected[model.screen] = 0;
        model.expanded = false;
      } else if (c === "G") {
        const len = listLength(model, content);
        if (len > 0) model.selected[model.screen] = len - 1;
        model.expanded = false;
      } else if (c >= "1" && c <= "5") goTo(model, SCREENS[Number(c) - 1]!);
      break;
    }
    default:
      break;
  }
  return model;
}
