import { describe, expect, it } from "vitest";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";
import { DEFAULT_AUTO_TAGS, rehypeDirAuto } from "../src/transformer";

function run(md: string): Root {
  const processor = unified()
    .use(remarkParse)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeDirAuto(DEFAULT_AUTO_TAGS));
  return processor.runSync(processor.parse(md)) as Root;
}

function find(tree: Root, pred: (el: Element) => boolean): Element[] {
  const out: Element[] = [];
  visit(tree, "element", (el: Element) => {
    if (pred(el)) out.push(el);
  });
  return out;
}

const byTag = (tag: string) => (el: Element) => el.tagName === tag;

describe("rehypeDirAuto", () => {
  it("p gets auto", () => {
    expect(find(run("مرحبا"), byTag("p"))[0]?.properties.dir).toBe("auto");
  });

  it("headings get auto", () => {
    expect(find(run("# عنوان"), byTag("h1"))[0]?.properties.dir).toBe("auto");
  });

  it("li gets auto", () => {
    const items = find(run("- أول\n- second\n"), byTag("li"));
    expect(items).toHaveLength(2);
    for (const li of items) expect(li.properties.dir).toBe("auto");
  });

  it("pre gets ltr", () => {
    const tree = run("```js\nconst a = 1\n```");
    expect(find(tree, byTag("pre"))[0]?.properties.dir).toBe("ltr");
    expect(find(tree, byTag("code"))[0]?.properties.dir).toBeUndefined();
  });

  it("existing dir kept", () => {
    expect(find(run('<p dir="rtl">x</p>'), byTag("p"))[0]?.properties.dir).toBe("rtl");
  });

  it("callout title gets auto", () => {
    const tree = run('<div class="callout-title"><div class="callout-title-inner">ملاحظة</div></div>');
    const titles = find(tree, (el) => {
      const cls = el.properties.className;
      return Array.isArray(cls) && cls.includes("callout-title");
    });
    expect(titles[0]?.properties.dir).toBe("auto");
  });
});
