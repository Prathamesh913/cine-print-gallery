import { canRenderUnderToolbar } from "rounded-drawer";
import type { IPhoneEnvironment } from "iphone-geometry";

export type DrawerBrowserKind = "safari" | "other";
export type DrawerDisplayMode = "screen-aligned" | "viewport-extended";

export interface DrawerBrowserClassification {
  kind: DrawerBrowserKind;
  display: DrawerDisplayMode;
}

/**
 * Distinguish iPhone Safari (screen-aligned under the translucent toolbar) from
 * every other mobile browser (Chrome, Firefox, Edge, Opera, DuckDuckGo, etc.).
 * `isSafari` comes from iphone-geometry's UA check, which excludes the iOS
 * Chromium/WebKit wrappers; `canRenderUnderToolbar` adds the iOS 26+ geometry
 * requirements. `html[data-drawer-browser]` and `data-drawer-display` expose
 * the decision to CSS so the two paths never bleed into each other.
 */
export function classifyDrawerBrowser(env: IPhoneEnvironment): DrawerBrowserClassification {
  const aligned = canRenderUnderToolbar(env);
  return {
    kind: env.isSafari ? "safari" : "other",
    display: aligned ? "screen-aligned" : "viewport-extended",
  };
}
