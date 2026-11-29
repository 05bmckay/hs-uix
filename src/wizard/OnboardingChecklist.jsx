// ═══════════════════════════════════════════════════════════════════════════
// OnboardingChecklist — the "getting started" progress checklist card.
//
// A native-feeling setup tracker: ProgressBar headline (done / total), then
// one row per task with success markers (checkCircle / circleHollow), an
// optional clickable title, and an inline action button for incomplete
// tasks. Completion is data-driven — the host marks items done; the
// checklist never owns task state, so it stays honest about what's actually
// configured. Collapsible mode wraps everything in an Accordion that
// defaults open while work remains and closed once everything is done.
//
// Interactive semantics: an item with `href` renders a real native Link
// (navigation); an item made clickable through `onItemClick` renders a
// link-styled native Button (an action — never an href-less Link).
// ═══════════════════════════════════════════════════════════════════════════

import React from "react";
import {
  Accordion,
  Box,
  Button,
  Checkbox,
  Flex,
  Icon,
  Link,
  ProgressBar,
  Text,
} from "@hubspot/ui-extensions";
import { SectionHeader } from "../common-components/SectionHeader.js";
import { nodeTextOr } from "../common-components/nodeText.js";
import { getChecklistProgress } from "./wizardState.js";

const DEFAULT_LABELS = {
  progress: (done, total) => `${done} of ${total} complete`,
  defaultTitle: "Getting started",
  accordionTitle: (title, done, total) => (total > 0 ? `${title} (${done}/${total})` : title),
};

const renderDescription = (description) =>
  typeof description === "string" || typeof description === "number" ? (
    <Text variant="microcopy">{description}</Text>
  ) : (
    description
  );

/**
 * OnboardingChecklist — progress checklist card for setup / onboarding flows.
 *
 * Props:
 * - items: array of { id, title, description?, done, href?, action?: { label,
 *   onClick, variant?, disabled? } }. `done` drives the success marker and
 *   the progress bar; `action` renders an inline button on incomplete rows;
 *   `href` turns the title into a native navigation Link.
 * - title / description: card heading. Rendered via SectionHeader, or — in
 *   collapsible mode — as the Accordion title (flattened to text, since the
 *   native Accordion only accepts strings) with the description at the top
 *   of the Accordion body.
 * - progress: show the ProgressBar headline (default true).
 * - onItemClick(item): when provided, item titles without `href` render as
 *   link-styled native Buttons that invoke it with the full item.
 * - collapsible: wrap the checklist in an Accordion (default false). Defaults
 *   open while items remain incomplete and closed when everything is done;
 *   override with defaultOpen.
 * - defaultOpen: initial open state for collapsible mode.
 * - showCompletedActions: keep action buttons visible on done rows
 *   (default false — completed tasks drop their CTA).
 * - labels: { progress(done, total), defaultTitle, accordionTitle(title, done, total) }.
 */
export const OnboardingChecklist = ({
  items = [],
  title,
  description,
  progress = true,
  onItemClick,
  onToggle,
  collapsible = false,
  defaultOpen,
  showCompletedActions = false,
  labels: labelOverrides,
}) => {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const validItems = Array.isArray(items) ? items.filter((item) => item != null) : [];
  const { done, total } = getChecklistProgress(validItems);
  const allDone = total > 0 && done === total;
  const titleText = nodeTextOr(title, labels.defaultTitle);

  const renderItemTitle = (item) => {
    if (item.href) {
      return <Link href={item.href}>{item.title}</Link>;
    }
    if (onItemClick) {
      return (
        <Button variant="transparent" size="xs" onClick={() => onItemClick(item)}>
          {item.title}
        </Button>
      );
    }
    return <Text format={item.done ? undefined : { fontWeight: "demibold" }}>{item.title}</Text>;
  };

  const rows = validItems.map((item, index) => {
    const key = item.id != null ? String(item.id) : `item-${index}`;
    const showAction = item.action && (!item.done || showCompletedActions);
    const toggleHandler = typeof item.onToggle === "function" ? item.onToggle : onToggle;
    const isInteractiveToggle = typeof toggleHandler === "function" && !item.href && !onItemClick;
    const descString =
      typeof item.description === "string" || typeof item.description === "number"
        ? String(item.description)
        : undefined;

    return (
      <Flex key={key} direction="row" justify="between" align="center" gap="sm" wrap="nowrap">
        <Box flex={1}>
          {isInteractiveToggle ? (
            <Checkbox
              name={`checklist-${key}`}
              checked={Boolean(item.done)}
              description={descString}
              onChange={(checked) => toggleHandler(item, Boolean(checked))}
            >
              {nodeTextOr(item.title, key)}
            </Checkbox>
          ) : (
            <Flex direction="column" gap="flush">
              <Flex direction="row" align="center" gap="xs" wrap="nowrap">
                <Box flex="none" alignSelf="center">
                  <Icon
                    name={item.done ? "checkCircle" : "circleHollow"}
                    color={item.done ? "success" : "inherit"}
                    size="sm"
                    screenReaderText={item.done ? "Complete" : "Not started"}
                  />
                </Box>
                <Box flex={1}>{renderItemTitle(item)}</Box>
              </Flex>
              {item.description != null ? renderDescription(item.description) : null}
            </Flex>
          )}
        </Box>
        {showAction ? (
          <Box flex="none" alignSelf="center">
            <Button
              size="xs"
              variant={item.action.variant || "secondary"}
              onClick={item.action.onClick}
              disabled={item.action.disabled}
            >
              {item.action.label}
            </Button>
          </Box>
        ) : null}
      </Flex>
    );
  });

  const progressBar =
    progress && total > 0 ? (
      <ProgressBar
        value={done}
        maxValue={total}
        variant="success"
        valueDescription={labels.progress(done, total)}
        aria-label={titleText}
      />
    ) : null;

  const list = <Flex direction="column" gap="sm">{rows}</Flex>;

  if (collapsible) {
    return (
      <Accordion
        title={labels.accordionTitle(titleText, done, total)}
        defaultOpen={defaultOpen !== undefined ? defaultOpen : !allDone}
        size="sm"
      >
        <Flex direction="column" gap="sm">
          {description != null ? renderDescription(description) : null}
          {progressBar}
          {list}
        </Flex>
      </Accordion>
    );
  }

  const body = (
    <Flex direction="column" gap="sm">
      {progressBar}
      {list}
    </Flex>
  );

  if (title == null && description == null) return body;

  return (
    <Flex direction="column" gap="sm">
      <SectionHeader title={title} description={description} />
      {body}
    </Flex>
  );
};

OnboardingChecklist.displayName = "OnboardingChecklist";
