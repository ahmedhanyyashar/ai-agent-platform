import nextConfig from "eslint-config-next"
import prettierConfig from "eslint-config-prettier"

const eslintConfig = [
  {
    ignores: [
      "src/generated/**",
      ".reports/**",
      "infra/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },

  // Next.js core-web-vitals + typescript-eslint "recommended", as native
  // flat configs. This alone already wires up react, react-hooks
  // (rules-of-hooks/exhaustive-deps + the newer compiler-safety rules),
  // jsx-a11y, @next/next, and the `import` plugin.
  ...nextConfig,

  {
    // Type-aware TS rules: these need real type info, so point the parser
    // at the project's tsconfig via projectService (fast, no separate
    // tsconfig.eslint.json needed).
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Catches un-awaited async calls — easy to miss with Prisma queries,
      // better-auth calls, and server actions, and a real source of bugs
      // (silently swallowed errors, race conditions).
      "@typescript-eslint/no-floating-promises": "error",

      // Catches passing an async function where a sync one is expected
      // (e.g. an onClick handler), which hides its rejection instead of throwing.
      "@typescript-eslint/no-misused-promises": "error",
    },
  },

  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      // Zod/Prisma/better-auth give real types everywhere — `any` should
      // never be needed, so make it a hard error instead of the default warn.
      "@typescript-eslint/no-explicit-any": "error",

      // Unused vars are almost always bugs, but allow an intentional
      // `_` prefix for ignored destructured/callback params (e.g. Radix render props).
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],

      // Keep stray debugging logs out of commits; warn/error are fine for real diagnostics.
      "no-console": ["warn", { allow: ["warn", "error"] }],

      // Import order is owned by Prettier (@ianvs/prettier-plugin-sort-imports).
      // Two tools ordering the same lines disagree on edge cases like
      // "next-themes" vs "next/font", so this rule stays off.
      "import/order": "off",

      // Two `import { x } from "y"` statements for the same module should
      // be merged into one.
      "import/no-duplicates": "warn",
    },
  },

  {
    // Dependency direction: entry points import modules, modules import
    // foundation folders, nothing imports an entry point.
    files: ["src/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/modules/*",
            "@/worker/*",
            "@/gateway/*",
            "@/app/*",
            "@/server/*",
            "@/components/*",
            "@/hooks/*",
          ],
        },
      ],
    },
  },
  {
    files: ["src/modules/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/worker/*",
            "@/gateway/*",
            "@/app/*",
            "@/server/*",
            "@/components/*",
            "@/hooks/*",
          ],
        },
      ],
    },
  },
  {
    // the worker and the gateway hold no web code
    files: ["src/worker/**/*.ts", "src/gateway/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/app/*",
            "@/server/*",
            "@/components/*",
            "@/hooks/*",
          ],
        },
      ],
    },
  },
  {
    // the gateway never imports the worker, and the web code neither
    files: ["src/gateway/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/worker/*",
            "@/app/*",
            "@/server/*",
            "@/components/*",
            "@/hooks/*",
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/server/**/*.ts",
      "src/components/**/*.{ts,tsx}",
      "src/hooks/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["@/worker/*", "@/gateway/*"] },
      ],
    },
  },

  {
    // the stock Button takes its look from its variants and size only, and
    // an icon-only button carries a title and an aria-label
    files: ["src/app/**/*.tsx", "src/components/**/*.tsx"],
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXOpeningElement[name.name='Button'] > JSXAttribute[name.name='className']",
          message:
            "Do not override the Button with className.",
        },
      ],
    },
  },

  {
    // a command-line script reports its result on the console
    files: ["scripts/**/*.ts"],
    rules: { "no-console": "off" },
  },

  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "dist/**",
      "next-env.d.ts",
    ],
  },

  // Must be last: disables stylistic ESLint rules that would otherwise
  // fight Prettier (formatting is Prettier's job, not ESLint's).
  prettierConfig,
]

export default eslintConfig
