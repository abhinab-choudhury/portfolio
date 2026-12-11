import { useEffect, useState, type RefObject } from "react";
import type { CliRenderer, ScrollBoxRenderable } from "@opentui/core";

export function useTerminalSize(renderer: CliRenderer): [number, number] {
  const [size, setSize] = useState<[number, number]>([
    renderer.width,
    renderer.height,
  ]);
  useEffect(() => {
    const onResize = () => setSize([renderer.width, renderer.height]);
    renderer.on("resize", onResize);
    return () => {
      renderer.off("resize", onResize);
    };
  }, [renderer]);
  return size;
}

export function useScrollSelectedIntoView(
  scrollRef: RefObject<ScrollBoxRenderable | null>,
  screen: string,
  selected: number,
  expanded: boolean,
): void {
  useEffect(() => {
    const scrollbox = scrollRef.current;
    if (!scrollbox) return;
    if (expanded) {
      scrollbox.scrollChildIntoView(`expanded-${screen}-${selected}`, {
        align: "start",
        inset: 1,
      });
    } else {
      scrollbox.scrollChildIntoView(`row-${screen}-${selected}`);
    }
  }, [scrollRef, screen, selected, expanded]);
}
