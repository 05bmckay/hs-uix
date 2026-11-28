import type { ReactElement } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import {
  MasterDetailPage,
  SettingsPage,
  useSettingsForm,
  type MasterDetailPageProps,
  type SettingsPageProps,
} from "../pages";

expectAssignable<MasterDetailPageProps>({
  title: "Customers",
  description: "Manage active accounts.",
  header: "page",
  layout: "split",
  sections: [
    { id: "all", title: "All accounts", count: 12, render: () => "Table" },
    { id: "enterprise", title: "Enterprise", render: () => "Filtered" },
  ],
});

expectType<ReactElement | null>(MasterDetailPage({ title: "Workspace", sections: [] }));

expectAssignable<SettingsPageProps>({
  title: "App settings",
  dirtyCount: 2,
  isDirty: true,
  onSave: async () => {},
  onCancel: () => {},
  children: "Form",
});

expectType<ReactElement | null>(SettingsPage({ title: "Settings", children: null }));

const formBinding = useSettingsForm({
  onSave: async () => {},
});
expectType<number>(formBinding.dirtyCount);
expectType<boolean>(formBinding.isDirty);

expectError(MasterDetailPage({ title: "Bad", header: "unknown" }));
expectError(SettingsPage({ title: "Bad", layout: "grid" }));
