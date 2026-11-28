import React, { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import {
  Checkbox,
  FileUpload,
  FileViewer,
  Input,
  NumberInput,
  Toggle,
  ToggleGroup,
} from "@hubspot/ui-extensions";

import { FormBuilder } from "./FormBuilder.jsx";

describe("FormBuilder", () => {
  it("forwards readOnly and size to native controls", () => {
    const renderer = createRenderer("crm.record.tab");

    renderer.render(
      <FormBuilder
        onSubmit={() => {}}
        fields={[
          { name: "active", type: "toggle", label: "Active", readOnly: true },
          { name: "agree", type: "checkbox", label: "Agree", size: "sm" },
          {
            name: "tags",
            type: "checkboxGroup",
            label: "Tags",
            size: "md",
            options: [
              { label: "A", value: "a", readOnly: true },
              { label: "B", value: "b", readOnly: false },
            ],
          },
          {
            name: "tier",
            type: "radioGroup",
            label: "Tier",
            size: "sm",
            options: [{ label: "Pro", value: "pro" }],
          },
          { name: "price", type: "number", label: "Price", textAlign: "right" },
        ]}
      />
    );

    const toggle = renderer.find(Toggle);
    expect(toggle.props.readOnly).toBe(true);
    expect(toggle.props.readonly).toBeUndefined();

    const checkbox = renderer.find(Checkbox);
    expect(checkbox.props.size).toBe("sm");
    expect(checkbox.props.variant).toBeUndefined();

    const groups = renderer.findAll(ToggleGroup);
    expect(groups).toHaveLength(2);
    expect(groups[0].props.size).toBe("md");
    expect(groups[0].props.variant).toBeUndefined();
    expect(groups[0].props.options[0]).toEqual({ label: "A", value: "a", readOnly: true });
    expect(groups[0].props.options[0].readonly).toBeUndefined();
    expect(groups[1].props.size).toBe("sm");
    expect(groups[1].props.variant).toBeUndefined();

    expect(renderer.find(NumberInput).props.textAlign).toBe("right");
  });

  it("does not derive native props from legacy variant and readonly keys", () => {
    const renderer = createRenderer("crm.record.tab");
    const options = [{ label: "A", value: "a", readonly: true }];

    renderer.render(
      <FormBuilder
        onSubmit={() => {}}
        fields={[
          { name: "agree", type: "checkbox", label: "Agree", variant: "sm" },
          { name: "tags", type: "checkboxGroup", label: "Tags", variant: "small", options },
          { name: "tier", type: "radioGroup", label: "Tier", variant: "medium", options },
        ]}
      />
    );

    const groups = renderer.findAll(ToggleGroup);
    expect(groups).toHaveLength(2);
    for (const control of [renderer.find(Checkbox), ...groups]) {
      expect(control.props.variant).toBeUndefined();
      expect(control.props.size).toBeUndefined();
    }
    for (const group of groups) {
      expect(group.props.options[0]).not.toHaveProperty("readOnly");
    }
  });

  it("exposes values to custom renderers, validators, and field change callbacks", async () => {
    const renderer = createRenderer("crm.record.tab");
    const formRef = createRef();
    const onSubmit = vi.fn();
    const onFieldChange = vi.fn();
    const onNameChange = vi.fn();
    const validate = vi.fn(async () => true);
    const renderField = vi.fn(() => null);
    const renderPlugin = vi.fn(() => null);
    const renderSlot = vi.fn(() => null);
    const renderDisplay = vi.fn(() => null);

    renderer.render(
      <FormBuilder
        ref={formRef}
        onSubmit={onSubmit}
        onFieldChange={onFieldChange}
        initialValues={{ name: "Avery" }}
        fieldTypes={{ custom: { render: renderPlugin } }}
        fields={[
          { name: "name", type: "text", label: "Name", validate, onFieldChange: onNameChange },
          { name: "rendered", type: "text", label: "Rendered", render: renderField },
          { name: "plugin", type: "custom", label: "Plugin" },
          { name: "slot", type: "slot", render: renderSlot },
          { name: "display", type: "display", render: renderDisplay },
        ]}
      />
    );

    renderer.find(Input, { name: "name" }).trigger("onChange", "Sam");
    const expectedValues = expect.objectContaining({ name: "Sam" });
    for (const render of [renderField, renderPlugin, renderSlot, renderDisplay]) {
      const [context] = render.mock.lastCall;
      expect(context.values).toEqual(expectedValues);
      expect(context).not.toHaveProperty("allValues");
    }
    expect(onFieldChange).toHaveBeenCalledWith("name", "Sam", expectedValues);
    expect(onNameChange).toHaveBeenCalledWith("Sam", expectedValues, {
      setFieldValue: expect.any(Function),
      setFieldError: expect.any(Function),
    });

    await formRef.current.submit();
    expect(validate).toHaveBeenCalledWith("Sam", expectedValues, { signal: expect.any(AbortSignal) });
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("renders stable FileUpload and FileViewer field types and excludes fileViewer from submit values", async () => {
    const renderer = createRenderer("crm.record.tab");
    const onSubmit = vi.fn();
    const onRemoveFile = vi.fn();
    const formRef = createRef();

    renderer.render(
      <FormBuilder
        ref={formRef}
        onSubmit={onSubmit}
        fields={[
          {
            name: "attachments",
            type: "file",
            label: "Attachments",
            fileLimit: 3,
            allowedFileExtensions: ["pdf", "png"],
            attachToRecord: { objectType: "deals", objectId: 42 },
            onRemoveFile,
          },
          {
            name: "existingFiles",
            type: "fileViewer",
            label: "Existing files",
            source: "app",
            displayMode: "list",
            autoRefresh: true,
            pageSize: 10,
          },
        ]}
      />
    );

    const upload = renderer.find(FileUpload);
    expect(upload.props.fileLimit).toBe(3);
    expect(upload.props.allowedFileExtensions).toEqual(["pdf", "png"]);
    expect(upload.props.attachToRecord).toEqual({ objectType: "deals", objectId: 42 });
    expect(upload.props.onRemoveFile).toBe(onRemoveFile);

    const viewer = renderer.find(FileViewer);
    expect(viewer.props.source).toBe("app");
    expect(viewer.props.displayMode).toBe("list");
    expect(viewer.props.autoRefresh).toBe(true);
    expect(viewer.props.pageSize).toBe(10);

    const sampleFile = {
      id: 99,
      name: "quote.pdf",
      url: "https://files.example.com/quote.pdf",
      extension: "pdf",
      size: 2048,
      created: 1700000000000,
      updated: 1700000000000,
    };
    upload.trigger("onChange", [sampleFile]);

    await formRef.current.submit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted).toEqual({ attachments: [sampleFile] });
    expect("existingFiles" in submitted).toBe(false);
  });

  it("renders FileViewer for readOnly file fields that already hold uploaded file ids", () => {
    const renderer = createRenderer("crm.record.tab");

    renderer.render(
      <FormBuilder
        readOnly
        onSubmit={() => {}}
        initialValues={{ docs: [{ id: 7, name: "contract.pdf" }] }}
        fields={[{ name: "docs", type: "file", label: "Documents" }]}
      />
    );

    expect(renderer.maybeFind(FileUpload)).toBeNull();
    const viewer = renderer.find(FileViewer);
    expect(viewer.props.fileIds).toEqual([7]);
    expect(viewer.props.displayMode).toBe("list");
  });
});
