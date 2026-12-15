import type { PluggableList, Plugin } from "unified";
import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";
import { h } from "preact";
import type { QuartzTransformerPlugin } from "@quartz-community/types";

export const DEFAULT_AUTO_TAGS = [
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "li",
  "blockquote",
  "td",
  "th",
  "dt",
  "dd",
  "figcaption",
];

export interface GardenDirOptions {
  autoTags: string[];
}

function hasClass(el: Element, name: string): boolean {
  const cls = el.properties?.className;
  return Array.isArray(cls) ? cls.includes(name) : cls === name;
}

/**
 * Gives every text block its own direction, decided by its first strong
 * character (like Obsidian). Code blocks stay left-to-right. An explicit
 * `dir` already in the markup is kept.
 */
export function rehypeDirAuto(autoTags: string[]): Plugin<[], Root> {
  const tags = new Set(autoTags);
  return () => (tree: Root) => {
    visit(tree, "element", (el: Element) => {
      el.properties ??= {};
      if (el.properties.dir !== undefined) return;
      if (el.tagName === "pre") {
        el.properties.dir = "ltr";
      } else if (tags.has(el.tagName) || hasClass(el, "callout-title")) {
        el.properties.dir = "auto";
      }
    });
  };
}

export const GardenDir: QuartzTransformerPlugin<Partial<GardenDirOptions>> = (userOpts) => {
  const autoTags = userOpts?.autoTags ?? DEFAULT_AUTO_TAGS;
  return {
    name: "GardenDir",
    htmlPlugins(): PluggableList {
      return [rehypeDirAuto(autoTags)];
    },
    // Tell browsers the site has its own light and dark themes, so phone
    // browsers with a forced dark mode don't recolor it.
    externalResources() {
      return { additionalHead: [h("meta", { name: "color-scheme", content: "light dark" })] };
    },
  };
};
