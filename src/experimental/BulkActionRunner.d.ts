import type { ReactElement, ReactNode } from "react";
import type { DataTableColumn } from "../datatable/index";
import type { FormBuilderField } from "../form/index";

// ---------------------------------------------------------------------------
// BulkActionRunner (experimental) — guided workflow for `crm-bulk-action`
// panels and modals (`crm.bulkActions`).
// ---------------------------------------------------------------------------

export type BulkRecordId = string | number;
export type BulkResultStatus = "succeeded" | "failed" | "skipped";

export interface BulkRecordLabel {
  singular: string;
  plural: string;
}

/** One record's outcome. */
export interface BulkResult {
  id: BulkRecordId;
  status: BulkResultStatus;
  /** Error or skip reason ("" when succeeded). */
  message: string;
}

export interface BulkSummary {
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  skipped: number;
}

/**
 * A per-record outcome a runner may return: nothing / `true` (succeeded),
 * `false` (skipped), a status string, or `{ status?, message?, error? }`
 * (an `error` without a status means failed).
 */
export type BulkOutcome =
  | void
  | undefined
  | null
  | boolean
  | BulkResultStatus
  | { status?: BulkResultStatus; message?: string; error?: unknown };

/** Minimal AbortSignal shape (a real AbortSignal when the host provides one). */
export interface BulkAbortSignal {
  readonly aborted: boolean;
}

export interface BulkRunContext<Config = Record<string, unknown>, Row = Record<string, unknown>> {
  config: Config;
  objectTypeId: string | null;
  /** Look up a preview record passed through `records`. */
  getRecord: (id: BulkRecordId) => Row | undefined;
  /** Aborted when the user presses Stop or the runner unmounts. */
  signal: BulkAbortSignal;
}

export interface BulkConfigContext<Config = Record<string, unknown>, Row = Record<string, unknown>> {
  config: Config;
  /** Shallow-merge a patch, or replace via an updater. */
  setConfig: (patch: Partial<Config> | ((prev: Config) => Config)) => void;
  ids: BulkRecordId[];
  getRecord: (id: BulkRecordId) => Row | undefined;
  objectTypeId: string | null;
}

/** The subset of the extension context BulkActionRunner reads. */
export interface BulkActionContextLike {
  location?: string;
  crm?: {
    objectTypeId?: string;
    objectIds?: BulkRecordId[];
    selection?: { method?: "BY_IDS" | "BY_QUERY"; total?: number };
  };
}

export interface BulkActionRunnerLabels {
  stepReview?: string;
  stepConfigure?: string;
  stepRun?: string;
  selected?: string;
  willProcess?: string;
  preview?: string;
  truncatedTitle?: (max: number) => string;
  truncatedMessage?: (selected: number, max: number, label: BulkRecordLabel) => string;
  emptyTitle?: string;
  emptyMessage?: string;
  next?: string;
  back?: string;
  cancel?: string;
  run?: (count: number, label: BulkRecordLabel) => string;
  running?: (processed: number, total: number) => string;
  runningTitle?: string;
  liveCounts?: (summary: BulkSummary) => string;
  stop?: string;
  stopping?: string;
  /** Message recorded on records skipped by Stop / continueOnError=false. */
  stoppedMessage?: string;
  succeeded?: string;
  failed?: string;
  skipped?: string;
  doneSuccessTitle?: (summary: BulkSummary, label: BulkRecordLabel) => string;
  donePartialTitle?: (summary: BulkSummary, label: BulkRecordLabel) => string;
  doneFailedTitle?: string;
  doneSkippedTitle?: (summary: BulkSummary, label: BulkRecordLabel) => string;
  donePartialMessage?: string;
  outcomes?: string;
  recordColumn?: string;
  statusColumn?: string;
  detailsColumn?: string;
  allOutcomes?: string;
  retryFailed?: (count: number) => string;
  done?: string;
  configErrorTitle?: string;
}

interface BulkActionRunnerBaseProps<Config, Row> {
  /**
   * The extension context from `hubspot.extend(({ context }) => …)`. The
   * selection is read from `context.crm.objectIds` (never from
   * `context.location`, which the bulk-action host misreports).
   */
  context?: BulkActionContextLike;
  /** Extension actions; `addAlert` is used for a completion toast. */
  actions?: { addAlert?: (alert: { type: string; message: string }) => void };
  /** Explicit ids — overrides the context selection. */
  objectIds?: BulkRecordId[];
  /** Explicit object type id — overrides `context.crm.objectTypeId`. */
  objectTypeId?: string;
  /** Record naming. Defaults from the object type (contacts, companies, deals, tickets, …). */
  recordLabel?: BulkRecordLabel;
  /** Process at most this many records; a warning explains the truncation. Default 100. */
  maxRecords?: number;

  title?: ReactNode;
  description?: ReactNode;
  /** Show the compact StepIndicator. Default true. */
  showSteps?: boolean;

  /** Hydrated records for the preview / outcome tables (matched by `rowIdField`). */
  records?: Row[];
  /** Default `"id"`. */
  rowIdField?: string;
  /** Preview DataTable columns. Default: a single "Record" column. */
  previewColumns?: DataTableColumn<Row>[];
  /** Default 5. */
  previewPageSize?: number;
  previewLoading?: boolean;
  previewError?: string | boolean;
  /** Default true. */
  showPreview?: boolean;
  /** Human label for a record in tables. Default: name / title / firstname+lastname / email / `#id`. */
  getRecordLabel?: (id: BulkRecordId, record: Row | undefined) => string;

  /** Custom configuration step. */
  renderConfig?: (ctx: BulkConfigContext<Config, Row>) => ReactNode;
  /** Declarative configuration step rendered with FormBuilder (validated before running). */
  fields?: FormBuilderField[];
  defaultConfig?: Partial<Config>;
  /** Return an error string to block the run. */
  validateConfig?: (config: Config) => true | string | null | undefined;
  /** Confirmation shown on the configure step (string → warning Alert). */
  confirmMessage?: ReactNode | ((count: number, label: BulkRecordLabel) => ReactNode);

  /** Default 1. Workers processing batches / items in parallel. */
  concurrency?: number;
  /** Keep going after a failure. Default true; `false` skips the rest after the first failure. */
  continueOnError?: boolean;
  /** Call `actions.addAlert` when the run finishes. Default true. */
  notifyOnComplete?: boolean;

  onStart?: (info: { ids: BulkRecordId[]; config: Config; retry: boolean }) => void;
  onComplete?: (summary: BulkSummary, results: BulkResult[]) => void;
  /** Renders Cancel / Done buttons (e.g. `actions.closeOverlay`). */
  onClose?: () => void;
  labels?: BulkActionRunnerLabels;
}

export interface BulkActionRunnerBatchProps<Config, Row> extends BulkActionRunnerBaseProps<Config, Row> {
  /**
   * Process one batch of ids. Return nothing (all succeeded) or per-record
   * results `{ id, status?, message?, error? }`; a throw fails the batch.
   */
  runBatch: (ids: BulkRecordId[], ctx: BulkRunContext<Config, Row> & { batchIndex: number }) => unknown;
  /** Ids per runBatch call. Default 10. */
  batchSize?: number;
  runItem?: never;
}

export interface BulkActionRunnerItemProps<Config, Row> extends BulkActionRunnerBaseProps<Config, Row> {
  /** Process one record. Return a BulkOutcome (or a promise of one); a throw fails the record. */
  runItem: (id: BulkRecordId, ctx: BulkRunContext<Config, Row> & { index: number }) => BulkOutcome | Promise<BulkOutcome>;
  runBatch?: never;
  batchSize?: never;
}

export type BulkActionRunnerProps<
  Config = Record<string, unknown>,
  Row = Record<string, unknown>
> = BulkActionRunnerBatchProps<Config, Row> | BulkActionRunnerItemProps<Config, Row>;

export declare function BulkActionRunner<
  Config = Record<string, unknown>,
  Row = Record<string, unknown>
>(props: BulkActionRunnerProps<Config, Row>): ReactElement | null;

// ---------------------------------------------------------------------------
// Engine helpers
// ---------------------------------------------------------------------------

export declare const BULK_STATUS: Readonly<{ succeeded: "succeeded"; failed: "failed"; skipped: "skipped" }>;

export interface BulkSelection {
  /** True when ids came from `objectIds` or `context.crm.objectIds`. */
  isBulk: boolean;
  objectTypeId: string | null;
  /** De-duplicated ids in selection order. */
  ids: BulkRecordId[];
  /** max(ids.length, selection.total) — query selections can exceed the ids handed over. */
  selectedCount: number;
  method: "BY_IDS" | "BY_QUERY" | null;
}

export declare function resolveBulkSelection(options?: {
  context?: BulkActionContextLike;
  objectIds?: BulkRecordId[];
  objectTypeId?: string;
}): BulkSelection;
export declare function getObjectTypeLabel(objectTypeId: string | null | undefined, fallback?: BulkRecordLabel): BulkRecordLabel;
export declare function formatRecordCount(count: number, label: BulkRecordLabel): string;
export declare function chunkIds<T>(ids: T[], size: number): T[][];
export declare function normalizeOutcome(id: BulkRecordId, outcome: BulkOutcome): BulkResult;
export declare function normalizeBatchResult(ids: BulkRecordId[], result: unknown): BulkResult[];
export declare function summarizeResults(results: BulkResult[], total?: number): BulkSummary;
export declare function mergeResults(previous: BulkResult[], next: BulkResult[]): BulkResult[];
export declare function runBulkJob(options: {
  ids: BulkRecordId[];
  runBatch?: (ids: BulkRecordId[], ctx: Record<string, unknown> & { batchIndex: number; signal?: BulkAbortSignal }) => unknown;
  runItem?: (id: BulkRecordId, ctx: Record<string, unknown> & { index: number; signal?: BulkAbortSignal }) => unknown;
  batchSize?: number;
  concurrency?: number;
  continueOnError?: boolean;
  signal?: BulkAbortSignal;
  context?: Record<string, unknown>;
  onProgress?: (completed: BulkResult[]) => void;
  stoppedMessage?: string;
}): Promise<BulkResult[]>;
export declare function defaultBulkRecordLabel(id: BulkRecordId, record: unknown): string;
