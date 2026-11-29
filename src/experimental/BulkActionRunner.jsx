// ═══════════════════════════════════════════════════════════════════════════
// BulkActionRunner (experimental) — a guided workflow for `crm-bulk-action`
// panels and modals (the `crm.bulkActions` extension point):
//
//   Review    — selection summary (Statistics) with a truncation warning
//               above `maxRecords`, plus a preview DataTable.
//   Configure — optional: `renderConfig(ctx)` or declarative FormBuilder
//               `fields`, with an optional confirmation message.
//   Run       — batched execution (`runBatch` or `runItem`, bounded
//               `concurrency`) with a live ProgressBar and Stop.
//   Results   — succeeded / failed / skipped Statistics, a filterable
//               outcome table, and "Retry failed".
//
// HOST QUIRK: the bulk-action host has been observed reporting
// `context.location === "crm.record.tab"`. Selection is detected from
// `context.crm.objectIds`, never from `context.location`.
// ═══════════════════════════════════════════════════════════════════════════

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Divider,
  EmptyState,
  Flex,
  ProgressBar,
  Statistics,
  StatisticsItem,
  StatusTag,
  StepIndicator,
  Text,
} from "@hubspot/ui-extensions";
import { DataTable } from "../datatable/DataTable.jsx";
import { FormBuilder } from "../form/FormBuilder.jsx";
import { SectionHeader } from "../common-components/SectionHeader.js";
import {
  BULK_STATUS,
  formatRecordCount,
  getObjectTypeLabel,
  mergeResults,
  resolveBulkSelection,
  runBulkJob,
  summarizeResults,
} from "./bulkRunner.js";

export {
  BULK_STATUS,
  chunkIds,
  formatRecordCount,
  getObjectTypeLabel,
  mergeResults,
  normalizeBatchResult,
  normalizeOutcome,
  resolveBulkSelection,
  runBulkJob,
  summarizeResults,
} from "./bulkRunner.js";

const DEFAULT_LABELS = {
  stepReview: "Review",
  stepConfigure: "Configure",
  stepRun: "Run",
  selected: "Selected",
  willProcess: "Will process",
  preview: "Preview",
  truncatedTitle: (max) => `Only the first ${max} will be processed`,
  truncatedMessage: (selected, max, label) =>
    `${formatRecordCount(selected, label)} are selected. This action runs on the first ${max} — narrow the selection to include the rest.`,
  emptyTitle: "No records selected",
  emptyMessage: "Select records in the CRM index, then run this action again.",
  next: "Continue",
  back: "Back",
  cancel: "Cancel",
  run: (count, label) => `Run on ${formatRecordCount(count, label)}`,
  running: (processed, total) => `${processed} of ${total} processed`,
  runningTitle: "Working on your records",
  liveCounts: (s) => `${s.succeeded} succeeded · ${s.failed} failed${s.skipped ? ` · ${s.skipped} skipped` : ""}`,
  stop: "Stop",
  stopping: "Stopping…",
  stoppedMessage: "Stopped before processing",
  succeeded: "Succeeded",
  failed: "Failed",
  skipped: "Skipped",
  doneSuccessTitle: (s, label) => `${formatRecordCount(s.succeeded, label)} updated`,
  donePartialTitle: (s) => `${s.failed} of ${s.total} failed`,
  doneFailedTitle: "Nothing was updated",
  doneSkippedTitle: (s) => `${s.skipped} not processed`,
  donePartialMessage: "Review the failures below, then retry them.",
  outcomes: "Outcomes",
  recordColumn: "Record",
  statusColumn: "Status",
  detailsColumn: "Details",
  allOutcomes: "All outcomes",
  retryFailed: (count) => `Retry ${count} failed`,
  done: "Done",
  configErrorTitle: "Check your settings",
};

const STATUS_TAG_VARIANT = {
  [BULK_STATUS.failed]: "danger",
  [BULK_STATUS.skipped]: "warning",
  [BULK_STATUS.succeeded]: "success",
};

const PROPERTY_NAME_KEYS = ["name", "dealname", "subject", "hs_name", "email", "domain"];

/** Best-effort human label for a record (falls back to `#id`). */
export const defaultBulkRecordLabel = (id, record) => {
  if (record && typeof record === "object") {
    for (const key of ["name", "title", "label"]) {
      if (typeof record[key] === "string" && record[key]) return record[key];
    }
    const props = record.properties && typeof record.properties === "object" ? record.properties : record;
    const person = [props.firstname, props.lastname].filter(Boolean).join(" ").trim();
    if (person) return person;
    for (const key of PROPERTY_NAME_KEYS) {
      if (typeof props[key] === "string" && props[key]) return props[key];
    }
  }
  return `#${id}`;
};

const createAbortController = () => {
  if (typeof AbortController !== "undefined") return new AbortController();
  const signal = { aborted: false };
  return { signal, abort: () => { signal.aborted = true; } };
};

/**
 * BulkActionRunner — guided, batched workflow for CRM bulk actions.
 * See BulkActionRunner.d.ts for the full prop contract.
 */
export const BulkActionRunner = ({
  // Selection
  context,
  actions,
  objectIds,
  objectTypeId,
  recordLabel,
  maxRecords = 100,
  // Header
  title,
  description,
  showSteps = true,
  // Preview
  records,
  rowIdField = "id",
  previewColumns,
  previewPageSize = 5,
  previewLoading = false,
  previewError,
  showPreview = true,
  getRecordLabel = defaultBulkRecordLabel,
  // Configure
  renderConfig,
  fields,
  defaultConfig,
  validateConfig,
  confirmMessage,
  // Execute
  runBatch,
  runItem,
  batchSize = 10,
  concurrency = 1,
  continueOnError = true,
  notifyOnComplete = true,
  // Lifecycle
  onStart,
  onComplete,
  onClose,
  labels: labelOverrides,
}) => {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const selection = resolveBulkSelection({ context, objectIds, objectTypeId });
  const label = recordLabel || getObjectTypeLabel(selection.objectTypeId);
  const limit = Math.max(1, Math.floor(Number(maxRecords)) || 1);
  const processIds = selection.ids.slice(0, limit);
  const truncated = selection.selectedCount > processIds.length;

  const recordById = useMemo(() => {
    const map = new Map();
    (Array.isArray(records) ? records : []).forEach((record) => {
      if (record && record[rowIdField] != null) map.set(String(record[rowIdField]), record);
    });
    return map;
  }, [records, rowIdField]);
  const getRecord = useCallback((id) => recordById.get(String(id)), [recordById]);

  const hasConfig = typeof renderConfig === "function" || (Array.isArray(fields) && fields.length > 0);
  const stepNames = hasConfig
    ? [labels.stepReview, labels.stepConfigure, labels.stepRun]
    : [labels.stepReview, labels.stepRun];

  const [phase, setPhase] = useState("review"); // review | configure | running | done
  const [config, setConfigState] = useState(() => ({ ...(defaultConfig || {}) }));
  const [configError, setConfigError] = useState(null);
  const [live, setLive] = useState([]);
  const [runTotal, setRunTotal] = useState(0);
  const [results, setResults] = useState([]);
  const [stopping, setStopping] = useState(false);
  const formRef = useRef(null);
  const abortRef = useRef(null);
  const mountedRef = useRef(true);
  useEffect(() => () => {
    mountedRef.current = false;
    if (abortRef.current) abortRef.current.abort();
  }, []);

  const setConfig = useCallback((patch) => {
    setConfigError(null);
    setConfigState((prev) => (typeof patch === "function" ? patch(prev) : { ...prev, ...(patch || {}) }));
  }, []);

  // ── Execution ────────────────────────────────────────────────────────────
  const execute = async (runIds, previous = []) => {
    const controller = createAbortController();
    abortRef.current = controller;
    setStopping(false);
    setLive([]);
    setRunTotal(runIds.length);
    setPhase("running");
    if (onStart) onStart({ ids: runIds, config, retry: previous.length > 0 });

    let out;
    try {
      out = await runBulkJob({
        ids: runIds,
        runBatch,
        runItem,
        batchSize,
        concurrency,
        continueOnError,
        signal: controller.signal,
        stoppedMessage: labels.stoppedMessage,
        context: { config, objectTypeId: selection.objectTypeId, getRecord },
        onProgress: (done) => {
          if (mountedRef.current) setLive(done);
        },
      });
    } catch (error) {
      // Misconfiguration (no runBatch / runItem): fail every record visibly.
      const message = error && error.message ? error.message : String(error);
      out = runIds.map((id) => ({ id, status: BULK_STATUS.failed, message }));
    }
    if (!mountedRef.current) return;
    const merged = mergeResults(previous, out);
    const summary = summarizeResults(merged);
    setResults(merged);
    setPhase("done");
    abortRef.current = null;
    if (notifyOnComplete && actions && typeof actions.addAlert === "function") {
      actions.addAlert({
        type: summary.failed === 0 ? "success" : summary.succeeded === 0 ? "danger" : "warning",
        message:
          summary.failed === 0
            ? labels.doneSuccessTitle(summary, label)
            : labels.donePartialTitle(summary, label),
      });
    }
    if (onComplete) onComplete(summary, merged);
  };

  const validateCurrentConfig = () => {
    if (formRef.current && typeof formRef.current.validate === "function") {
      const { valid } = formRef.current.validate();
      if (!valid) return false;
    }
    if (typeof validateConfig === "function") {
      const outcome = validateConfig(config);
      if (typeof outcome === "string" && outcome) {
        setConfigError(outcome);
        return false;
      }
    }
    return true;
  };

  const goFromReview = () => {
    if (hasConfig) setPhase("configure");
    else execute(processIds);
  };

  const runFromConfigure = () => {
    if (!validateCurrentConfig()) return;
    execute(processIds);
  };

  const stop = () => {
    setStopping(true);
    if (abortRef.current) abortRef.current.abort();
  };

  // ── Shared pieces ────────────────────────────────────────────────────────
  const currentStep =
    phase === "review" ? 0 : phase === "configure" ? 1 : stepNames.length - 1;
  const header =
    title != null || description != null ? <SectionHeader title={title} description={description} /> : null;
  const steps = showSteps ? (
    <StepIndicator stepNames={stepNames} currentStep={currentStep} variant="default" circleSize="sm" />
  ) : null;

  const footer = (primary, secondary) => (
    <Flex direction="column" gap="sm">
      <Divider />
      <Flex direction="row" gap="xs" align="center" wrap="wrap">
        {primary}
        {secondary}
      </Flex>
    </Flex>
  );
  const cancelButton = onClose ? (
    <Button variant="secondary" onClick={onClose}>
      {labels.cancel}
    </Button>
  ) : null;

  // ── Phases ───────────────────────────────────────────────────────────────
  const renderReview = () => {
    if (processIds.length === 0) {
      return (
        <EmptyState title={labels.emptyTitle} layout="vertical" imageWidth={140} flush>
          <Text>{labels.emptyMessage}</Text>
        </EmptyState>
      );
    }
    const previewRows = processIds.map((id) => getRecord(id) || { [rowIdField]: id });
    const columns =
      Array.isArray(previewColumns) && previewColumns.length > 0
        ? previewColumns
        : [
            {
              field: rowIdField,
              label: labels.recordColumn,
              renderCell: (value, row) => getRecordLabel(value, getRecord(value) || row),
            },
          ];
    return (
      <Flex direction="column" gap="sm">
        {truncated ? (
          <>
            <Statistics>
              <StatisticsItem label={labels.selected} number={String(selection.selectedCount)} />
              <StatisticsItem label={labels.willProcess} number={String(processIds.length)} />
            </Statistics>
            <Alert variant="warning" title={labels.truncatedTitle(processIds.length)}>
              {labels.truncatedMessage(selection.selectedCount, processIds.length, label)}
            </Alert>
          </>
        ) : null}
        {showPreview ? (
          <Flex direction="column" gap="xs">
            <Flex direction="row" justify="between" align="center" gap="sm" wrap="nowrap">
              <Box flex={1} alignSelf="center">
                <Text format={{ fontWeight: "demibold" }}>{labels.preview}</Text>
              </Box>
              {!truncated ? (
                <Box alignSelf="center">
                  <StatusTag variant="info">
                    {`${formatRecordCount(selection.selectedCount, label)} selected`}
                  </StatusTag>
                </Box>
              ) : null}
            </Flex>
            <DataTable
              data={previewRows}
              columns={columns}
              rowIdField={rowIdField}
              pageSize={previewPageSize}
              showSearch={false}
              showRowCount={false}
              density="compact"
              recordLabel={label}
              loading={previewLoading}
              error={previewError}
            />
          </Flex>
        ) : !truncated ? (
          <StatusTag variant="info">
            {`${formatRecordCount(selection.selectedCount, label)} selected`}
          </StatusTag>
        ) : null}
        {footer(
          <Button variant="primary" onClick={goFromReview} disabled={previewLoading}>
            {hasConfig ? labels.next : labels.run(processIds.length, label)}
          </Button>,
          cancelButton
        )}
      </Flex>
    );
  };

  const renderConfigure = () => {
    const ctx = { config, setConfig, ids: processIds, getRecord, objectTypeId: selection.objectTypeId };
    const message = typeof confirmMessage === "function" ? confirmMessage(processIds.length, label) : confirmMessage;
    return (
      <Flex direction="column" gap="md">
        {typeof renderConfig === "function" ? (
          renderConfig(ctx)
        ) : (
          <FormBuilder
            ref={formRef}
            fields={fields}
            values={config}
            onChange={(values) => setConfig(() => values)}
            submitPosition="none"
          />
        )}
        {configError ? (
          <Alert variant="error" title={labels.configErrorTitle}>
            {configError}
          </Alert>
        ) : null}
        {message ? (
          typeof message === "string" ? (
            <Alert variant="warning" title={labels.run(processIds.length, label)}>
              {message}
            </Alert>
          ) : (
            message
          )
        ) : null}
        {footer(
          <Button variant="primary" onClick={runFromConfigure}>
            {labels.run(processIds.length, label)}
          </Button>,
          <Button variant="secondary" onClick={() => setPhase("review")}>
            {labels.back}
          </Button>
        )}
      </Flex>
    );
  };

  const renderRunning = () => {
    const summary = summarizeResults(live, runTotal);
    return (
      <Flex direction="column" gap="md">
        <ProgressBar
          title={labels.runningTitle}
          value={summary.processed}
          maxValue={Math.max(1, runTotal)}
          valueDescription={labels.running(summary.processed, runTotal)}
          variant={summary.failed > 0 ? "warning" : undefined}
          showPercentage
        />
        <Text variant="microcopy">{labels.liveCounts(summary)}</Text>
        {footer(
          <Button variant="secondary" onClick={stop} disabled={stopping}>
            {stopping ? labels.stopping : labels.stop}
          </Button>
        )}
      </Flex>
    );
  };

  const renderDone = () => {
    const summary = summarizeResults(results);
    const failedIds = results.filter((r) => r.status === BULK_STATUS.failed).map((r) => r.id);
    const outcomeRows = results
      .filter((r) => r.status !== BULK_STATUS.succeeded)
      .map((r) => ({
        id: r.id,
        record: getRecordLabel(r.id, getRecord(r.id)),
        status: r.status,
        message: r.message,
      }));
    const alert =
      summary.failed === 0 && summary.skipped === 0 ? (
        <Alert variant="success" title={labels.doneSuccessTitle(summary, label)} />
      ) : summary.succeeded === 0 && summary.failed > 0 ? (
        <Alert variant="danger" title={labels.doneFailedTitle}>
          {labels.donePartialMessage}
        </Alert>
      ) : summary.failed > 0 ? (
        <Alert variant="warning" title={labels.donePartialTitle(summary, label)}>
          {labels.donePartialMessage}
        </Alert>
      ) : (
        <Alert variant="info" title={labels.doneSkippedTitle(summary, label)} />
      );
    const statusOptions = [BULK_STATUS.failed, BULK_STATUS.skipped]
      .filter((status) => outcomeRows.some((row) => row.status === status))
      .map((status) => ({ label: labels[status], value: status }));
    return (
      <Flex direction="column" gap="md">
        {alert}
        <Statistics>
          <StatisticsItem label={labels.succeeded} number={String(summary.succeeded)} />
          <StatisticsItem label={labels.failed} number={String(summary.failed)} />
          <StatisticsItem label={labels.skipped} number={String(summary.skipped)} />
        </Statistics>
        {outcomeRows.length > 0 ? (
          <Flex direction="column" gap="xs">
            <Text format={{ fontWeight: "demibold" }}>{labels.outcomes}</Text>
            <DataTable
              data={outcomeRows}
              rowIdField="id"
              pageSize={5}
              density="condensed"
              searchFields={["record", "message"]}
              showSearch={outcomeRows.length > 5}
              filters={
                statusOptions.length > 1
                  ? [{ name: "status", type: "select", placeholder: labels.allOutcomes, options: statusOptions }]
                  : undefined
              }
              recordLabel={label}
              columns={[
                { field: "record", label: labels.recordColumn },
                {
                  field: "status",
                  label: labels.statusColumn,
                  renderCell: (value) => (
                    <StatusTag variant={STATUS_TAG_VARIANT[value] || "default"}>{labels[value] || value}</StatusTag>
                  ),
                },
                { field: "message", label: labels.detailsColumn, truncate: true },
              ]}
            />
          </Flex>
        ) : null}
        {footer(
          failedIds.length > 0 ? (
            <Button variant="primary" onClick={() => execute(failedIds, results)}>
              {labels.retryFailed(failedIds.length)}
            </Button>
          ) : null,
          onClose ? (
            <Button variant={failedIds.length > 0 ? "secondary" : "primary"} onClick={onClose}>
              {labels.done}
            </Button>
          ) : null
        )}
      </Flex>
    );
  };

  const body =
    phase === "review"
      ? renderReview()
      : phase === "configure"
        ? renderConfigure()
        : phase === "running"
          ? renderRunning()
          : renderDone();

  return (
    <Flex direction="column" gap="md">
      {header}
      {steps}
      {body}
    </Flex>
  );
};

BulkActionRunner.displayName = "BulkActionRunner";
