import type { ComponentProps, ReactElement, ReactNode } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import * as root from "../index";

expectType<ReactNode>(root.Wizard({ steps: [] }));
expectType<ReactNode>(root.OnboardingChecklist({ items: [] }));
expectType<ReactElement | null>(root.MasterDetailPage({ title: "App", sections: [] }));
expectType<ReactElement | null>(root.SettingsPage({ title: "Settings", children: null }));
expectType<ReactNode>(root.Skeleton({ loading: true, variant: "table" }));
expectType<ReactNode>(root.CrmLookupSelect({ objectType: "contacts", pageSize: 10 }));
expectAssignable<ComponentProps<typeof root.SafeIllustration>>({ name: "deals" });

// Removed in v3
expectError(root.SafePopover);
expectError(root.useCrmSearchDataSource);
expectError(root.ExperimentalDataTable);
