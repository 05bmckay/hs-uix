import type { ReactElement } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import {
  FormBuilder,
  fieldsFromHubSpotProperties,
  type FieldTypePlugin,
  type FormBuilderField,
  type FormBuilderOption,
  type FormBuilderValidator,
} from "../form";

const option = { label: "Terms accepted", value: "yes", readOnly: true };
expectAssignable<FormBuilderOption>(option);
expectAssignable<FormBuilderField>({
  name: "terms", type: "checkboxGroup", label: "Terms", size: "sm", options: [option],
});
expectAssignable<FormBuilderField>({
  name: "status", type: "select", label: "Status", variant: "transparent",
});

const validate: FormBuilderValidator = async (value, values, context) => {
  expectType<unknown>(value);
  expectType<Record<string, unknown>>(values);
  expectType<AbortSignal | undefined>(context?.signal);
  expectError(context?.allValues);
  return true as const;
};

const field: FormBuilderField = {
  name: "name",
  label: "Name",
  type: "text",
  validate,
  render: (context) => {
    expectType<Record<string, unknown>>(context.values);
    expectError(context.allValues);
    return null;
  },
  onFieldChange: (value, values, helpers) => {
    expectType<unknown>(value);
    expectType<Record<string, unknown>>(values);
    expectError(helpers.allValues);
  },
};

const plugin: FieldTypePlugin = {
  render: (context) => {
    expectType<Record<string, unknown>>(context.values);
    expectType<FormBuilderField>(context.field);
    expectError(context.allValues);
    return null;
  },
};

expectType<ReactElement | null>(FormBuilder({
  fields: [field, { name: "plugin", type: "custom", label: "Custom" }],
  fieldTypes: { custom: plugin },
  onSubmit: (values) => expectType<Record<string, unknown>>(values),
}));
expectType<FormBuilderField[]>(fieldsFromHubSpotProperties([{ name: "status", type: "string" }]));

expectError(expectAssignable<FormBuilderOption>({ label: "A", value: "a", readonly: true }));
expectError(FormBuilder({
  fields: [{ name: "agree", type: "checkbox", label: "Agree", variant: "small" }],
  onSubmit: () => {},
}));
expectError(expectAssignable<FormBuilderField>({
  name: "tags", type: "checkboxGroup", label: "Tags", variant: "sm",
}));
expectError(expectAssignable<FormBuilderField>({
  name: "tier", type: "radioGroup", label: "Tier", variant: "medium",
}));
expectError(expectAssignable<FormBuilderField>({
  name: "agree", type: "checkbox", label: "Agree", variant: "transparent",
}));
