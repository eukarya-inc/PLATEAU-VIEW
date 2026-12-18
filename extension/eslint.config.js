import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import prettierConfig from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import prettierPlugin from "eslint-plugin-prettier";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import storybook from "eslint-plugin-storybook";
import globals from "globals";
import tseslint from "typescript-eslint";

// Same rules as eslint-config-reearth 0.2.2 with plugin:storybook/recommended, which only ship
// legacy configs that ESLint 9 cannot load.
export default defineConfig(
  {
    ignores: ["**/.*", "dist/", "storybook-static/", "**/*.{js,cjs,mjs,jsx}"],
  },
  {
    files: ["**/*.{ts,mts,cts,tsx}"],
    linterOptions: { reportUnusedDisableDirectives: "off" },
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      react.configs.flat.recommended,
      react.configs.flat["jsx-runtime"],
    ],
    plugins: {
      import: importPlugin,
      prettier: prettierPlugin,
      "react-hooks": reactHooks,
    },
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...globals.es2015 },
      // prefer-optional-chain needs type information since typescript-eslint 6.
      parserOptions: {
        projectService: { allowDefaultProject: ["codegen_catalog.ts", "test_setup.ts"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      ...importPlugin.configs.typescript.settings,
      react: { version: "detect" },
    },
    rules: {
      ...prettierConfig.rules,
      "arrow-body-style": "off",
      "prefer-arrow-callback": "off",
      "prettier/prettier": [
        "warn",
        {
          printWidth: 100,
          tabWidth: 2,
          useTabs: false,
          semi: true,
          singleQuote: false,
          trailingComma: "all",
          bracketSpacing: true,
          bracketSameLine: true,
          arrowParens: "avoid",
          proseWrap: "preserve",
        },
      ],

      "import/first": "warn",
      "import/named": "off",
      "import/newline-after-import": "warn",
      "import/no-duplicates": ["warn", { considerQueryString: true }],
      "import/no-unresolved": "off",
      "import/order": [
        "warn",
        {
          pathGroups: [{ pattern: "@/**", group: "external", position: "after" }],
          pathGroupsExcludedImportTypes: ["builtin"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],

      "react/prop-types": "off",
      "react/jsx-no-useless-fragment": ["warn", { allowExpressions: true }],
      "react/self-closing-comp": ["warn", { component: true, html: true }],
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",

      "no-undef": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/no-empty-function": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "@typescript-eslint/no-use-before-define": "off",
      "@typescript-eslint/prefer-optional-chain": "warn",

      // ESLint 9 and typescript-eslint 8 moved these in or out of their recommended sets, or
      // changed their defaults; keep them as they were under ESLint 8 and typescript-eslint 5.
      "no-class-assign": "error",
      "no-constant-condition": ["error", { checkLoops: "all" }],
      "no-inner-declarations": ["error", "functions", { blockScopedFunctions: "disallow" }],
      "no-with": "error",
      "no-constant-binary-expression": "off",
      "no-empty-static-block": "off",
      "no-unused-private-class-members": "off",
      "valid-typeof": "off",
      "@typescript-eslint/adjacent-overload-signatures": "error",
      "@typescript-eslint/no-inferrable-types": "error",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/no-var-requires": "error",
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-duplicate-enum-values": "off",
      "@typescript-eslint/no-unsafe-declaration-merging": "off",
      "@typescript-eslint/no-unused-expressions": "off",
      // ban-types was split into these three; `{}` stays allowed and empty interfaces do not.
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "never", allowObjectTypes: "always" },
      ],
      "@typescript-eslint/no-unsafe-function-type": "error",
      "@typescript-eslint/no-wrapper-object-types": "error",
      // Stands in for @typescript-eslint/no-extra-semi, which typescript-eslint 8 removed.
      "no-extra-semi": "error",

      // Project overrides.
      "react/display-name": "off",
      "react/jsx-key": "warn",
    },
  },
  storybook.configs["flat/recommended"],
  {
    // eslint-plugin-storybook 0.12 turns this off for stories; 0.6 left it on.
    files: ["**/*.story.@(ts|tsx|js|jsx|mjs|cjs)", "**/*.stories.@(ts|tsx|js|jsx|mjs|cjs)"],
    rules: { "react-hooks/rules-of-hooks": "error" },
  },
);
