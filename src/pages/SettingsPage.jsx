// ═══════════════════════════════════════════════════════════════════════════
// SettingsPage — HubSpot-native settings workspace: header, optional left
// SideNav sections, a content area, and a dirty-change save bar.
//
// The default save bar is built from stable primitives (Divider / Tile /
// Text / Button / LoadingButton / Alert), so it works in every host. Opt in
// to HubSpot's experimental SettingsView save bar with
// `useNativeSettingsView` — the shell then delegates the bar (count, Save,
// Cancel) to the host and keeps its in-flow error / success Alerts.
//
// Pairs with FormBuilder through useSettingsForm(): the hook tracks the
// dirty baseline itself (FormBuilder's own baseline only moves on remount),
// so after a successful save the bar clears and Cancel restores the last
// SAVED values rather than the original initialValues.
// ═══════════════════════════════════════════════════════════════════════════

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Divider,
  Flex,
  Icon,
  LoadingButton,
  Select,
  SideNav,
  SideNavItem,
  Text,
  Tile,
} from "@hubspot/ui-extensions";
import { SettingsView } from "@hubspot/ui-extensions/experimental";
import { SectionHeader } from "../common-components/SectionHeader.js";
import { nodeTextOr } from "../common-components/nodeText.js";
import { getDirtyFields } from "../form/formDirty.js";
import {
  InlineHeader,
  PageError,
  PageLoading,
  useControllableState,
} from "./pageChrome.jsx";
import {
  findSection,
  flattenSections,
  isSelectableSection,
  normalizeSections,
  resolveActiveSectionId,
} from "./pageNav.js";

const DEFAULT_LABELS = {
  save: "Save",
  cancel: "Cancel",
  unsavedChanges: (count) =>
    count > 0 ? `${count} unsaved ${count === 1 ? "change" : "changes"}` : "You have unsaved changes",
  saveErrorTitle: "Couldn't save your changes",
  saveErrorMessage: "Something went wrong. Try saving again.",
  saveSuccessTitle: "Changes saved",
  loading: "Loading settings",
  errorTitle: "Couldn't load settings",
  errorMessage: "Try again in a moment.",
  retry: "Try again",
  navigation: "Settings",
  selectLabel: "Section",
};

const errorMessageOf = (error, fallback) => {
  if (typeof error === "string") return error;
  if (error && typeof error.message === "string" && error.message) return error.message;
  return fallback;
};

const iconNode = (icon) => (typeof icon === "string" ? <Icon name={icon} /> : icon ?? undefined);

/**
 * SettingsPage — settings workspace shell with a dirty-change save bar.
 *
 * See src/pages/README.md and src/pages/index.d.ts for the full prop table.
 */
export const SettingsPage = ({
  title,
  description,
  actions,
  sections: rawSections,
  activeSection,
  defaultSection,
  onSectionChange,
  renderSection,
  navTitle,
  sideNavProps,
  layout = "split",
  navFlex = 1,
  contentFlex = 3,
  children,
  // Save bar
  isDirty,
  dirtyCount,
  saving,
  saveError,
  saveSuccess,
  onSave,
  onCancel,
  showSaveBar = "auto",
  saveBarPosition = "bottom",
  useNativeSettingsView = false,
  // States
  loading = false,
  error,
  onRetry,
  labels: labelOverrides,
}) => {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const sections = useMemo(() => normalizeSections(rawSections), [rawSections]);
  const [sectionValue, setSectionValue] = useControllableState(activeSection, defaultSection, onSectionChange);
  const activeSectionId = resolveActiveSectionId(sections, sectionValue);
  const currentSection = activeSectionId ? findSection(sections, activeSectionId) : null;

  // ── Save lifecycle (internal unless controlled) ──────────────────────────
  const [pending, setPending] = useState(false);
  const [internalError, setInternalError] = useState(null);
  const [internalSuccess, setInternalSuccess] = useState(false);
  const mountedRef = useRef(true);
  useEffect(() => () => {
    mountedRef.current = false;
  }, []);

  const count = typeof dirtyCount === "number" && dirtyCount > 0 ? dirtyCount : 0;
  const dirty = isDirty != null ? !!isDirty : count > 0;
  const isSaving = saving != null ? !!saving : pending;
  const activeError = saveError !== undefined ? saveError : internalError;
  const activeSuccess = saveSuccess !== undefined ? saveSuccess : internalSuccess;

  // New edits dismiss the previous save outcome.
  useEffect(() => {
    if (dirty) setInternalSuccess(false);
  }, [dirty]);

  const handleSave = useCallback(async () => {
    if (!onSave || isSaving) return;
    setInternalError(null);
    setInternalSuccess(false);
    let result;
    try {
      const maybe = onSave();
      if (maybe && typeof maybe.then === "function") {
        setPending(true);
        result = await maybe;
      } else {
        result = maybe;
      }
      // Returning `false` means "nothing was saved" (e.g. validation failed).
      if (mountedRef.current && result !== false) setInternalSuccess(true);
    } catch (err) {
      if (mountedRef.current) setInternalError(err || true);
    } finally {
      if (mountedRef.current) setPending(false);
    }
  }, [onSave, isSaving]);

  const handleCancel = useCallback(() => {
    setInternalError(null);
    setInternalSuccess(false);
    if (onCancel) onCancel();
  }, [onCancel]);

  const barVisible =
    showSaveBar === true || (showSaveBar === "auto" && (dirty || isSaving || !!activeError));

  // ── Save bar & outcome alerts ────────────────────────────────────────────
  const errorAlert = activeError ? (
    <Alert variant="danger" title={labels.saveErrorTitle}>
      {errorMessageOf(activeError, labels.saveErrorMessage)}
    </Alert>
  ) : null;
  const successAlert =
    !activeError && !dirty && activeSuccess ? (
      <Alert variant="success" title={labels.saveSuccessTitle}>
        {typeof activeSuccess === "string" ? activeSuccess : null}
      </Alert>
    ) : null;

  const saveBar =
    barVisible && !useNativeSettingsView ? (
      <Tile compact>
        <Flex direction="row" justify="between" align="center" gap="sm" wrap="nowrap">
          <Box flex={1}>
            <Text format={{ fontWeight: "demibold" }}>{labels.unsavedChanges(count)}</Text>
          </Box>
          <Box>
            <Flex direction="row" gap="xs" align="center" justify="end" wrap="nowrap">
              <Button variant="secondary" size="sm" onClick={handleCancel} disabled={isSaving}>
                {labels.cancel}
              </Button>
              <LoadingButton
                variant="primary"
                size="sm"
                loading={isSaving}
                disabled={!onSave || (!dirty && !activeError)}
                onClick={handleSave}
              >
                {labels.save}
              </LoadingButton>
            </Flex>
          </Box>
        </Flex>
      </Tile>
    ) : null;

  // ── Navigation ───────────────────────────────────────────────────────────
  const navHeading = navTitle != null ? nodeTextOr(navTitle, labels.navigation) : undefined;
  const renderNavItem = (section) => {
    const nested =
      section.children && section.children.length > 0 ? section.children.map(renderNavItem) : undefined;
    const selectable = isSelectableSection(section);
    return (
      <SideNavItem
        key={section.id}
        value={section.id}
        title={nodeTextOr(section.title, section.id)}
        count={section.count}
        statusDot={section.statusDot}
        disabled={section.disabled}
        iconLeft={iconNode(section.icon)}
        defaultOpen={nested ? true : undefined}
        onClick={
          selectable
            ? () => {
                if (section.id !== activeSectionId) setSectionValue(section.id, section);
              }
            : undefined
        }
      >
        {nested}
      </SideNavItem>
    );
  };

  const hasSections = sections.length > 0;
  const nav = hasSections ? (
    layout === "stacked" ? (
      <Select
        name="settings-section"
        label={navHeading || labels.selectLabel}
        value={activeSectionId ?? undefined}
        options={flattenSections(sections)
          .filter(isSelectableSection)
          .map((section) => ({ label: nodeTextOr(section.title, section.id), value: section.id }))}
        onChange={(value) => {
          const section = findSection(sections, value);
          if (section) setSectionValue(section.id, section);
        }}
      />
    ) : (
      <Flex direction="row" gap="md" wrap="nowrap">
        <Box />
        <Box flex={1}>
          <SideNav
            value={activeSectionId ?? undefined}
            headingText={navHeading}
            aria-label={navHeading || labels.navigation}
            {...(sideNavProps || {})}
          >
            {sections.map(renderNavItem)}
          </SideNav>
        </Box>
      </Flex>
    )
  ) : null;

  // ── Content ──────────────────────────────────────────────────────────────
  const sectionContent = (() => {
    if (loading) return <PageLoading label={labels.loading} />;
    if (error) {
      return (
        <PageError
          title={typeof error === "string" ? error : labels.errorTitle}
          message={labels.errorMessage}
          retryLabel={labels.retry}
          onRetry={onRetry}
        />
      );
    }
    if (!currentSection) return children ?? null;
    const content =
      typeof currentSection.render === "function"
        ? currentSection.render(currentSection)
        : typeof renderSection === "function"
          ? renderSection(currentSection)
          : children;
    if (currentSection.showHeader === false || currentSection.title == null) return content;
    return (
      <Flex direction="column" gap="md">
        <SectionHeader title={currentSection.title} description={currentSection.description} />
        {content}
      </Flex>
    );
  })();

  const barBlock = saveBar ? (
    saveBarPosition === "top" ? (
      saveBar
    ) : (
      <Flex direction="column" gap="sm">
        <Divider size="sm" />
        {saveBar}
      </Flex>
    )
  ) : null;

  const contentColumn = (
    <Flex direction="column" gap="md">
      {saveBarPosition === "top" ? barBlock : null}
      {errorAlert}
      {successAlert}
      {sectionContent}
      {saveBarPosition === "top" ? null : barBlock}
    </Flex>
  );

  const body = !hasSections ? (
    contentColumn
  ) : layout === "stacked" ? (
    <Flex direction="column" gap="md">
      {nav}
      {contentColumn}
    </Flex>
  ) : (
    <Flex direction="row" gap="lg" align="start" wrap="nowrap">
      <Box flex={navFlex}>{nav}</Box>
      <Box flex={contentFlex}>{contentColumn}</Box>
    </Flex>
  );

  const page = (
    <Flex direction="column" gap="md">
      <InlineHeader title={title} description={description} actions={actions} />
      {body}
    </Flex>
  );

  if (!useNativeSettingsView) return page;

  return (
    <SettingsView
      saveBarVisible={barVisible}
      numberOfSettingsChanged={count}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      {page}
    </SettingsView>
  );
};

SettingsPage.displayName = "SettingsPage";

/**
 * useSettingsForm — wire a FormBuilder into SettingsPage's save bar.
 *
 *   const settings = useSettingsForm({ onSave: (values, dirtyFields) => api.save(values) });
 *   <SettingsPage {...settings.settingsProps}>
 *     <FormBuilder fields={FIELDS} initialValues={saved} {...settings.formProps} />
 *   </SettingsPage>
 *
 * The hook owns the dirty baseline: it starts from the form's first values,
 * moves to the saved values after `onSave` resolves, and Cancel restores the
 * baseline field-by-field through the FormBuilder ref. `onSave` should throw
 * (or reject) to report a failure; the save bar shows the error message.
 *
 * Options:
 *   onSave(values, dirtyFields) — persistence; may be async.
 *   validate — run FormBuilder validation before saving (default true).
 *   onFieldChange(name, value, values) — chained after the hook's tracking.
 */
export const useSettingsForm = ({ onSave, validate = true, onFieldChange } = {}) => {
  const formRef = useRef(null);
  const baselineRef = useRef(null);
  const latestRef = useRef(null);
  const [dirtyFields, setDirtyFields] = useState([]);

  // The baseline is the form's values before the first edit. getValues()
  // still returns the last rendered (pre-change) values inside a change
  // callback, so it is a safe lazy source even before mount effects flush.
  const ensureBaseline = useCallback((fallback) => {
    if (baselineRef.current != null) return;
    const form = formRef.current;
    baselineRef.current = form ? form.getValues() : fallback;
  }, []);

  const recompute = useCallback((values) => {
    latestRef.current = values;
    if (baselineRef.current == null) baselineRef.current = values;
    const next = getDirtyFields(values, baselineRef.current);
    setDirtyFields((prev) =>
      prev.length === next.length && prev.every((name, i) => name === next[i]) ? prev : next
    );
  }, []);

  // Capture the starting values once FormBuilder has mounted.
  useEffect(() => {
    const form = formRef.current;
    if (form && baselineRef.current == null) {
      const values = form.getValues();
      baselineRef.current = values;
      latestRef.current = values;
    }
  }, []);

  const handleFieldChange = useCallback(
    (name, value, values) => {
      ensureBaseline(values);
      recompute(values);
      if (onFieldChange) onFieldChange(name, value, values);
    },
    [ensureBaseline, recompute, onFieldChange]
  );

  const save = useCallback(async () => {
    const form = formRef.current;
    if (!form) return false;
    if (validate) {
      const { valid } = form.validate();
      if (!valid) return false;
    }
    const values = latestRef.current ?? form.getValues();
    const changed = getDirtyFields(values, baselineRef.current);
    if (onSave) await onSave(values, changed);
    baselineRef.current = values;
    recompute(values);
    return true;
  }, [onSave, validate, recompute]);

  const cancel = useCallback(() => {
    const form = formRef.current;
    const baseline = baselineRef.current;
    if (!form || !baseline) return;
    const current = latestRef.current ?? form.getValues();
    getDirtyFields(current, baseline).forEach((name) => form.setFieldValue(name, baseline[name]));
    form.setErrors({});
    recompute(baseline);
  }, [recompute]);

  const isDirty = dirtyFields.length > 0;

  return {
    formRef,
    isDirty,
    dirtyFields,
    dirtyCount: dirtyFields.length,
    save,
    cancel,
    /** Spread onto <FormBuilder>: ref + change tracking, built-in submit row hidden. */
    formProps: { ref: formRef, onFieldChange: handleFieldChange, submitPosition: "none" },
    /** Spread onto <SettingsPage>. */
    settingsProps: { isDirty, dirtyCount: dirtyFields.length, onSave: save, onCancel: cancel },
  };
};
