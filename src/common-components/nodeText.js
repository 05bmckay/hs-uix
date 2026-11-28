// ═══════════════════════════════════════════════════════════════════════════
// nodeText — flatten a ReactNode to its plain-text content.
//
// Several native HubSpot props only accept strings (Accordion `title`,
// SideNavItem `title`, StepIndicator `stepNames`, ProgressBar `aria-label`)
// while hs-uix accepts ReactNode titles. This helper walks strings, numbers,
// arrays, and element children so `<>Import <b>contacts</b></>` becomes
// "Import contacts" instead of "[object Object]". Internal — not part of a
// public barrel.
// ═══════════════════════════════════════════════════════════════════════════

import React from "react";

/**
 * Extract the visible text of a ReactNode. Returns "" when the node carries
 * no text (null, booleans, elements without text children).
 *
 * @param {import("react").ReactNode} node
 * @returns {string}
 */
export const nodeText = (node) => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string") return node;
  if (typeof node === "number" || typeof node === "bigint") return String(node);
  if (Array.isArray(node)) {
    return node.map(nodeText).join("").replace(/\s+/g, " ").trim();
  }
  if (React.isValidElement(node)) {
    return nodeText(node.props?.children).replace(/\s+/g, " ").trim();
  }
  return "";
};

/**
 * Resolve a string for a string-only native prop: the node itself when it
 * is a string, otherwise its flattened text, otherwise `fallback`.
 *
 * @param {import("react").ReactNode} node
 * @param {string} fallback
 * @returns {string}
 */
export const nodeTextOr = (node, fallback) => {
  if (typeof node === "string" && node.length > 0) return node;
  const text = nodeText(node);
  return text.length > 0 ? text : fallback;
};
