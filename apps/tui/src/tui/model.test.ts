import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fallbackContent } from "../content/fallback";
import { rowsFor } from "../ui/rows";
import { initialModel, update } from "./model";

describe("model", () => {
  it("starts on home and navigates with arrows", () => {
    const m = initialModel(100, 40);
    assert.equal(m.screen, "home");
    update(m, { type: "right" }, fallbackContent);
    assert.equal(m.screen, "opensource");
    update(m, { type: "left" }, fallbackContent);
    assert.equal(m.screen, "home");
  });

  it("j/k move selection and wrap around", () => {
    const m = initialModel(100, 40);
    update(m, { type: "char", char: "4" }, fallbackContent);
    update(m, { type: "char", char: "k" }, fallbackContent);
    assert.equal(m.selected.projects, fallbackContent.projects.length - 1);
  });

  it("number keys jump to screens, q and ctrl-c quit", () => {
    const m = initialModel(100, 40);
    update(m, { type: "char", char: "2" }, fallbackContent);
    assert.equal(m.screen, "opensource");
    update(m, { type: "char", char: "5" }, fallbackContent);
    assert.equal(m.screen, "blog");
    update(m, { type: "char", char: "q" }, fallbackContent);
    assert.equal(m.quit, true);

    const m2 = initialModel(100, 40);
    update(m2, { type: "ctrl-c" }, fallbackContent);
    assert.equal(m2.quit, true);
  });

  it("enter toggles expansion on list screens only", () => {
    const m = initialModel(100, 40);
    update(m, { type: "enter" }, fallbackContent);
    assert.equal(m.expanded, true);
    update(m, { type: "enter" }, fallbackContent);
    assert.equal(m.expanded, false);
    update(m, { type: "char", char: "4" }, fallbackContent);
    update(m, { type: "enter" }, fallbackContent);
    assert.equal(m.expanded, true);
  });
});

describe("rowsFor", () => {
  it("returns project rows on the projects screen", () => {
    const m = initialModel(100, 40);
    update(m, { type: "char", char: "4" }, fallbackContent);
    const { title, rows } = rowsFor(m, fallbackContent);
    assert.equal(title, "Projects");
    assert.equal(rows[0]?.title, "01 · Example Project");
    assert.equal(rows[0]?.link, "https://github.com/abhinab-choudhury");
    assert.match(rows[0]?.detail.join(" ") ?? "", /GitHub:/);
  });

  it("does not duplicate a GitHub link already present in Sanity Markdown", () => {
    const content = {
      ...fallbackContent,
      projects: [
        {
          _id: "p1",
          project_title: "Demo",
          header_icon: "code",
          description: "A demo.",
          details: "Visit code in GitHub: https://github.com/x/demo",
          github_url: "https://github.com/x/demo",
          deployment_url: "https://demo.example.com",
        },
      ],
    };
    const m = initialModel(100, 40);
    update(m, { type: "char", char: "4" }, content);
    const { rows } = rowsFor(m, content);
    const githubLines = rows[0]!.detail.filter((l) =>
      l.includes("github.com/x/demo"),
    );
    assert.equal(githubLines.length, 1, "GitHub URL appears exactly once");
    assert.match(rows[0]!.detail.join(" "), /Live project:/);
  });
});
