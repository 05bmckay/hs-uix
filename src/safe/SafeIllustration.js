// ═══════════════════════════════════════════════════════════════════════════
// SafeIllustration — drop-in for the native <Illustration> that repairs bad
// `name` props and ensures required `alt` is always a string.
//
// `Illustration`'s `name` allowlist (ILLUSTRATION_NAMES) differs from
// `EmptyState`'s `imageName` allowlist (for example, "components" and
// "building" are valid on EmptyState but invalid on Illustration). Passing
// an invalid name or omitting `alt` can fail validation or break renders.
// SafeIllustration repairs known aliases, falls back to "emptyStateCharts",
// defaults missing `alt` to "", and warns once per distinct invalid name.
// ═══════════════════════════════════════════════════════════════════════════

import React from "react";
import { Illustration } from "@hubspot/ui-extensions";
import { ILLUSTRATION_NAMES, ILLUSTRATION_NAME_ALIASES } from "./catalogs.js";
import { warnOnce } from "./warnings.js";

export const SafeIllustration = (props) => {
  const { name, alt, ...rest } = props || {};
  const safeAlt = typeof alt === "string" ? alt : alt != null ? String(alt) : "";

  if (typeof name === "string" && ILLUSTRATION_NAMES.has(name)) {
    return React.createElement(Illustration, { name, alt: safeAlt, ...rest });
  }

  const alias = ILLUSTRATION_NAME_ALIASES[name];
  const fallback =
    alias && ILLUSTRATION_NAMES.has(alias) ? alias : "emptyStateCharts";
  warnOnce(
    `illustration-name-${name}`,
    `[hs-uix/safe] Illustration name "${name}" is not valid — using "${fallback}". See ILLUSTRATION_NAMES for the valid list.`
  );
  return React.createElement(Illustration, { name: fallback, alt: safeAlt, ...rest });
};
SafeIllustration.displayName = "SafeIllustration";
