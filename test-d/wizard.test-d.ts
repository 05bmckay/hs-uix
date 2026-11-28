import type { ReactNode } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import {
  OnboardingChecklist,
  Wizard,
  type OnboardingChecklistProps,
  type WizardProps,
} from "../wizard";

expectAssignable<WizardProps>({
  steps: [
    { id: "basics", title: "Basics", render: ({ values }) => String(values.name || "") },
    { id: "review", title: "Review", optional: true, render: () => "Done" },
  ],
  orientation: "vertical",
  sideNavProps: { headingText: "Setup" },
  onComplete: (values) => expectType<Record<string, unknown>>(values),
});

expectType<ReactNode>(Wizard({ steps: [] }));

expectAssignable<OnboardingChecklistProps>({
  title: "Getting started",
  items: [
    { id: "a", title: "Connect CRM", done: true },
    { id: "b", title: "Import contacts", done: false, href: "https://example.com" },
  ],
  collapsible: true,
});

expectType<ReactNode>(OnboardingChecklist({ items: [] }));

// navVariant removed in v3 (always native SideNav in vertical orientation)
expectError(Wizard({ steps: [], navVariant: "list" }));
