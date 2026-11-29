# Wizard (hs-uix/wizard)

[![npm version](https://img.shields.io/npm/v/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![npm downloads](https://img.shields.io/npm/dm/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![license](https://img.shields.io/npm/l/hs-uix)](https://github.com/05bmckay/hs-uix/blob/main/LICENSE)

[← All hs-uix components](../../README.md)

Orchestrated multi-step flows for HubSpot UI Extensions — plus the "getting started" checklist card. `Wizard` steps render **arbitrary content** (tables, CRM pickers, review summaries — anything), which makes it the right tool when FormBuilder's form-only multi-step mode isn't enough. The Wizard owns the orchestration: a shared values bag, validate-gated Next, linear step reachability with success markers, a native `SideNav` step-nav (vertical) or native `StepIndicator` (horizontal), and a Back/Next/Finish footer. `OnboardingChecklist` is the companion setup tracker: a ProgressBar headline over rows of done/pending tasks with inline action buttons, read-only by default or tickable native `Checkbox`es with `onToggle`.

![A vertical Wizard with native SideNav steps and a dark active bar, above an interactive launch checklist with native checkboxes](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/wizard/assets/showcase-wizard-checklist.png)

## Quick Start

```jsx
import { Wizard } from "hs-uix/wizard";
import { Input, Flex, Text } from "@hubspot/ui-extensions";

<Wizard
  steps={[
    {
      id: "details",
      title: "Details",
      description: "Who is this for?",
      render: ({ values, setValues }) => (
        <Input
          name="email"
          label="Email"
          value={values.email || ""}
          onChange={(email) => setValues({ email })}
        />
      ),
      validate: ({ values }) => (values.email ? true : "Email is required."),
    },
    {
      id: "options",
      title: "Options",
      optional: true,
      render: ({ values, setValues }) => (
        <Flex direction="column" gap="xs">{/* anything */}</Flex>
      ),
    },
    {
      id: "review",
      title: "Review",
      render: ({ values }) => <Text>Sending to {values.email || "--"}</Text>,
    },
  ]}
  onComplete={(values) => createRecord(values)}
/>
```

```jsx
import { OnboardingChecklist } from "hs-uix/wizard";

<OnboardingChecklist
  title="Getting started"
  items={[
    { id: "connect", title: "Connect your calendar", done: true },
    {
      id: "import",
      title: "Import contacts",
      description: "CSV or CRM sync",
      done: false,
      action: { label: "Import", onClick: openImportPanel },
    },
  ]}
  onItemClick={(item) => openDetail(item.id)}
/>
```

Let users tick tasks off themselves with `onToggle`. Each row renders a native HubSpot `Checkbox`; you own the `done` state:

```jsx
const [items, setItems] = useState(SETUP_TASKS);

<OnboardingChecklist
  title="Launch checklist"
  description="Complete setup to enable team-wide rollout."
  items={items}
  onToggle={(item, nextDone) =>
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, done: nextDone } : i)))
  }
/>
```

## Features

- **Arbitrary step content** — each step's `render(ctx)` returns any node; the wizard is layout, navigation, and gating only.
- **Shared values bag** — `ctx.values` / `ctx.setValues` let steps accumulate data; `onComplete(values)` hands the finished bag back.
- **Validate gating** — a step's `validate(ctx)` returning a non-empty string blocks Next/Finish and renders the message as an inline error `Alert`.
- **Linear reachability** — future steps are disabled until every prior required step is completed; `optional` steps are skippable; `allowJumpAhead` opens everything.
- **Native side step-nav** (vertical, default): HubSpot's `SideNav` / `SideNavItem`, including its dark left active-step bar, with status dots (success = done, info = current), an `Optional` count badge, disabled unreachable steps, and `sideNavProps` pass-through (e.g. `headingText`).
- **Native StepIndicator** (horizontal): `stepNames` + `currentStep` + click-to-navigate, with `stepIndicatorProps` pass-through. ReactNode step titles are flattened to text for both native navs, which only accept strings.
- **Back / Next / Finish footer** — secondary Back (disabled on the first step), primary Next/Finish; replace it wholesale with `renderFooter`.
- **Controlled or uncontrolled** — `step` / `defaultStep` / `onStepChange`, by step id or index.
- **OnboardingChecklist** — native `ProgressBar` (done/total), success-marker rows or interactive native `Checkbox` rows (`onToggle`), inline action buttons, real `Link`s for `href` items and link-styled `Button`s for `onItemClick`, optional Accordion collapse that defaults open while work remains.

## Review / summary step

A review step is just a step that renders the values bag. Pair it with `KeyValueList` from `hs-uix/common-components`:

```jsx
import { KeyValueList } from "hs-uix/common-components";

{
  id: "review",
  title: "Review",
  description: "Confirm before creating the record.",
  render: ({ values, goTo }) => (
    <Flex direction="column" gap="sm">
      <KeyValueList
        items={[
          { label: "Email", value: values.email },
          { label: "Plan", value: values.plan },
        ]}
      />
      <Button variant="secondary" size="xs" onClick={() => goTo("details")}>
        Edit details
      </Button>
    </Flex>
  ),
}
```

The Finish button on the last step runs that step's `validate` (if any) and then calls `onComplete(values)`.

## `<Wizard>` props

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| `steps` | `WizardStep[]` | `[]` | `{ id, title, description?, optional?, render?, validate? }`. Missing ids become `step-<index>`. |
| `step` | `string \| number` | — | Controlled current step (id or zero-based index). |
| `defaultStep` | `string \| number` | `0` | Initial step when uncontrolled. |
| `onStepChange` | `(stepId, stepIndex) => void` | — | Fires on every transition (Next, Back, nav click). |
| `onComplete` | `(values) => void` | — | Finish pressed on the last step and its validate passed. |
| `defaultValues` | `object` | `{}` | Initial contents of the shared values bag. |
| `onValuesChange` | `(values) => void` | — | Observer for every `setValues` call. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Vertical = native `SideNav` beside the content; horizontal = native `StepIndicator` above it. |
| `sideNavProps` | `WizardSideNavProps` | — | Spread onto the native `SideNav` in vertical orientation (`headingText`, `aria-label`, `divider`, `variant`, `testId`). |
| `showStepNav` | `boolean` | `true` | Hide the nav entirely (footer still navigates). |
| `allowJumpAhead` | `boolean` | `false` | Let users click any future step without completing prior ones. |
| `showStepHeader` | `boolean` | `true` | Render the active step's title/description above its content. |
| `labels` | `WizardLabels` | — | `{ back, next, finish, optional, errorTitle }` overrides. |
| `renderFooter` | `(ctx) => node` | — | Replaces the footer; ctx adds `{ isFirst, isLast, error, labels }`. |
| `navFlex` / `contentFlex` | `number` | `2` / `5` | Flex ratios for the vertical layout columns. |
| `stepIndicatorProps` | `WizardStepIndicatorProps` | — | Spread onto the native StepIndicator (`variant`, `circleSize`). |

### Step context (`ctx`)

Passed to `render`, `validate`, and `renderFooter`:

| Key | Type | Notes |
|-----|------|-------|
| `stepId` | `string \| null` | Active step id. |
| `stepIndex` | `number` | Zero-based index. |
| `goNext()` | `() => void` | Validates, then advances (or completes on the last step). |
| `goBack()` | `() => void` | Previous step — never gated. |
| `goTo(stepOrId)` | `(string \| number) => void` | No-op when the target isn't reachable. |
| `values` | `object` | Shared values bag. |
| `setValues(patch)` | `(object \| fn) => void` | Object patches shallow-merge; updater functions replace. |

### Gating rules

- **Back** is never gated; revisiting a completed step keeps its success marker.
- **Next/Finish** runs the active step's `validate(ctx)`. A non-empty string blocks and shows an error Alert; `true`/`undefined`/`false` pass. Validation is sync-only — run async checks in the step itself and gate with a value in the bag.
- `setValues(...)` followed by `goNext()` in the same handler validates and completes with the freshly written values.
- A future step is clickable only when every step before it is completed or `optional` (linear), or when `allowJumpAhead` is on.
- Completion is recorded per step id and is not invalidated by later edits — re-validate in `onComplete` if steps can be undone retroactively.

## `<OnboardingChecklist>` props

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| `items` | `OnboardingChecklistItem[]` | `[]` | `{ id?, title?, description?, done?, href?, onToggle?, action? }`. `href` is a string or `{ url, external? }`; `action` is `{ label, onClick?, variant?, disabled? }`; `onToggle` overrides the top-level handler for that item. |
| `title` | `ReactNode` | — | Card heading. In collapsible mode it becomes the Accordion title, flattened to text (the native Accordion only accepts strings). |
| `description` | `ReactNode` | — | Microcopy under the heading — or at the top of the Accordion body in collapsible mode. |
| `progress` | `boolean` | `true` | Show the `ProgressBar` headline (`value=done`, `maxValue=total`). |
| `onItemClick` | `(item) => void` | — | Makes item titles (without `href`) link-styled native Buttons. Items with `href` always render a real `Link`. |
| `onToggle` | `(item, nextDone) => void` | — | Renders each item as an interactive native `Checkbox` (title as the label, string descriptions as its description). Applies to items without `href`, and only when `onItemClick` isn't set. Action buttons still render beside the checkbox. |
| `collapsible` | `boolean` | `false` | Wrap in an Accordion; defaults open while items remain incomplete. |
| `defaultOpen` | `boolean` | data-driven | Override the collapsible default-open behavior. |
| `showCompletedActions` | `boolean` | `false` | Keep action buttons on done rows. |
| `labels` | `OnboardingChecklistLabels` | — | `progress(done, total)` (bar value description), `defaultTitle` (Accordion title fallback, `"Getting started"`), `accordionTitle(title, done, total)` (default `"{title} ({done}/{total})"`). |

Completion is data-driven: the host marks items `done` (directly, or in response to `onToggle`). The checklist renders state, it never owns it.

## Layout guidance

- **Narrow CRM cards (~400px):** prefer `orientation="horizontal"` (or `showStepNav={false}`) — a side nav plus content is cramped below ~600px. `OnboardingChecklist` rows keep the action button on the right with `wrap="nowrap"`; keep item titles short.
- **CRM middle tabs and App Pages:** the default vertical `SideNav` reads best. Tune the split with `navFlex` / `contentFlex` (default `2` / `5`).

## State helpers

The pure rules behind both components are exported for custom flows and tests: `normalizeWizardSteps`, `findStepIndex`, `resolveStepIndex`, `isStepComplete`, `completeStep`, `getStepStatus`, `isStepReachable`, `getNextIndex`, `getBackIndex`, `validateStep`, `getCompletionPercent`, `getStepNames`, `getChecklistProgress`.

## Migrating from `hs-uix/experimental`

`Wizard` and `OnboardingChecklist` graduated to `hs-uix/wizard` in v3.0 (also re-exported from the root `hs-uix` barrel). Change the import path; props are unchanged except:

- `navVariant` is removed — the vertical nav is always the native `SideNav` (the SDK floor is `@hubspot/ui-extensions >= 1.2.0`).
- Clickable checklist titles render as link-styled `Button`s instead of href-less `Link`s; add `href` to an item for real navigation.
- Collapsible checklists now show the `description` and the `done/total` count in the Accordion title.
- New: `onToggle` (top-level or per item) turns checklist rows into native `Checkbox`es.

See [MIGRATING.md](../../MIGRATING.md#10-wizard-and-onboardingchecklist) for the full v2 → v3 guide.
