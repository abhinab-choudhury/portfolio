import type { KeyEvent } from "@opentui/core";

export type Key =
  | {
      type:
        | "up"
        | "down"
        | "left"
        | "right"
        | "tab"
        | "shift-tab"
        | "enter"
        | "esc"
        | "backspace"
        | "pageup"
        | "pagedown"
        | "home"
        | "end";
    }
  | { type: "ctrl-c" | "ctrl-d" }
  | { type: "char"; char: string }
  | { type: "unknown" };

const NAMED: Record<string, Key["type"]> = {
  up: "up",
  down: "down",
  left: "left",
  right: "right",
  return: "enter",
  enter: "enter",
  escape: "esc",
  backspace: "backspace",
  pageup: "pageup",
  pagedown: "pagedown",
  home: "home",
  end: "end",
};

export function fromOpenTuiKey(event: KeyEvent): Key {
  const { name, ctrl, shift } = event;
  if (ctrl && name === "c") return { type: "ctrl-c" };
  if (ctrl && name === "d") return { type: "ctrl-d" };
  if (name === "tab") return { type: shift ? "shift-tab" : "tab" };
  const named = NAMED[name];
  if (named) return { type: named } as Key;
  if (name === "space") return { type: "char", char: " " };
  if (name.length === 1)
    return { type: "char", char: shift ? name.toUpperCase() : name };
  return { type: "unknown" };
}
