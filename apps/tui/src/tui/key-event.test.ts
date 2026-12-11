import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { KeyEvent } from "@opentui/core";
import { fromOpenTuiKey } from "./key-event";

function ke(partial: Partial<KeyEvent>): KeyEvent {
  return {
    name: "",
    ctrl: false,
    shift: false,
    meta: false,
    option: false,
    sequence: "",
    raw: "",
    source: "raw",
    eventType: "press",
    repeated: false,
    number: false,
    ...partial,
  } as KeyEvent;
}

describe("fromOpenTuiKey", () => {
  it("maps navigation keys", () => {
    assert.deepEqual(fromOpenTuiKey(ke({ name: "up" })), { type: "up" });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "right" })), { type: "right" });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "return" })), { type: "enter" });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "escape" })), { type: "esc" });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "pagedown" })), {
      type: "pagedown",
    });
  });

  it("maps tab/shift-tab and ctrl combinations", () => {
    assert.deepEqual(fromOpenTuiKey(ke({ name: "tab" })), { type: "tab" });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "tab", shift: true })), {
      type: "shift-tab",
    });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "c", ctrl: true })), {
      type: "ctrl-c",
    });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "d", ctrl: true })), {
      type: "ctrl-d",
    });
  });

  it("maps printable characters, preserving case for G", () => {
    assert.deepEqual(fromOpenTuiKey(ke({ name: "q" })), {
      type: "char",
      char: "q",
    });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "g", shift: true })), {
      type: "char",
      char: "G",
    });
    assert.deepEqual(fromOpenTuiKey(ke({ name: "2" })), {
      type: "char",
      char: "2",
    });
  });

  it("treats unknown names as unknown", () => {
    assert.deepEqual(fromOpenTuiKey(ke({ name: "f13" })), { type: "unknown" });
  });
});
