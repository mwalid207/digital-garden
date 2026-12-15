import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "@quartz-community/types";
// @ts-expect-error - inline script import handled by the bundler
import earlyScript from "./scripts/lang-early.inline.ts";
// @ts-expect-error - inline script import handled by the bundler
import langScript from "./scripts/lang.inline.ts";
import styles from "./styles/lang.scss";

const LanguageToggle: QuartzComponent = ({ displayClass }: QuartzComponentProps) => (
  <button class={["lang-toggle", displayClass].filter(Boolean).join(" ")} type="button" aria-label="Switch language">
    <span class="lang-to-ar" lang="ar">
      ع
    </span>
    <span class="lang-to-en" lang="en">
      EN
    </span>
  </button>
);

LanguageToggle.beforeDOMLoaded = earlyScript;
LanguageToggle.afterDOMLoaded = langScript;
LanguageToggle.css = styles;

export default (() => LanguageToggle) satisfies QuartzComponentConstructor;
