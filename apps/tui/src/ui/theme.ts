import { RGBA, SyntaxStyle, type CliRenderer } from "@opentui/core";

export const BG = "#000000";
export const TEXT = "#ffffff";
export const TEXT_SECONDARY = "#a3a3a3";
export const TEXT_MUTED = "#737373";
export const TEXT_FAINT = "#525252";
export const SELECTED_BG = "#171717";
export const BORDER = "#262626";

export const MIN_WIDTH = 60;
export const MIN_HEIGHT = 18;
export const MAX_CONTENT_WIDTH = 112;
export const YEAR = new Date().getFullYear();

export function createSyntaxStyle(renderer: CliRenderer): SyntaxStyle {
  return SyntaxStyle.fromStyles(
    {
      default: { fg: RGBA.fromHex("#d4d4d4") },
      "markup.heading.1": { fg: RGBA.fromHex("#ffffff"), bold: true },
      "markup.heading.2": { fg: RGBA.fromHex("#ffffff"), bold: true },
      "markup.link": { fg: RGBA.fromHex("#ffffff") },
      "markup.raw": { fg: RGBA.fromHex("#e5e5e5") },
      "markup.list": { fg: RGBA.fromHex("#ffffff") },
    },
    renderer.nativeScene,
  );
}
