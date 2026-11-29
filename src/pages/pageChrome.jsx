// ═══════════════════════════════════════════════════════════════════════════
// pageChrome — header and state building blocks shared by the hs-uix/pages
// shells. Two header modes:
//
//   "page"   — native App Page chrome from @hubspot/ui-extensions/pages:
//              PageTitle (also sets the browser tab title), PageBreadcrumbs,
//              and PageHeader primary/secondary actions. Only valid in the
//              `pages` extension point.
//   "inline" — the same information drawn in-flow with Heading / Text /
//              Buttons, so a shell works in settings, CRM tabs, and cards.
// ═══════════════════════════════════════════════════════════════════════════

import React, { useCallback, useState } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Flex,
  LoadingSpinner,
  Text,
} from "@hubspot/ui-extensions";
import { PageBreadcrumbs, PageHeader, PageTitle } from "@hubspot/ui-extensions/pages";
import { SectionHeader } from "../common-components/SectionHeader.js";
import { nodeTextOr } from "../common-components/nodeText.js";

/**
 * Controlled/uncontrolled value with a change callback (the `value` /
 * `defaultValue` / `onChange` triple). `undefined` means uncontrolled.
 */
export const useControllableState = (controlled, defaultValue, onChange) => {
  const [internal, setInternal] = useState(defaultValue);
  const isControlled = controlled !== undefined;
  const value = isControlled ? controlled : internal;
  const setValue = useCallback(
    (next, ...extra) => {
      if (!isControlled) setInternal(next);
      if (onChange) onChange(next, ...extra);
    },
    [isControlled, onChange]
  );
  return [value, setValue];
};

const actionList = (actions) =>
  (Array.isArray(actions) ? actions : actions ? [actions] : []).filter(Boolean);

/** A PageHeader action: `to` → in-app PageLink, otherwise a URL / click Link. */
const renderPageHeaderAction = (action, key) =>
  typeof action.to === "string" ? (
    <PageHeader.PageLink key={key} to={action.to} params={action.params}>
      {action.label}
    </PageHeader.PageLink>
  ) : (
    <PageHeader.Link key={key} href={action.href} onClick={action.onClick} disabled={action.disabled}>
      {action.label}
    </PageHeader.Link>
  );

/** Native App Page chrome. Renders nothing in-flow when there is nothing to show. */
export const NativePageChrome = ({ title, breadcrumbs, primaryAction, secondaryActions }) => {
  const crumbs = actionList(breadcrumbs);
  const secondary = actionList(secondaryActions);
  const titleText = title != null ? nodeTextOr(title, "") : "";
  return (
    <>
      {titleText ? <PageTitle>{titleText}</PageTitle> : null}
      {crumbs.length > 0 ? (
        <PageBreadcrumbs>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return typeof crumb.to === "string" && !isLast ? (
              <PageBreadcrumbs.PageLink key={`crumb-${index}`} to={crumb.to} params={crumb.params}>
                {crumb.label}
              </PageBreadcrumbs.PageLink>
            ) : (
              <PageBreadcrumbs.Current key={`crumb-${index}`}>{crumb.label}</PageBreadcrumbs.Current>
            );
          })}
        </PageBreadcrumbs>
      ) : null}
      {primaryAction || secondary.length > 0 ? (
        <PageHeader>
          {primaryAction ? (
            <PageHeader.PrimaryAction>{renderPageHeaderAction(primaryAction, "primary")}</PageHeader.PrimaryAction>
          ) : null}
          {secondary.length > 0 ? (
            <PageHeader.SecondaryActions>
              {secondary.map((action, index) => renderPageHeaderAction(action, `secondary-${index}`))}
            </PageHeader.SecondaryActions>
          ) : null}
        </PageHeader>
      ) : null}
    </>
  );
};

const isInlineAction = (action) => !!action && (action.href != null || typeof action.onClick === "function");

/**
 * In-flow action buttons for inline headers. Route-only (`to`) actions need
 * the App Page host, so they are skipped outside "page" mode.
 */
const renderInlineActions = ({ primaryAction, secondaryActions, actions }) => {
  const secondary = actionList(secondaryActions).filter(isInlineAction);
  const primary = isInlineAction(primaryAction) ? primaryAction : null;
  if (actions == null && !primary && secondary.length === 0) return null;
  return (
    <Flex direction="row" gap="xs" align="center" justify="end" wrap="wrap">
      {actions}
      {secondary.map((action, index) => (
        <Button
          key={`secondary-${index}`}
          variant="secondary"
          size="sm"
          href={action.href}
          onClick={action.onClick}
          disabled={action.disabled}
        >
          {action.label}
        </Button>
      ))}
      {primary ? (
        <Button
          variant="primary"
          size="sm"
          href={primary.href}
          onClick={primary.onClick}
          disabled={primary.disabled}
        >
          {primary.label}
        </Button>
      ) : null}
    </Flex>
  );
};

/** In-flow header: Heading + microcopy description + right-aligned actions. */
export const InlineHeader = ({ title, description, primaryAction, secondaryActions, actions }) => {
  const actionNode = renderInlineActions({ primaryAction, secondaryActions, actions });
  if (title == null && description == null && actionNode == null) return null;
  return (
    <SectionHeader
      title={title}
      description={description}
      actions={actionNode ?? undefined}
    />
  );
};

/** Centered loading spinner for a workspace region. */
export const PageLoading = ({ label }) => (
  <Flex direction="column" align="center" justify="center">
    <LoadingSpinner label={label} showLabel layout="centered" />
  </Flex>
);

/** Native ErrorState with an optional retry button. */
export const PageError = ({ title, message, retryLabel, onRetry }) => (
  <ErrorState title={title}>
    {message ? <Text>{message}</Text> : null}
    {onRetry ? (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    ) : null}
  </ErrorState>
);

/** Native EmptyState sized for a workspace region (small illustration). */
export const PageEmpty = ({ title, message, children, imageWidth = 180 }) => (
  <EmptyState title={title} layout="vertical" imageWidth={imageWidth} flush>
    {message ? <Text>{message}</Text> : null}
    {children}
  </EmptyState>
);
