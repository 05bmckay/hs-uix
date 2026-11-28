import React, { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import {
  Checkbox,
  FileUpload,
  FileViewer,
  NumberInput,
  Toggle,
  ToggleGroup,
} from "@hubspot/ui-extensions";

import { FormBuilder } from "./FormBuilder.jsx";

describe("FormBuilder — @hubspot/ui-extensions 1.2.0 compatibility and features", () => {
  it("uses camelCase readOnly on Toggle and size (not variant) on Checkbox and ToggleGroup", () => {
    const renderer = createRenderer("crm.record.tab");

    renderer.render(
      <FormBuilder
        onSubmit={() => {}}
        fields={[
          { name: "active", type: "toggle", label: "Active", readOnly: true },
          { name: "agree", type: "checkbox", label: "Agree", variant: "sm" },
          {
            name: "tags",
            type: "checkboxGroup",
            label: "Tags",
            size: "md",
            options: [
              { label: "A", value: "a", readonly: true },
              { label: "B", value: "b", readOnly: false },
            ],
          },
          {
            name: "tier",
            type: "radioGroup",
            label: "Tier",
            variant: "small",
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
    expect(groups[1].props.size).toBe("small");
    expect(groups[1].props.variant).toBeUndefined();

    expect(renderer.find(NumberInput).props.textAlign).toBe("right");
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
