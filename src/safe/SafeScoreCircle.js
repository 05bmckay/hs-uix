// ═══════════════════════════════════════════════════════════════════════════
// SafeScoreCircle — drop-in for the native <ScoreCircle> that guards null,
// NaN, string CRM scores, and out-of-range values before rendering.
//
// HubSpot CRM numeric properties commonly arrive as strings ("84") or null
// when unset. Numeric strings coerce silently; out-of-range values clamp to
// 0..100 with a one-time warning; non-numeric values fall back to `fallback`
// (default 0, clamped to 0..100).
// ═══════════════════════════════════════════════════════════════════════════

import React from "react";
import { ScoreCircle } from "@hubspot/ui-extensions";
import { warnOnce } from "./warnings.js";

const clampScore = (n) => Math.max(0, Math.min(100, Math.round(n)));

const resolveFallback = (fallback) => {
  const num = typeof fallback === "number" ? fallback : Number(fallback);
  return Number.isFinite(num) ? clampScore(num) : 0;
};

export const SafeScoreCircle = (props) => {
  const { score, fallback = 0, ...rest } = props || {};
  const safeFallback = resolveFallback(fallback);

  if (score == null || score === "") {
    return React.createElement(ScoreCircle, { ...rest, score: safeFallback });
  }

  const numeric = typeof score === "number" ? score : typeof score === "string" ? Number(score.trim()) : NaN;

  if (!Number.isFinite(numeric)) {
    warnOnce(
      `score-invalid-${String(score)}`,
      `[hs-uix/safe] ScoreCircle score ${JSON.stringify(score)} is not a finite number — falling back to ${safeFallback}.`
    );
    return React.createElement(ScoreCircle, { ...rest, score: safeFallback });
  }

  const clamped = clampScore(numeric);
  if (numeric < 0 || numeric > 100) {
    warnOnce(
      `score-range-${numeric}`,
      `[hs-uix/safe] ScoreCircle score ${numeric} is outside 0..100 — clamped to ${clamped}.`
    );
  }

  return React.createElement(ScoreCircle, { ...rest, score: clamped });
};
SafeScoreCircle.displayName = "SafeScoreCircle";
