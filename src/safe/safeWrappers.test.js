import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Icon, Illustration, EmptyState, ScoreCircle, StatisticsTrend, Select } from "@hubspot/ui-extensions";
import { SafeIcon } from "./SafeIcon.js";
import { SafeIllustration } from "./SafeIllustration.js";
import { SafeEmptyState } from "./SafeEmptyState.js";
import { SafeScoreCircle } from "./SafeScoreCircle.js";
import { SafeStatisticsTrend } from "./SafeStatisticsTrend.js";
import {
  SafeSelect,
  SafeDataTable,
  SafeCrmDataTable,
  SafeCrmAssociationsDataTable,
  SafeCrmKanban,
  SafeFormBuilder,
} from "./safeComponents.js";
import { withSafeArrayProps } from "./withSafeArrayProps.js";
import { resetSafeWarnings } from "./warnings.js";
import {
  NATIVE_ICON_NAMES,
  ICON_NAME_ALIASES,
  EMPTY_STATE_IMAGES,
  EMPTY_STATE_IMAGE_ALIASES,
  ILLUSTRATION_NAMES,
  ILLUSTRATION_NAME_ALIASES,
  TREND_DIRECTIONS,
  TREND_DIRECTION_ALIASES,
  SAFE_ARRAY_PROPS,
  SAFE_DERIVE_PROPS,
} from "./index.js";

beforeEach(() => {
  resetSafeWarnings();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("SafeIcon", () => {
  it("passes valid names straight through to the native Icon", () => {
    const el = SafeIcon({ name: "edit", color: "success" });
    expect(el.type).toBe(Icon);
    expect(el.props).toEqual({ name: "edit", color: "success" });
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("auto-repairs known aliases with a one-time warning", () => {
    const el = SafeIcon({ name: "duplicate" });
    expect(el.props.name).toBe("copy");
    SafeIcon({ name: "duplicate" });
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('"duplicate"'));
  });

  it("renders an alert xCircle placeholder for unknown names", () => {
    const el = SafeIcon({ name: "definitely-not-real" });
    expect(el.props.name).toBe("xCircle");
    expect(el.props.color).toBe("alert");
    expect(el.props.screenReaderText).toBe("Invalid icon: definitely-not-real");
  });

  it("placeholder defaults beat caller props (rest spread first)", () => {
    const el = SafeIcon({ name: "nope", color: "success", screenReaderText: "x" });
    expect(el.props.color).toBe("alert");
    expect(el.props.name).toBe("xCircle");
    expect(el.props.screenReaderText).toBe("Invalid icon: nope");
  });

  it("treats a missing name as invalid", () => {
    const el = SafeIcon({});
    expect(el.props.name).toBe("xCircle");
    expect(el.props.screenReaderText).toBe("Invalid icon: (missing)");
  });
});

describe("SafeIllustration", () => {
  it("passes valid names straight through and defaults missing alt to empty string", () => {
    const el = SafeIllustration({ name: "deals", width: 120 });
    expect(el.type).toBe(Illustration);
    expect(el.props).toEqual({ name: "deals", alt: "", width: 120 });
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("repairs EmptyState-only names and aliases with a one-time warning", () => {
    const el = SafeIllustration({ name: "building", alt: "Office" });
    expect(el.props.name).toBe("companies");
    expect(el.props.alt).toBe("Office");
    SafeIllustration({ name: "building", alt: "Office" });
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it("falls back to emptyStateCharts for unknown names", () => {
    const el = SafeIllustration({ name: "totally-unknown" });
    expect(el.props.name).toBe("emptyStateCharts");
    expect(el.props.alt).toBe("");
    expect(console.warn).toHaveBeenCalledTimes(1);
  });
});

describe("SafeEmptyState", () => {
  it("passes valid and missing imageName through", () => {
    expect(SafeEmptyState({ imageName: "deals" }).props.imageName).toBe("deals");
    expect(SafeEmptyState({ title: "t" }).props.imageName).toBeUndefined();
    expect(SafeEmptyState({ imageName: "deals" }).type).toBe(EmptyState);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("repairs known aliases", () => {
    expect(SafeEmptyState({ imageName: "new-project" }).props.imageName).toBe("components");
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it("falls back to components for unknown values instead of throwing", () => {
    const el = SafeEmptyState({ imageName: "garbage", title: "t" });
    expect(el.props.imageName).toBe("components");
    expect(el.props.title).toBe("t");
  });
});

describe("SafeStatisticsTrend", () => {
  it("passes valid directions and non-strings through untouched", () => {
    expect(SafeStatisticsTrend({ direction: "decrease" }).props.direction).toBe("decrease");
    expect(SafeStatisticsTrend({}).props.direction).toBeUndefined();
    expect(SafeStatisticsTrend({ direction: "increase" }).type).toBe(StatisticsTrend);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("aliases the common present-participle forms", () => {
    expect(SafeStatisticsTrend({ direction: "increasing" }).props.direction).toBe("increase");
    expect(SafeStatisticsTrend({ direction: "down" }).props.direction).toBe("decrease");
  });

  it("defaults unknown strings to increase, beating caller direction", () => {
    const el = SafeStatisticsTrend({ direction: "sideways", value: "5%" });
    expect(el.props.direction).toBe("increase");
    expect(el.props.value).toBe("5%");
  });
});

describe("pre-wrapped components", () => {
  // forwardRef components — invoke .render directly to inspect the element.
  it("SafeSelect coerces options", () => {
    const el = SafeSelect.render({ label: "L" }, null);
    expect(el.type).toBe(Select);
    expect(el.props.options).toEqual([]);
    expect(el.props.label).toBe("L");
  });

  it("SafeDataTable coerces every required collection prop", () => {
    const el = SafeDataTable.render({ data: "not-an-array" }, null);
    expect(el.props.data).toEqual([]);
    expect(el.props.columns).toEqual([]);
    expect(el.props.searchFields).toEqual([]);
    expect(el.props.filters).toEqual([]);
    expect(el.props.selectionActions).toEqual([]);
    expect(console.warn).toHaveBeenCalledTimes(1); // only data was non-null
  });

  it("SafeCrmDataTable leaves omitted columns alone so auto-derive still runs", () => {
    const el = SafeCrmDataTable.render({ objectType: "deal" }, null);
    expect("columns" in el.props).toBe(false);
    expect(console.warn).not.toHaveBeenCalled();

    const repaired = SafeCrmDataTable.render({ objectType: "deal", columns: "oops" }, null);
    expect("columns" in repaired.props).toBe(false);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it("SafeCrmAssociationsDataTable leaves omitted columns alone and drops invalid non-arrays", () => {
    const el = SafeCrmAssociationsDataTable.render({ toObjectType: "deals" }, null);
    expect("columns" in el.props).toBe(false);
    expect(console.warn).not.toHaveBeenCalled();

    const repaired = SafeCrmAssociationsDataTable.render({ toObjectType: "deals", columns: "bad" }, null);
    expect("columns" in repaired.props).toBe(false);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it("SafeCrmKanban derives stages but still coerces cardFields", () => {
    const el = SafeCrmKanban.render({ objectType: "deal", groupBy: "dealstage" }, null);
    expect("stages" in el.props).toBe(false);
    expect(el.props.cardFields).toEqual([]);
  });

  it("SafeFormBuilder forwards its imperative ref", () => {
    const ref = { current: null };
    const el = SafeFormBuilder.render({ fields: [] }, ref);
    expect(el.ref).toBe(ref);
  });
});

describe("withSafeArrayProps", () => {
  const Probe = (props) => props;
  const renderSafe = (Safe, props, ref = null) => Safe.render(props ?? {}, ref);

  it("returns undefined for a missing component", () => {
    expect(withSafeArrayProps(undefined, "Nope", ["items"])).toBeUndefined();
  });

  it("passes real arrays through by reference and keeps other props", () => {
    const Safe = withSafeArrayProps(Probe, "Probe", ["items"]);
    const items = [1, 2];
    const el = renderSafe(Safe, { items, title: "t" });
    expect(el.type).toBe(Probe);
    expect(el.props.items).toBe(items);
    expect(el.props.title).toBe("t");
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("coerces null/undefined to [] silently", () => {
    const Safe = withSafeArrayProps(Probe, "Probe", ["items", "fields"]);
    const el = renderSafe(Safe, { items: null });
    expect(el.props.items).toEqual([]);
    expect(el.props.fields).toEqual([]);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("coerces non-arrays to [] with a one-time warning", () => {
    const Safe = withSafeArrayProps(Probe, "Probe", ["items"]);
    expect(renderSafe(Safe, { items: "oops" }).props.items).toEqual([]);
    expect(renderSafe(Safe, { items: 42 }).props.items).toEqual([]);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("Probe.items must be an array")
    );
  });

  it("derive props: null/undefined pass through, non-arrays are dropped with a warning", () => {
    const Safe = withSafeArrayProps(Probe, "Probe", [], ["columns"]);
    expect("columns" in renderSafe(Safe, { title: "t" }).props).toBe(false);
    expect(renderSafe(Safe, { columns: null }).props.columns).toBe(null);

    const cols = [{ field: "a" }];
    expect(renderSafe(Safe, { columns: cols }).props.columns).toBe(cols);

    const dropped = renderSafe(Safe, { columns: "garbage" });
    expect("columns" in dropped.props).toBe(false);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("derives it automatically")
    );
  });

  it("forwards refs, tolerates missing props, and sets displayName", () => {
    const Safe = withSafeArrayProps(Probe, "Probe", ["items"]);
    const ref = { current: null };
    expect(Safe.displayName).toBe("SafeProbe");
    expect(renderSafe(Safe, { items: [] }, ref).ref).toBe(ref);
    expect(renderSafe(Safe, undefined).props.items).toEqual([]);
  });
});

describe("catalogs", () => {
  it("ships the full native icon whitelist and non-shadowing aliases", () => {
    expect(NATIVE_ICON_NAMES.size).toBe(190);
    expect(NATIVE_ICON_NAMES.has("xCircle")).toBe(true);
    expect(NATIVE_ICON_NAMES.has("not-an-icon")).toBe(false);
    for (const [alias, target] of Object.entries(ICON_NAME_ALIASES)) {
      expect(NATIVE_ICON_NAMES.has(target), `${alias} → ${target}`).toBe(true);
      expect(NATIVE_ICON_NAMES.has(alias), `alias ${alias} shadows a real name`).toBe(false);
    }
  });

  it("ships valid empty-state, illustration, and trend catalogs & aliases", () => {
    expect(EMPTY_STATE_IMAGES.has("components")).toBe(true);
    for (const [alias, target] of Object.entries(EMPTY_STATE_IMAGE_ALIASES)) {
      expect(EMPTY_STATE_IMAGES.has(target), `${alias} → ${target}`).toBe(true);
      expect(EMPTY_STATE_IMAGES.has(alias), `alias ${alias} shadows a real name`).toBe(false);
    }

    expect(ILLUSTRATION_NAMES.size).toBe(39);
    expect(ILLUSTRATION_NAMES.has("emptyStateCharts")).toBe(true);
    expect(ILLUSTRATION_NAMES.has("components")).toBe(false);
    for (const [alias, target] of Object.entries(ILLUSTRATION_NAME_ALIASES)) {
      expect(ILLUSTRATION_NAMES.has(target), `${alias} → ${target}`).toBe(true);
      expect(ILLUSTRATION_NAMES.has(alias), `alias ${alias} shadows a real name`).toBe(false);
    }

    expect([...TREND_DIRECTIONS].sort()).toEqual(["decrease", "increase"]);
    for (const [alias, target] of Object.entries(TREND_DIRECTION_ALIASES)) {
      expect(TREND_DIRECTIONS.has(target), `${alias} → ${target}`).toBe(true);
      expect(TREND_DIRECTIONS.has(alias), `alias ${alias} shadows a real value`).toBe(false);
    }
  });

  it("lists required array props and keeps derive props disjoint", () => {
    expect(Object.keys(SAFE_ARRAY_PROPS).length).toBe(12);
    for (const [name, props] of Object.entries(SAFE_ARRAY_PROPS)) {
      expect(Array.isArray(props), name).toBe(true);
      expect(props.length, name).toBeGreaterThan(0);
    }
    expect(SAFE_ARRAY_PROPS.StepIndicator).toEqual(["stepNames"]);
    expect(SAFE_DERIVE_PROPS).toEqual({
      CrmDataTable: ["columns"],
      CrmAssociationsDataTable: ["columns"],
      CrmKanban: ["stages"],
    });
    for (const [name, props] of Object.entries(SAFE_DERIVE_PROPS)) {
      for (const p of props) {
        expect((SAFE_ARRAY_PROPS[name] ?? []).includes(p), `${name}.${p}`).toBe(false);
      }
    }
  });
});

describe("SafeScoreCircle", () => {
  it("passes valid numeric and string CRM scores through silently", () => {
    const numEl = SafeScoreCircle({ score: 84 });
    expect(numEl.type).toBe(ScoreCircle);
    expect(numEl.props.score).toBe(84);

    const strEl = SafeScoreCircle({ score: " 92.6 " });
    expect(strEl.props.score).toBe(93);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("falls back silently for null, undefined, and empty string", () => {
    expect(SafeScoreCircle({ score: null }).props.score).toBe(0);
    expect(SafeScoreCircle({ score: undefined, fallback: 50 }).props.score).toBe(50);
    expect(SafeScoreCircle({ score: "", fallback: 150 }).props.score).toBe(100);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("clamps out-of-range values and warns once", () => {
    expect(SafeScoreCircle({ score: 140 }).props.score).toBe(100);
    expect(SafeScoreCircle({ score: -12 }).props.score).toBe(0);
    SafeScoreCircle({ score: 140 });
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it("warns once and falls back for non-numeric values", () => {
    expect(SafeScoreCircle({ score: "N/A", fallback: 25 }).props.score).toBe(25);
    expect(SafeScoreCircle({ score: NaN }).props.score).toBe(0);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });
});
