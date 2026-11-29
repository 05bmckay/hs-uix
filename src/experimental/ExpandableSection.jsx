// ═══════════════════════════════════════════════════════════════════════════
// ExpandableSection — EXPERIMENTAL height-clamped container built on
// `ExpandableText` from `@hubspot/ui-extensions/experimental`.
//
// `ExpandableText` is the only primitive in @hubspot/ui-extensions@1.2.0
// that clamps arbitrary ReactNode children to a pixel `maxHeight` with a
// native Show more / Show less toggle — useful for long feed cards, notes,
// or tall card sections when a Panel overlay would be too heavy.
// ═══════════════════════════════════════════════════════════════════════════

import React from "react";
import { Flex, Text, Tile } from "@hubspot/ui-extensions";
import { ExpandableText } from "@hubspot/ui-extensions/experimental";

const EMPTY_OBJECT = {};

export const ExpandableSection = ({
  children,
  maxHeight = 200,
  expandLabel = "Show more",
  collapseLabel = "Show less",
  expanded,
  title,
  description,
  container = "none",
  tileProps,
}) => {
  const clamped = (
    <ExpandableText
      maxHeight={maxHeight}
      expandButtonText={expandLabel}
      collapseButtonText={collapseLabel}
      {...(expanded !== undefined ? { expanded } : EMPTY_OBJECT)}
    >
      {children}
    </ExpandableText>
  );

  const hasHeader = title != null || description != null;
  const content = hasHeader ? (
    <Flex direction="column" gap="xs">
      <Flex direction="column" gap="flush">
        {title != null ? (
          typeof title === "string" ? (
            <Text format={{ fontWeight: "demibold" }}>{title}</Text>
          ) : (
            title
          )
        ) : null}
        {description != null ? (
          typeof description === "string" ? (
            <Text variant="microcopy">{description}</Text>
          ) : (
            description
          )
        ) : null}
      </Flex>
      {clamped}
    </Flex>
  ) : (
    clamped
  );

  if (container === "tile" || container === true) {
    return <Tile {...(tileProps || EMPTY_OBJECT)}>{content}</Tile>;
  }

  return content;
};

ExpandableSection.displayName = "ExpandableSection";
