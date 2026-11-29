import type { ReactNode } from "react";

export type WizardOrientation = "vertical" | "horizontal";

/** Props forwarded to the native `SideNav` in vertical orientation. */
export interface WizardSideNavProps {
  /** Heading above the step list; also the nav landmark's accessible label. */
  headingText?: string;
  /** Accessible label for the nav landmark (default "Steps"). */
  "aria-label"?: string;
  variant?: "default" | "on-dark";
  /** Render a divider above the navigation. */
  divider?: boolean;
  testId?: string;
}

export type WizardValues = Record<string, unknown>;

export interface WizardStepContext {
  /** Id of the active step. */
  stepId: string | null;
  /** Zero-based index of the active step. */
  stepIndex: number;
  /** Validate the active step; on pass, advance (or fire onComplete on the last step). */
  goNext: () => void;
  /** Move to the previous step (never gated). */
  goBack: () => void;
  /** Jump to a step by id or index. No-op when the target isn't reachable. */
  goTo: (stepOrId: string | number) => void;
  /** Shared values bag owned by the Wizard. */
  values: WizardValues;
  /**
   * Shallow-merge an object patch into the values bag, or replace it via an
   * updater function `(prev) => next`.
   */
  setValues: (
    patch: Partial<WizardValues> | ((prev: WizardValues) => WizardValues)
  ) => void;
}

export interface WizardLabels {
  back?: string;
  next?: string;
  finish?: string;
  optional?: string;
  errorTitle?: string;
}

export interface WizardFooterContext extends WizardStepContext {
  isFirst: boolean;
  isLast: boolean;
  /** Current validation error (string) or null. */
  error: string | null;
  labels: Required<WizardLabels>;
}

export interface WizardStep {
  /** Stable identifier. Falls back to `step-<index>` when omitted. */
  id?: string | number;
  /**
   * Step title. Rendered as the step header; flattened to plain text for the
   * native SideNavItem / StepIndicator labels (which only accept strings).
   * Falls back to the step id.
   */
  title?: ReactNode;
  description?: ReactNode;
  /** Optional steps never block jump-ahead reachability in linear mode. */
  optional?: boolean;
  /** Renders the step's arbitrary content. */
  render?: (ctx: WizardStepContext) => ReactNode;
  /**
   * Gate for Next/Finish: return a non-empty string to block the transition
   * (shown as an inline error Alert); anything else passes.
   */
  validate?: (ctx: WizardStepContext) => true | string | boolean | null | undefined;
}

/** Props forwarded to the native `StepIndicator` in horizontal orientation. */
export interface WizardStepIndicatorProps {
  circleSize?: "xs" | "sm" | "md" | "lg" | "xl";
  variant?: "default" | "compact" | "flush";
  testId?: string;
}

export interface WizardProps {
  steps?: WizardStep[];
  /** Controlled current step (id or zero-based index). */
  step?: string | number;
  /** Initial step (id or zero-based index) when uncontrolled. */
  defaultStep?: string | number;
  onStepChange?: (stepId: string, stepIndex: number) => void;
  /** Fires when Finish passes validation on the last step. */
  onComplete?: (values: WizardValues) => void;
  /** Initial contents of the shared values bag. */
  defaultValues?: WizardValues;
  onValuesChange?: (values: WizardValues) => void;
  orientation?: WizardOrientation;
  showStepNav?: boolean;
  /** Allow clicking any future step without completing the ones before it. */
  allowJumpAhead?: boolean;
  /** Render the active step's title/description above its content. */
  showStepHeader?: boolean;
  labels?: WizardLabels;
  /** Replaces the Back / Next / Finish footer row. */
  renderFooter?: (ctx: WizardFooterContext) => ReactNode;
  /** Flex ratio of the vertical step-nav column. */
  navFlex?: number;
  /** Flex ratio of the vertical content column. */
  contentFlex?: number;
  /** Extra props forwarded to the native SideNav when orientation="vertical". */
  sideNavProps?: WizardSideNavProps;
  /** Extra props for the native StepIndicator (horizontal orientation). */
  stepIndicatorProps?: WizardStepIndicatorProps;
}

export declare function Wizard(props: WizardProps): ReactNode;

export interface OnboardingChecklistAction {
  label: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "destructive" | "transparent";
  disabled?: boolean;
}

export interface OnboardingChecklistItem {
  id?: string | number;
  title?: ReactNode;
  description?: ReactNode;
  /** Drives the success marker and the progress bar. */
  done?: boolean;
  /** Renders the title as a native navigation Link (takes precedence over onItemClick). */
  href?: string | { url: string; external?: boolean };
  /** Per-item checkbox toggle callback (overrides top-level onToggle). */
  onToggle?: (item: OnboardingChecklistItem, nextDone: boolean) => void;
  /** Inline CTA shown on incomplete rows (and done rows with showCompletedActions). */
  action?: OnboardingChecklistAction;
  [key: string]: unknown;
}

export interface OnboardingChecklistLabels {
  /** ProgressBar value description. Default `"{done} of {total} complete"`. */
  progress?: (done: number, total: number) => string;
  /** Accordion title when `title` is missing or has no text. Default "Getting started". */
  defaultTitle?: string;
  /** Collapsible-mode Accordion title. Default `"{title} ({done}/{total})"`. */
  accordionTitle?: (title: string, done: number, total: number) => string;
}

export interface OnboardingChecklistProps {
  items?: OnboardingChecklistItem[];
  /**
   * Card heading. In collapsible mode the native Accordion title only accepts
   * strings, so ReactNode titles are flattened to their text.
   */
  title?: ReactNode;
  /** Microcopy under the heading (top of the Accordion body in collapsible mode). */
  description?: ReactNode;
  /** Show the ProgressBar headline. */
  progress?: boolean;
  /** When provided, item titles without `href` render as link-styled Buttons invoking this with the item. */
  onItemClick?: (item: OnboardingChecklistItem) => void;
  /** When provided, renders interactive native HubSpot Checkboxes so users can toggle items directly. */
  onToggle?: (item: OnboardingChecklistItem, nextDone: boolean) => void;
  /** Wrap the checklist in an Accordion (open while incomplete by default). */
  collapsible?: boolean;
  /** Initial open state for collapsible mode. */
  defaultOpen?: boolean;
  /** Keep action buttons visible on completed rows. */
  showCompletedActions?: boolean;
  labels?: OnboardingChecklistLabels;
}

export declare function OnboardingChecklist(props: OnboardingChecklistProps): ReactNode;

// ---------------------------------------------------------------------------
// Pure step-flow helpers (wizardState) — the same rules Wizard and
// OnboardingChecklist use, exposed for custom flows and tests.
// ---------------------------------------------------------------------------

/** A step after normalization: always carries a string `id`. */
export type NormalizedWizardStep = WizardStep & { id: string };
export type WizardStepStatus = "complete" | "current" | "upcoming";

export interface WizardReachabilityOptions {
  currentIndex?: number;
  completedIds?: string[];
  allowJumpAhead?: boolean;
}

/** Drop nullish entries and guarantee a string `id` (falls back to `step-<index>`). */
export declare function normalizeWizardSteps(steps: WizardStep[] | null | undefined): NormalizedWizardStep[];
/** Resolve a step id or zero-based index to an index; -1 when it doesn't resolve. */
export declare function findStepIndex(steps: NormalizedWizardStep[], stepOrId: string | number | null | undefined): number;
/** Like findStepIndex, returning `fallback` (default 0) when unresolved. */
export declare function resolveStepIndex(steps: NormalizedWizardStep[], stepOrId: string | number | null | undefined, fallback?: number): number;
export declare function isStepComplete(completedIds: string[] | null | undefined, stepId: string | number | null | undefined): boolean;
/** New completed-ids array with `stepId` added (same array when already present). */
export declare function completeStep(completedIds: string[] | null | undefined, stepId: string | number | null | undefined): string[];
export declare function getStepStatus(
  steps: NormalizedWizardStep[],
  index: number,
  options?: { currentIndex?: number; completedIds?: string[] }
): WizardStepStatus;
/** Linear reachability: back is never gated; forward requires prior required steps complete. */
export declare function isStepReachable(steps: NormalizedWizardStep[], targetIndex: number, options?: WizardReachabilityOptions): boolean;
export declare function getNextIndex(steps: NormalizedWizardStep[], currentIndex: number): number;
export declare function getBackIndex(currentIndex: number): number;
/** Run a step's validate(ctx): the error string, or null when it passes. */
export declare function validateStep(step: WizardStep | null | undefined, ctx: WizardStepContext): string | null;
/** Completed steps over total steps as a 0-100 integer. */
export declare function getCompletionPercent(steps: NormalizedWizardStep[], completedIds: string[] | null | undefined): number;
export declare function getStepNames(steps: NormalizedWizardStep[]): string[];
export declare function getChecklistProgress(
  items: OnboardingChecklistItem[] | null | undefined
): { done: number; total: number; percent: number };
