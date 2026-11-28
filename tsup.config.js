import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.js",
    datatable: "src/datatable/index.js",
    form: "src/form/index.js",
    kanban: "src/kanban/index.js",
    feed: "src/feed/index.js",
    calendar: "src/calendar/index.js",
    filter: "src/filter/index.js",
    wizard: "src/wizard/index.js",
    crm: "src/crm/index.js",
    pages: "src/pages/index.js",
    experimental: "src/experimental/index.js",
    "common-components": "src/common-components/index.js",
    utils: "src/utils/index.js",
    safe: "src/safe/index.js",
  },
  format: ["esm", "cjs"],
  external: [
    "react",
    "@hubspot/ui-extensions",
    "@hubspot/ui-extensions/crm",
    "@hubspot/ui-extensions/pages",
    "@hubspot/ui-extensions/pages/home",
    "@hubspot/ui-extensions/experimental",
    "@hubspot/ui-extensions/experimental/api-client",
  ],
  jsx: "transform",
  splitting: true,
  clean: true,
  outDir: "dist",
});
