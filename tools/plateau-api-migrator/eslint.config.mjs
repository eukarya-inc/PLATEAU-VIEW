import { common, ignores, imp, test, typescript } from "eslint-config-reearth";
import globals from "globals";

/** @type { import("eslint").Linter.Config[] } */
export default [
  ...common,
  ...imp(),
  ...typescript,
  ...test,
  ...ignores,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
];
