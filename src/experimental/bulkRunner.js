// ═══════════════════════════════════════════════════════════════════════════
// bulkRunner — pure execution engine and selection helpers for
// <BulkActionRunner>. No React: batching, bounded concurrency, per-record
// result normalization, stop/abort, and summaries are unit-testable here.
// ═══════════════════════════════════════════════════════════════════════════

/** Result statuses a bulk job can record per record. */
export const BULK_STATUS = Object.freeze({
  succeeded: "succeeded",
  failed: "failed",
  skipped: "skipped",
});

const STATUS_VALUES = new Set(Object.values(BULK_STATUS));

// Friendly labels for the standard CRM object type ids.
const OBJECT_TYPE_LABELS = {
  "0-1": { singular: "contact", plural: "contacts" },
  "0-2": { singular: "company", plural: "companies" },
  "0-3": { singular: "deal", plural: "deals" },
  "0-5": { singular: "ticket", plural: "tickets" },
  "0-7": { singular: "product", plural: "products" },
  "0-8": { singular: "line item", plural: "line items" },
  "0-14": { singular: "quote", plural: "quotes" },
};

/** `{ singular, plural }` for a CRM object type id, falling back to "record". */
export const getObjectTypeLabel = (objectTypeId, fallback) =>
  OBJECT_TYPE_LABELS[String(objectTypeId)] || fallback || { singular: "record", plural: "records" };

/** "1 contact" / "3 contacts". */
export const formatRecordCount = (count, label) =>
  `${count} ${count === 1 ? label.singular : label.plural}`;

/**
 * Resolve the bulk selection from the extension context.
 *
 * HOST QUIRK: inside `crm-bulk-action` panels/modals HubSpot has been
 * observed reporting `context.location === "crm.record.tab"` rather than
 * "crm.bulkActions". Never branch on `location` — the presence of
 * `context.crm.objectIds` is what identifies a bulk selection.
 *
 * Explicit `objectIds` / `objectTypeId` override the context. For query
 * ("select all matching") selections the host may report a `total` larger
 * than the ids it hands over; `selectedCount` reflects that total.
 *
 * @returns {{ isBulk: boolean, objectTypeId: string|null, ids: Array<string|number>, selectedCount: number, method: string|null }}
 */
export const resolveBulkSelection = ({ context, objectIds, objectTypeId } = {}) => {
  const crm = context && typeof context === "object" ? context.crm : null;
  const contextIds = crm && Array.isArray(crm.objectIds) ? crm.objectIds : null;
  const rawIds = Array.isArray(objectIds) ? objectIds : contextIds || [];
  const seen = new Set();
  const ids = [];
  rawIds.forEach((id) => {
    if (id == null || id === "") return;
    const key = String(id);
    if (seen.has(key)) return;
    seen.add(key);
    ids.push(id);
  });
  const selection = crm && crm.selection && typeof crm.selection === "object" ? crm.selection : null;
  const reportedTotal =
    selection && typeof selection.total === "number" && selection.total > 0 ? selection.total : 0;
  return {
    isBulk: Array.isArray(objectIds) || Array.isArray(contextIds),
    objectTypeId: objectTypeId ?? (crm && crm.objectTypeId != null ? String(crm.objectTypeId) : null),
    ids,
    selectedCount: Math.max(ids.length, reportedTotal),
    method: selection && selection.method ? selection.method : null,
  };
};

/** Split ids into consecutive batches of at most `size` (min 1). */
export const chunkIds = (ids, size) => {
  const list = Array.isArray(ids) ? ids : [];
  const step = Math.max(1, Math.floor(Number(size)) || 1);
  const out = [];
  for (let i = 0; i < list.length; i += step) out.push(list.slice(i, i + step));
  return out;
};

const errorText = (error, fallback = "Failed") => {
  if (typeof error === "string" && error) return error;
  if (error && typeof error.message === "string" && error.message) return error.message;
  return fallback;
};

/**
 * Normalize one per-record outcome into `{ id, status, message }`.
 *
 * Accepts `undefined` / `true` (succeeded), `false` (skipped), a status
 * string, or an object `{ status?, message?, error? }`. An `error` without an
 * explicit status means failed.
 */
export const normalizeOutcome = (id, outcome) => {
  if (outcome === undefined || outcome === null || outcome === true) {
    return { id, status: BULK_STATUS.succeeded, message: "" };
  }
  if (outcome === false) return { id, status: BULK_STATUS.skipped, message: "" };
  if (typeof outcome === "string") {
    return STATUS_VALUES.has(outcome)
      ? { id, status: outcome, message: "" }
      : { id, status: BULK_STATUS.succeeded, message: outcome };
  }
  if (typeof outcome === "object") {
    const hasError = outcome.error != null && outcome.error !== false;
    const status = STATUS_VALUES.has(outcome.status)
      ? outcome.status
      : hasError
        ? BULK_STATUS.failed
        : BULK_STATUS.succeeded;
    const message =
      typeof outcome.message === "string"
        ? outcome.message
        : hasError
          ? errorText(outcome.error)
          : "";
    return { id, status, message };
  }
  return { id, status: BULK_STATUS.succeeded, message: "" };
};

/**
 * Map a `runBatch` return value onto the batch's ids. An array of per-record
 * results (`{ id, status?, message?, error? }`) is matched by id (as text);
 * ids it doesn't mention succeeded. Anything else means the whole batch
 * succeeded.
 */
export const normalizeBatchResult = (batchIds, result) => {
  const byId = new Map();
  if (Array.isArray(result)) {
    result.forEach((entry) => {
      if (entry && typeof entry === "object" && entry.id != null) byId.set(String(entry.id), entry);
    });
  }
  return batchIds.map((id) => normalizeOutcome(id, byId.get(String(id))));
};

/** `{ total, succeeded, failed, skipped, processed }` for a results list. */
export const summarizeResults = (results, total) => {
  const list = Array.isArray(results) ? results : [];
  const count = (status) => list.filter((r) => r.status === status).length;
  return {
    total: total ?? list.length,
    processed: list.length,
    succeeded: count(BULK_STATUS.succeeded),
    failed: count(BULK_STATUS.failed),
    skipped: count(BULK_STATUS.skipped),
  };
};

/**
 * Merge a retry run into earlier results: entries for re-run ids are
 * replaced, everything else keeps its prior outcome and order.
 */
export const mergeResults = (previous, next) => {
  const replacement = new Map((next || []).map((r) => [String(r.id), r]));
  const merged = (previous || []).map((r) => replacement.get(String(r.id)) || r);
  const known = new Set(merged.map((r) => String(r.id)));
  (next || []).forEach((r) => {
    if (!known.has(String(r.id))) merged.push(r);
  });
  return merged;
};

/**
 * Run a bulk job.
 *
 * Exactly one of:
 *   runBatch(ids, ctx) — called per batch of `batchSize` ids. Return nothing
 *     (all succeeded) or per-record results. A throw fails the whole batch.
 *   runItem(id, ctx)   — called per id. Return nothing / a status / a
 *     `{ status, message }` object; a throw fails that record.
 *
 * Units (batches or items) run through a pool of `concurrency` workers.
 * `signal` (AbortSignal-like: `{ aborted }`) or `continueOnError: false`
 * after a failure stops scheduling new units; unstarted records are recorded
 * as skipped with `stoppedMessage`.
 *
 * `onProgress(results)` fires after each unit with the results so far
 * (completion order). Resolves to results in the original id order.
 */
export const runBulkJob = async ({
  ids,
  runBatch,
  runItem,
  batchSize = 10,
  concurrency = 1,
  continueOnError = true,
  signal,
  context = {},
  onProgress,
  stoppedMessage = "Stopped before processing",
} = {}) => {
  const list = Array.isArray(ids) ? ids : [];
  if (typeof runBatch !== "function" && typeof runItem !== "function") {
    throw new Error("BulkActionRunner: provide runBatch or runItem.");
  }
  const useBatches = typeof runBatch === "function";
  const units = useBatches ? chunkIds(list, batchSize) : list.map((id) => [id]);
  const results = new Map();
  const completed = [];
  let halted = false;
  let cursor = 0;

  const record = (entries) => {
    entries.forEach((entry) => {
      results.set(String(entry.id), entry);
      completed.push(entry);
    });
    if (!continueOnError && entries.some((e) => e.status === BULK_STATUS.failed)) halted = true;
    if (onProgress) onProgress(completed.slice());
  };

  const runUnit = async (unitIds, index) => {
    if (useBatches) {
      try {
        const out = await runBatch(unitIds, { ...context, batchIndex: index, signal });
        record(normalizeBatchResult(unitIds, out));
      } catch (error) {
        record(unitIds.map((id) => ({ id, status: BULK_STATUS.failed, message: errorText(error) })));
      }
      return;
    }
    const [id] = unitIds;
    try {
      const out = await runItem(id, { ...context, index, signal });
      record([normalizeOutcome(id, out)]);
    } catch (error) {
      record([{ id, status: BULK_STATUS.failed, message: errorText(error) }]);
    }
  };

  const worker = async () => {
    while (cursor < units.length) {
      if (halted || (signal && signal.aborted)) return;
      const index = cursor;
      cursor += 1;
      await runUnit(units[index], index);
    }
  };

  const poolSize = Math.max(1, Math.min(Math.floor(Number(concurrency)) || 1, units.length || 1));
  await Promise.all(Array.from({ length: poolSize }, worker));

  const skipped = list
    .filter((id) => !results.has(String(id)))
    .map((id) => ({ id, status: BULK_STATUS.skipped, message: stoppedMessage }));
  if (skipped.length > 0) record(skipped);

  return list.map((id) => results.get(String(id)));
};
