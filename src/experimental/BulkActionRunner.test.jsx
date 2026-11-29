import React from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import {
  Alert,
  Button,
  EmptyState,
  Input,
  ProgressBar,
  Select,
  StatisticsItem,
  StatusTag,
  StepIndicator,
  TableBody,
  TableRow,
  Text,
} from "@hubspot/ui-extensions";

import { BulkActionRunner, defaultBulkRecordLabel } from "./BulkActionRunner.jsx";
import {
  chunkIds,
  getObjectTypeLabel,
  mergeResults,
  normalizeBatchResult,
  normalizeOutcome,
  resolveBulkSelection,
  runBulkJob,
  summarizeResults,
} from "./bulkRunner.js";

const flush = async (times = 3) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

// The bulk-action host reports a CRM tab location — selection must come from crm.objectIds.
const bulkContext = (ids, extra = {}) => ({
  location: "crm.record.tab",
  crm: { objectTypeId: "0-1", objectIds: ids, ...extra },
});

const render = (node) => {
  const renderer = createRenderer("crm.record.tab");
  renderer.render(node);
  return renderer;
};

const button = (renderer, label) => renderer.findAll(Button).find((b) => b.text === label);
const stat = (renderer, label) => renderer.findAll(StatisticsItem).find((s) => s.props.label === label);
const texts = (renderer) => renderer.findAll(Text).map((t) => t.text);

describe("bulkRunner — selection", () => {
  it("reads ids from context.crm.objectIds regardless of context.location", () => {
    const selection = resolveBulkSelection({ context: bulkContext([1, 2, 2, null, 3]) });
    expect(selection).toMatchObject({ isBulk: true, objectTypeId: "0-1", ids: [1, 2, 3], selectedCount: 3 });
  });

  it("lets explicit objectIds/objectTypeId override and honors query totals", () => {
    expect(resolveBulkSelection({ context: bulkContext([1]), objectIds: [9], objectTypeId: "0-3" }))
      .toMatchObject({ ids: [9], objectTypeId: "0-3" });
    expect(
      resolveBulkSelection({ context: bulkContext([1, 2], { selection: { method: "BY_QUERY", total: 500 } }) })
    ).toMatchObject({ selectedCount: 500, method: "BY_QUERY" });
    expect(resolveBulkSelection({ context: { location: "crm.bulkActions" } })).toMatchObject({ isBulk: false, ids: [] });
  });

  it("labels standard object types", () => {
    expect(getObjectTypeLabel("0-2")).toEqual({ singular: "company", plural: "companies" });
    expect(getObjectTypeLabel("2-123")).toEqual({ singular: "record", plural: "records" });
  });
});

describe("bulkRunner — engine", () => {
  it("chunks ids", () => {
    expect(chunkIds([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunkIds([1, 2], 0)).toEqual([[1], [2]]);
  });

  it("normalizes outcomes", () => {
    expect(normalizeOutcome(1)).toEqual({ id: 1, status: "succeeded", message: "" });
    expect(normalizeOutcome(1, false).status).toBe("skipped");
    expect(normalizeOutcome(1, "failed").status).toBe("failed");
    expect(normalizeOutcome(1, { error: new Error("Nope") })).toEqual({ id: 1, status: "failed", message: "Nope" });
    expect(normalizeOutcome(1, { status: "skipped", message: "Already set" }).message).toBe("Already set");
    expect(normalizeBatchResult([1, 2], [{ id: "2", error: "Bad" }]).map((r) => r.status)).toEqual(["succeeded", "failed"]);
  });

  it("runs batches in order and fails a whole batch on throw", async () => {
    const calls = [];
    const results = await runBulkJob({
      ids: [1, 2, 3, 4, 5],
      batchSize: 2,
      runBatch: async (ids, ctx) => {
        calls.push([ids, ctx.batchIndex, ctx.config]);
        if (ids.includes(3)) throw new Error("Rate limited");
      },
      context: { config: { owner: "7" } },
    });
    expect(calls.map((c) => c[0])).toEqual([[1, 2], [3, 4], [5]]);
    expect(calls[1][1]).toBe(1);
    expect(calls[0][2]).toEqual({ owner: "7" });
    expect(results.map((r) => r.status)).toEqual(["succeeded", "succeeded", "failed", "failed", "succeeded"]);
    expect(results[2].message).toBe("Rate limited");
  });

  it("bounds runItem concurrency and reports progress", async () => {
    let active = 0;
    let peak = 0;
    const progress = [];
    const results = await runBulkJob({
      ids: [1, 2, 3, 4, 5, 6],
      concurrency: 2,
      runItem: async (id) => {
        active += 1;
        peak = Math.max(peak, active);
        await new Promise((r) => setTimeout(r, 1));
        active -= 1;
        return id === 4 ? { status: "skipped", message: "No email" } : undefined;
      },
      onProgress: (done) => progress.push(done.length),
    });
    expect(peak).toBe(2);
    expect(progress[progress.length - 1]).toBe(6);
    expect(summarizeResults(results)).toMatchObject({ succeeded: 5, skipped: 1, failed: 0 });
  });

  it("stops scheduling on abort and skips the rest", async () => {
    const signal = { aborted: false };
    const results = await runBulkJob({
      ids: [1, 2, 3],
      signal,
      runItem: async (id) => {
        if (id === 1) signal.aborted = true;
      },
      stoppedMessage: "Stopped",
    });
    expect(results.map((r) => r.status)).toEqual(["succeeded", "skipped", "skipped"]);
    expect(results[1].message).toBe("Stopped");
  });

  it("halts after the first failure with continueOnError=false", async () => {
    const results = await runBulkJob({
      ids: [1, 2, 3],
      continueOnError: false,
      runItem: async (id) => {
        if (id === 2) throw new Error("Boom");
      },
    });
    expect(results.map((r) => r.status)).toEqual(["succeeded", "failed", "skipped"]);
  });

  it("requires a runner and merges retries", async () => {
    await expect(runBulkJob({ ids: [1] })).rejects.toThrow(/runBatch or runItem/);
    const merged = mergeResults(
      [{ id: 1, status: "succeeded", message: "" }, { id: 2, status: "failed", message: "x" }],
      [{ id: 2, status: "succeeded", message: "" }]
    );
    expect(merged.map((r) => r.status)).toEqual(["succeeded", "succeeded"]);
  });

  it("labels records from common CRM shapes", () => {
    expect(defaultBulkRecordLabel(1, { properties: { firstname: "Ada", lastname: "Lovelace" } })).toBe("Ada Lovelace");
    expect(defaultBulkRecordLabel(2, { properties: { dealname: "Big deal" } })).toBe("Big deal");
    expect(defaultBulkRecordLabel(3, undefined)).toBe("#3");
  });
});

describe("BulkActionRunner — review step", () => {
  it("summarizes the selection and previews records", () => {
    const renderer = render(
      <BulkActionRunner
        context={bulkContext([1, 2, 3])}
        title="Assign owner"
        records={[{ id: 1, name: "Ada" }, { id: 2, name: "Grace" }]}
        runItem={() => {}}
      />
    );
    expect(renderer.find(StatusTag).text).toBe("3 contacts selected");
    expect(stat(renderer, "Will process")).toBeUndefined();
    expect(renderer.find(StepIndicator).props.stepNames).toEqual(["Review", "Run"]);
    expect(renderer.find(StepIndicator).props.variant).toBe("default");
    expect(renderer.find(TableBody).findAllChildren(TableRow)).toHaveLength(3);
    expect(button(renderer, "Run on 3 contacts")).toBeTruthy();
  });

  it("warns and truncates above maxRecords", () => {
    const runItem = vi.fn();
    const renderer = render(
      <BulkActionRunner context={bulkContext([1, 2, 3, 4, 5])} maxRecords={2} runItem={runItem} />
    );
    expect(stat(renderer, "Will process").props.number).toBe("2");
    const warning = renderer.find(Alert);
    expect(warning.props.variant).toBe("warning");
    expect(warning.props.title).toBe("Only the first 2 will be processed");
    expect(button(renderer, "Run on 2 contacts")).toBeTruthy();
  });

  it("shows an empty state without a selection", () => {
    const renderer = render(<BulkActionRunner context={{ location: "crm.bulkActions" }} runItem={() => {}} />);
    expect(renderer.find(EmptyState).props.title).toBe("No records selected");
    expect(renderer.maybeFind(Button)).toBeNull();
  });
});

describe("BulkActionRunner — configure, run, results", () => {
  it("collects declarative FormBuilder config and passes it to runBatch", async () => {
    const runBatch = vi.fn();
    const renderer = render(
      <BulkActionRunner
        context={bulkContext([1, 2, 3])}
        fields={[{ name: "note", label: "Note", type: "text", required: true }]}
        confirmMessage="This adds a note to every selected contact."
        runBatch={runBatch}
        batchSize={2}
      />
    );
    expect(renderer.find(StepIndicator).props.stepNames).toEqual(["Review", "Configure", "Run"]);
    button(renderer, "Continue").trigger("onClick");
    expect(renderer.find(StepIndicator).props.currentStep).toBe(1);

    // Required field blocks the run.
    button(renderer, "Run on 3 contacts").trigger("onClick");
    await flush();
    expect(runBatch).not.toHaveBeenCalled();

    renderer.find(Input).trigger("onChange", "Renewal call");
    button(renderer, "Run on 3 contacts").trigger("onClick");
    await flush();
    expect(runBatch).toHaveBeenCalledTimes(2);
    expect(runBatch.mock.calls[0][0]).toEqual([1, 2]);
    expect(runBatch.mock.calls[0][1].config).toEqual({ note: "Renewal call" });
    expect(stat(renderer, "Succeeded").props.number).toBe("3");
  });

  it("supports renderConfig with validateConfig", async () => {
    const runItem = vi.fn();
    const renderer = render(
      <BulkActionRunner
        context={bulkContext([1])}
        defaultConfig={{ stage: "" }}
        renderConfig={({ config, setConfig }) => (
          <Select
            name="stage"
            label="Stage"
            value={config.stage}
            options={[{ label: "Won", value: "won" }]}
            onChange={(stage) => setConfig({ stage })}
          />
        )}
        validateConfig={(config) => (config.stage ? true : "Pick a stage.")}
        runItem={runItem}
      />
    );
    button(renderer, "Continue").trigger("onClick");
    button(renderer, "Run on 1 contact").trigger("onClick");
    expect(renderer.find(Alert).text).toContain("Pick a stage.");

    renderer.find(Select).trigger("onChange", "won");
    button(renderer, "Run on 1 contact").trigger("onClick");
    await flush();
    expect(runItem).toHaveBeenCalledWith(1, expect.objectContaining({ config: { stage: "won" } }));
  });

  it("shows live progress, then a filterable outcome table and Retry failed", async () => {
    const gates = { 1: deferred(), 2: deferred(), 3: deferred() };
    let attempt = 0;
    const runItem = vi.fn((id) => {
      attempt += 1;
      if (attempt > 3) return undefined; // retry succeeds
      return gates[id].promise;
    });
    const onComplete = vi.fn();
    const addAlert = vi.fn();
    const renderer = render(
      <BulkActionRunner
        context={bulkContext([1, 2, 3])}
        records={[{ id: 1, name: "Ada" }, { id: 2, name: "Grace" }, { id: 3, name: "Linus" }]}
        runItem={runItem}
        concurrency={3}
        actions={{ addAlert }}
        onComplete={onComplete}
        onClose={() => {}}
      />
    );
    button(renderer, "Run on 3 contacts").trigger("onClick");
    await flush();
    expect(renderer.find(ProgressBar).props).toMatchObject({ value: 0, maxValue: 3 });

    gates[1].resolve();
    await flush();
    expect(renderer.find(ProgressBar).props.value).toBe(1);
    expect(texts(renderer)).toContain("1 succeeded · 0 failed");

    gates[2].reject(new Error("Missing permission"));
    gates[3].resolve({ status: "skipped", message: "Already assigned" });
    await flush();

    const warning = renderer.find(Alert);
    expect(warning.props.variant).toBe("warning");
    expect(warning.props.title).toBe("1 of 3 failed");
    expect(stat(renderer, "Succeeded").props.number).toBe("1");
    expect(stat(renderer, "Failed").props.number).toBe("1");
    expect(stat(renderer, "Skipped").props.number).toBe("1");
    expect(renderer.findAll(StatusTag).map((t) => t.text)).toEqual(["Failed", "Skipped"]);
    expect(texts(renderer)).toEqual(expect.arrayContaining(["Missing permission"]));
    // Both outcome kinds present → a status filter is offered.
    expect(renderer.findAll(Select).length).toBeGreaterThan(0);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ succeeded: 1, failed: 1, skipped: 1 }),
      expect.any(Array)
    );
    expect(addAlert).toHaveBeenCalledWith(expect.objectContaining({ type: "warning" }));

    button(renderer, "Retry 1 failed").trigger("onClick");
    await flush();
    expect(runItem).toHaveBeenLastCalledWith(2, expect.anything());
    expect(stat(renderer, "Succeeded").props.number).toBe("2");
    expect(stat(renderer, "Failed").props.number).toBe("0");
    expect(button(renderer, "Done").props.variant).toBe("primary");
  });

  it("Stop skips records that haven't started", async () => {
    const first = deferred();
    const runItem = vi.fn((id) => (id === 1 ? first.promise : undefined));
    const renderer = render(<BulkActionRunner context={bulkContext([1, 2, 3])} runItem={runItem} />);
    button(renderer, "Run on 3 contacts").trigger("onClick");
    await flush();
    button(renderer, "Stop").trigger("onClick");
    expect(button(renderer, "Stopping…").props.disabled).toBe(true);
    first.resolve();
    await flush();
    expect(runItem).toHaveBeenCalledTimes(1);
    expect(stat(renderer, "Skipped").props.number).toBe("2");
    expect(renderer.find(Alert).props.variant).toBe("info");
  });

  it("reports a clean success and closes via Done", async () => {
    const onClose = vi.fn();
    const renderer = render(
      <BulkActionRunner context={bulkContext([1, 2])} runBatch={async () => {}} onClose={onClose} />
    );
    button(renderer, "Run on 2 contacts").trigger("onClick");
    await flush();
    const alert = renderer.find(Alert);
    expect(alert.props).toMatchObject({ variant: "success", title: "2 contacts updated" });
    expect(button(renderer, "Retry 0 failed")).toBeUndefined();
    button(renderer, "Done").trigger("onClick");
    expect(onClose).toHaveBeenCalled();
  });
});
