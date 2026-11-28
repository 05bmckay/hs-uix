import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import {
  Alert,
  Button,
  EmptyState,
  ErrorState,
  Heading,
  Input,
  LoadingButton,
  LoadingSpinner,
  SearchInput,
  Select,
  SideNav,
  SideNavItem,
  Text,
  Tile,
} from "@hubspot/ui-extensions";
import { SettingsView } from "@hubspot/ui-extensions/experimental";
import {
  PageBreadcrumbs,
  PageHeader,
  PageSideNavItem,
  PageTitle,
} from "@hubspot/ui-extensions/pages";

import { MasterDetailPage } from "./MasterDetailPage.jsx";
import { SettingsPage, useSettingsForm } from "./SettingsPage.jsx";
import {
  filterItemsByTitle,
  firstSelectableSectionId,
  normalizeSections,
  resolveActiveSectionId,
} from "./pageNav.js";
import { FormBuilder } from "../form/FormBuilder.jsx";

const render = (node, location = "pages") => {
  const renderer = createRenderer(location);
  renderer.render(node);
  return renderer;
};

const texts = (renderer) => renderer.findAll(Text).map((t) => t.text);
const buttonByText = (renderer, label) =>
  [...renderer.findAll(Button), ...renderer.findAll(LoadingButton)].find((b) => b.text === label);
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const RECORDS = [
  { id: 1, name: "Acme", open: 3, health: "success" },
  { id: 2, name: "Globex", open: 0, health: "warning" },
  { id: 3, name: "Initech", open: 1, health: "danger" },
];

describe("pageNav helpers", () => {
  const sections = normalizeSections([
    { title: "General" },
    { id: "team", title: "Team", children: [{ id: "members", title: "Members" }, { id: "roles", title: "Roles", disabled: true }] },
    null,
  ]);

  it("normalizes ids and nested groups", () => {
    expect(sections.map((s) => s.id)).toEqual(["section-0", "team"]);
    expect(sections[1].children.map((s) => s.id)).toEqual(["members", "roles"]);
  });

  it("resolves active sections, skipping groups and disabled entries", () => {
    expect(firstSelectableSectionId(sections)).toBe("section-0");
    expect(resolveActiveSectionId(sections, "members")).toBe("members");
    expect(resolveActiveSectionId(sections, "team")).toBe("section-0");
    expect(resolveActiveSectionId(sections, "roles")).toBe("section-0");
    expect(resolveActiveSectionId(sections, "missing")).toBe("section-0");
  });

  it("filters records by title, case-insensitively", () => {
    expect(filterItemsByTitle(RECORDS, "  GLO ", (r) => r.name)).toEqual([RECORDS[1]]);
    expect(filterItemsByTitle(RECORDS, "", (r) => r.name)).toBe(RECORDS);
  });
});

describe("MasterDetailPage — page chrome", () => {
  it("renders native PageTitle, breadcrumbs, and PageHeader actions", () => {
    const onExport = vi.fn();
    const renderer = render(
      <MasterDetailPage
        title="Accounts"
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Accounts" }]}
        primaryAction={{ label: "New account", to: "/accounts/new" }}
        secondaryActions={[{ label: "Export", onClick: onExport }, { label: "Docs", href: "https://example.com" }]}
        items={RECORDS}
        renderDetail={(item) => <Text>{`Detail ${item.name}`}</Text>}
      />
    );

    expect(renderer.find(PageTitle).text).toBe("Accounts");
    const crumbs = renderer.find(PageBreadcrumbs);
    expect(crumbs.find(PageBreadcrumbs.PageLink).props.to).toBe("/");
    expect(crumbs.find(PageBreadcrumbs.Current).text).toBe("Accounts");

    const header = renderer.find(PageHeader);
    expect(header.find(PageHeader.PrimaryAction).find(PageHeader.PageLink).props.to).toBe("/accounts/new");
    const secondary = header.find(PageHeader.SecondaryActions).findAll(PageHeader.Link);
    expect(secondary.map((l) => l.text)).toEqual(["Export", "Docs"]);
    secondary[0].trigger("onClick");
    expect(onExport).toHaveBeenCalled();
  });

  it("header='inline' draws an in-flow Heading with Buttons instead of page chrome", () => {
    const onNew = vi.fn();
    const renderer = render(
      <MasterDetailPage
        header="inline"
        title="Accounts"
        description="Every account you own"
        primaryAction={{ label: "New", onClick: onNew }}
        secondaryActions={[{ label: "Route only", to: "/x" }]}
        items={[]}
      />,
      "crm.record.tab"
    );
    expect(renderer.maybeFind(PageTitle)).toBeNull();
    expect(renderer.maybeFind(PageHeader)).toBeNull();
    expect(renderer.find(Heading).text).toBe("Accounts");
    expect(texts(renderer)).toContain("Every account you own");
    // Route-only actions can't navigate outside App Pages → skipped.
    expect(buttonByText(renderer, "Route only")).toBeUndefined();
    buttonByText(renderer, "New").trigger("onClick");
    expect(onNew).toHaveBeenCalled();
  });
});

describe("MasterDetailPage — items (master/detail)", () => {
  const renderDetail = (item) => <Text>{`Detail ${item.name}`}</Text>;

  it("lists records in a SideNav and auto-selects the first one", () => {
    const renderer = render(
      <MasterDetailPage
        title="Accounts"
        navTitle="Accounts"
        items={RECORDS}
        getItemCount={(r) => r.open}
        getItemStatus={(r) => r.health}
        renderDetail={renderDetail}
      />
    );
    const nav = renderer.find(SideNav);
    expect(nav.props.headingText).toBe("Accounts");
    expect(nav.props.value).toBe("1");
    const items = renderer.findAll(SideNavItem);
    expect(items.map((i) => i.props.title)).toEqual(["Acme", "Globex", "Initech"]);
    expect(items[0].props.count).toBe(3);
    expect(items[2].props.statusDot).toBe("danger");
    expect(texts(renderer)).toContain("Detail Acme");
  });

  it("selects records on click and reports onSelectItem(id, item)", () => {
    const onSelectItem = vi.fn();
    const renderer = render(
      <MasterDetailPage items={RECORDS} renderDetail={renderDetail} onSelectItem={onSelectItem} />
    );
    renderer.findAll(SideNavItem)[1].trigger("onClick");
    expect(onSelectItem).toHaveBeenCalledWith("2", RECORDS[1]);
    expect(renderer.find(SideNav).props.value).toBe("2");
    expect(texts(renderer)).toContain("Detail Globex");
  });

  it("controlled selection: null shows the no-selection state", () => {
    const Controlled = () => {
      const [id, setId] = useState(null);
      return <MasterDetailPage items={RECORDS} selectedItemId={id} onSelectItem={setId} renderDetail={renderDetail} />;
    };
    const renderer = render(<Controlled />);
    expect(renderer.find(EmptyState).props.title).toBe("Select a record");
    renderer.findAll(SideNavItem)[2].trigger("onClick");
    expect(texts(renderer)).toContain("Detail Initech");
  });

  it("filters the list with client-side search", () => {
    const renderer = render(<MasterDetailPage items={RECORDS} searchable renderDetail={renderDetail} />);
    renderer.find(SearchInput).trigger("onInput", "ini");
    expect(renderer.findAll(SideNavItem).map((i) => i.props.title)).toEqual(["Initech"]);
    renderer.find(SearchInput).trigger("onInput", "zzz");
    expect(renderer.findAll(SideNavItem)).toHaveLength(0);
    expect(texts(renderer)).toContain("No matches");
  });

  it("hands search to the server when onSearchChange is provided", () => {
    const onSearchChange = vi.fn();
    const renderer = render(
      <MasterDetailPage items={RECORDS} searchable onSearchChange={onSearchChange} renderDetail={renderDetail} />
    );
    renderer.find(SearchInput).trigger("onInput", "glo");
    expect(onSearchChange).toHaveBeenCalledWith("glo");
    expect(renderer.findAll(SideNavItem)).toHaveLength(3);
  });

  it("shows loading, error (with retry), and empty states full-width", () => {
    const loading = render(<MasterDetailPage items={[]} loading />);
    expect(loading.find(LoadingSpinner)).toBeTruthy();
    expect(loading.maybeFind(SideNav)).toBeNull();

    const onRetry = vi.fn();
    const failed = render(<MasterDetailPage items={RECORDS} error="Couldn't load accounts" onRetry={onRetry} />);
    expect(failed.find(ErrorState).props.title).toBe("Couldn't load accounts");
    expect(failed.maybeFind(SideNav)).toBeNull();
    buttonByText(failed, "Try again").trigger("onClick");
    expect(onRetry).toHaveBeenCalled();

    const empty = render(<MasterDetailPage items={[]} labels={{ emptyTitle: "No accounts" }} />);
    expect(empty.find(EmptyState).props.title).toBe("No accounts");
    expect(empty.maybeFind(SideNav)).toBeNull();
  });

  it("layout='stacked' swaps the SideNav for a native Select", () => {
    const renderer = render(<MasterDetailPage items={RECORDS} layout="stacked" renderDetail={renderDetail} />);
    expect(renderer.maybeFind(SideNav)).toBeNull();
    const select = renderer.find(Select);
    expect(select.props.options.map((o) => o.label)).toEqual(["Acme", "Globex", "Initech"]);
    select.trigger("onChange", "3");
    expect(texts(renderer)).toContain("Detail Initech");
  });
});

describe("MasterDetailPage — sections", () => {
  const SECTIONS = [
    { id: "overview", title: "Overview", description: "At a glance", render: () => <Text>Overview body</Text> },
    {
      id: "data",
      title: "Data",
      children: [
        { id: "imports", title: "Imports", count: 2, render: () => <Text>Imports body</Text> },
        { id: "exports", title: "Exports", render: () => <Text>Exports body</Text> },
      ],
    },
  ];

  it("renders local SideNavItems with nested groups and section headers", () => {
    const onSectionChange = vi.fn();
    const renderer = render(<MasterDetailPage sections={SECTIONS} onSectionChange={onSectionChange} />);
    expect(renderer.find(SideNav).props.value).toBe("overview");
    expect(renderer.find(Heading).text).toBe("Overview");
    expect(texts(renderer)).toContain("At a glance");
    expect(texts(renderer)).toContain("Overview body");

    const items = renderer.findAll(SideNavItem);
    expect(items.map((i) => i.props.title)).toEqual(["Overview", "Data", "Imports", "Exports"]);
    expect(items[1].props.onClick).toBeUndefined(); // group header
    items[2].trigger("onClick");
    expect(onSectionChange).toHaveBeenCalledWith("imports", expect.objectContaining({ id: "imports" }));
    expect(texts(renderer)).toContain("Imports body");
  });

  it("uses PageSideNavItem for route sections and leaves SideNav value unset", () => {
    const renderer = render(
      <MasterDetailPage
        sections={[
          { id: "home", title: "Home", to: "/", exact: true, icon: "home" },
          { id: "reports", title: "Reports", to: "/reports", params: { tab: "all" } },
        ]}
      >
        <Text>Routed content</Text>
      </MasterDetailPage>
    );
    expect(renderer.find(SideNav).props.value).toBeUndefined();
    const links = renderer.findAll(PageSideNavItem);
    expect(links.map((l) => l.props.to)).toEqual(["/", "/reports"]);
    expect(links[1].props.params).toEqual({ tab: "all" });
    expect(texts(renderer)).toContain("Routed content");
  });
});

describe("SettingsPage — save bar", () => {
  it("hides the save bar until dirty, then shows count + Cancel/Save", () => {
    const clean = render(<SettingsPage title="Settings"><Text>Body</Text></SettingsPage>, "settings");
    expect(clean.maybeFind(Tile)).toBeNull();
    expect(clean.find(Heading).text).toBe("Settings");

    const onCancel = vi.fn();
    const dirty = render(
      <SettingsPage title="Settings" dirtyCount={3} onSave={() => {}} onCancel={onCancel}>
        <Text>Body</Text>
      </SettingsPage>,
      "settings"
    );
    expect(texts(dirty)).toContain("3 unsaved changes");
    buttonByText(dirty, "Cancel").trigger("onClick");
    expect(onCancel).toHaveBeenCalled();
    expect(buttonByText(dirty, "Save").props.disabled).toBe(false);
  });

  it("uses singular copy and the generic message when only isDirty is known", () => {
    expect(texts(render(<SettingsPage dirtyCount={1} onSave={() => {}} />, "settings"))).toContain("1 unsaved change");
    expect(texts(render(<SettingsPage isDirty onSave={() => {}} />, "settings"))).toContain("You have unsaved changes");
  });

  it("tracks an async save: loading button, then success alert", async () => {
    let resolveSave;
    const onSave = vi.fn(() => new Promise((resolve) => { resolveSave = resolve; }));
    const Harness = () => {
      const [dirty, setDirty] = useState(true);
      return (
        <SettingsPage
          isDirty={dirty}
          onSave={async () => {
            await onSave();
            setDirty(false);
          }}
        />
      );
    };
    const renderer = render(<Harness />, "settings");
    buttonByText(renderer, "Save").trigger("onClick");
    await flush();
    expect(renderer.find(LoadingButton).props.loading).toBe(true);
    expect(buttonByText(renderer, "Cancel").props.disabled).toBe(true);

    resolveSave();
    await flush();
    expect(renderer.maybeFind(Tile)).toBeNull();
    expect(renderer.find(Alert).props).toMatchObject({ variant: "success", title: "Changes saved" });
  });

  it("surfaces a rejected save as a danger Alert and keeps the bar", async () => {
    const renderer = render(
      <SettingsPage isDirty onSave={() => Promise.reject(new Error("Quota exceeded"))} />,
      "settings"
    );
    buttonByText(renderer, "Save").trigger("onClick");
    await flush();
    const alert = renderer.find(Alert);
    expect(alert.props.variant).toBe("danger");
    expect(alert.text).toContain("Quota exceeded");
    expect(renderer.find(Tile)).toBeTruthy();
  });

  it("honors controlled saving / saveError / saveSuccess", () => {
    const saving = render(<SettingsPage isDirty saving onSave={() => {}} />, "settings");
    expect(saving.find(LoadingButton).props.loading).toBe(true);

    const failed = render(<SettingsPage saveError="Server down" onSave={() => {}} />, "settings");
    expect(failed.find(Alert).text).toContain("Server down");
    expect(failed.find(Tile)).toBeTruthy();

    const saved = render(<SettingsPage saveSuccess="All set" />, "settings");
    expect(saved.find(Alert).props.variant).toBe("success");
    expect(saved.find(Alert).text).toContain("All set");
  });

  it("supports a top save bar and label overrides", () => {
    const renderer = render(
      <SettingsPage
        dirtyCount={2}
        onSave={() => {}}
        saveBarPosition="top"
        labels={{ save: "Publish", unsavedChanges: (n) => `${n} edits` }}
      />,
      "settings"
    );
    expect(texts(renderer)).toContain("2 edits");
    expect(buttonByText(renderer, "Publish")).toBeTruthy();
  });

  it("delegates the bar to the experimental SettingsView when opted in", async () => {
    const onSave = vi.fn();
    const renderer = render(
      <SettingsPage useNativeSettingsView dirtyCount={4} onSave={onSave} onCancel={() => {}}>
        <Text>Body</Text>
      </SettingsPage>,
      "settings"
    );
    const view = renderer.find(SettingsView);
    expect(view.props.saveBarVisible).toBe(true);
    expect(view.props.numberOfSettingsChanged).toBe(4);
    expect(renderer.maybeFind(Tile)).toBeNull();
    view.trigger("onSave");
    await flush();
    expect(onSave).toHaveBeenCalled();
  });
});

describe("SettingsPage — sections", () => {
  it("renders a left SideNav and switches sections", () => {
    const renderer = render(
      <SettingsPage
        title="App settings"
        navTitle="Settings"
        sections={[
          { id: "general", title: "General", render: () => <Text>General body</Text> },
          { id: "sync", title: "Sync", statusDot: "warning", render: () => <Text>Sync body</Text> },
        ]}
      />,
      "settings"
    );
    expect(renderer.find(SideNav).props.headingText).toBe("Settings");
    expect(texts(renderer)).toContain("General body");
    renderer.findAll(SideNavItem)[1].trigger("onClick");
    expect(renderer.find(SideNav).props.value).toBe("sync");
    expect(texts(renderer)).toContain("Sync body");
  });

  it("shows loading and error states in the content column", () => {
    expect(render(<SettingsPage loading />, "settings").find(LoadingSpinner)).toBeTruthy();
    expect(render(<SettingsPage error />, "settings").find(ErrorState).props.title).toBe("Couldn't load settings");
  });
});

describe("useSettingsForm + FormBuilder", () => {
  const FIELDS = [
    { name: "company", label: "Company", type: "text", required: true },
    { name: "region", label: "Region", type: "text" },
  ];

  const Harness = ({ onSave }) => {
    const settings = useSettingsForm({ onSave });
    return (
      <SettingsPage title="Settings" {...settings.settingsProps}>
        <FormBuilder fields={FIELDS} initialValues={{ company: "Acme", region: "EU" }} {...settings.formProps} />
      </SettingsPage>
    );
  };

  const input = (renderer, name) => renderer.findAll(Input).find((i) => i.props.name === name);

  it("counts dirty fields, saves values + dirty names, then clears the bar", async () => {
    const onSave = vi.fn();
    const renderer = render(<Harness onSave={onSave} />, "settings");
    expect(renderer.maybeFind(Tile)).toBeNull();
    // FormBuilder's own submit row is hidden in favor of the save bar.
    expect(buttonByText(renderer, "Submit")).toBeUndefined();

    input(renderer, "region").trigger("onChange", "US");
    expect(texts(renderer)).toContain("1 unsaved change");

    buttonByText(renderer, "Save").trigger("onClick");
    await flush();
    expect(onSave).toHaveBeenCalledWith({ company: "Acme", region: "US" }, ["region"]);
    expect(renderer.maybeFind(Tile)).toBeNull();
    expect(renderer.find(Alert).props.variant).toBe("success");
  });

  it("Cancel restores the last saved values", async () => {
    const renderer = render(<Harness onSave={() => {}} />, "settings");
    input(renderer, "region").trigger("onChange", "US");
    buttonByText(renderer, "Save").trigger("onClick");
    await flush();

    input(renderer, "region").trigger("onChange", "APAC");
    input(renderer, "company").trigger("onChange", "Globex");
    expect(texts(renderer)).toContain("2 unsaved changes");

    buttonByText(renderer, "Cancel").trigger("onClick");
    expect(input(renderer, "region").props.value).toBe("US");
    expect(input(renderer, "company").props.value).toBe("Acme");
    expect(renderer.maybeFind(Tile)).toBeNull();
  });

  it("does not save (or report success) when validation fails", async () => {
    const onSave = vi.fn();
    const renderer = render(<Harness onSave={onSave} />, "settings");
    input(renderer, "company").trigger("onChange", "");
    buttonByText(renderer, "Save").trigger("onClick");
    await flush();
    expect(onSave).not.toHaveBeenCalled();
    expect(renderer.maybeFind(Alert, { variant: "success" })).toBeNull();
    expect(renderer.find(Tile)).toBeTruthy();
  });
});
