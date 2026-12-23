import { defineConfig } from "i18next-cli";

export default defineConfig({
  locales: ["en", "ja"],
  extract: {
    input: ["src/**/*.{ts,tsx}"],
    output: "src/services/i18n/translations/{{language}}.yml",
    outputFormat: "yaml",
    // allow keys to be phrases having `:`, `.`
    nsSeparator: false,
    keySeparator: false,
    defaultValue: "",
    sort: false
  }
});
