// ═══════════════════════════════════════════════════════════════════════════
// pageNav — pure navigation helpers shared by MasterDetailPage and
// SettingsPage: section normalization (stable string ids, nested groups),
// lookup, first-selectable resolution, and record-list filtering. Kept free
// of React so the rules are unit-testable without rendering.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Normalize a `sections` prop: drop nullish entries, guarantee string ids
 * (falls back to `section-<path>`), and normalize nested `children` groups.
 */
export const normalizeSections = (sections, prefix = "section") => {
  if (!Array.isArray(sections)) return [];
  return sections
    .filter((section) => section != null && typeof section === "object")
    .map((section, index) => {
      const id = section.id != null ? String(section.id) : `${prefix}-${index}`;
      const children = normalizeSections(section.children, id);
      return { ...section, id, children };
    });
};

/** Depth-first list of every section, groups included. */
export const flattenSections = (sections) => {
  const out = [];
  const walk = (list) => {
    list.forEach((section) => {
      out.push(section);
      if (section.children && section.children.length) walk(section.children);
    });
  };
  walk(Array.isArray(sections) ? sections : []);
  return out;
};

/** A section is selectable when it isn't disabled and isn't a pure group. */
export const isSelectableSection = (section) =>
  !!section && !section.disabled && !(section.children && section.children.length > 0);

/** Find a section by id anywhere in the tree. */
export const findSection = (sections, id) => {
  if (id == null) return null;
  const key = String(id);
  return flattenSections(sections).find((section) => section.id === key) || null;
};

/** First selectable (leaf, enabled) section id, or null. */
export const firstSelectableSectionId = (sections) => {
  const section = flattenSections(sections).find(isSelectableSection);
  return section ? section.id : null;
};

/**
 * Resolve which section is active: a valid controlled/uncontrolled id wins,
 * otherwise the first selectable section.
 */
export const resolveActiveSectionId = (sections, id) => {
  const match = findSection(sections, id);
  if (match && isSelectableSection(match)) return match.id;
  return firstSelectableSectionId(sections);
};

/** True when any section navigates by app-page route (`to`). */
export const usesRouteNavigation = (sections) =>
  flattenSections(sections).some((section) => typeof section.to === "string");

/** Stable id for a record in MasterDetailPage's `items` list. */
export const getItemId = (item, idField = "id") => {
  if (item == null) return null;
  const id = item[idField];
  return id != null ? String(id) : null;
};

/**
 * Default label for a record: `title` → `name` → `label` → the id.
 */
export const defaultItemTitle = (item, idField = "id") => {
  if (item == null) return "";
  for (const key of ["title", "name", "label"]) {
    const value = item[key];
    if (typeof value === "string" && value.length > 0) return value;
    if (typeof value === "number") return String(value);
  }
  return getItemId(item, idField) || "";
};

/**
 * Case-insensitive substring filter over each item's resolved title.
 * An empty / whitespace term returns the input list unchanged.
 */
export const filterItemsByTitle = (items, term, getTitle) => {
  const list = Array.isArray(items) ? items : [];
  const needle = String(term ?? "").trim().toLowerCase();
  if (!needle) return list;
  return list.filter((item) => String(getTitle(item) ?? "").toLowerCase().includes(needle));
};
