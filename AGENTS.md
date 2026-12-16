# AGENTS.md

`express-mongo-scaffold` generates a Mongoose model, an Express CRUD controller and an Express router (CommonJS output). It ships a CLI and a JavaScript/TypeScript library. Node `>= 18`.

## Using this package from another app

Run the CLI non-interactively. Preview first, then write:

```bash
npx express-mongo-scaffold generate model Product --fields "name:String:required,price:Number" --dry-run --json
npx express-mongo-scaffold generate model Product --fields "name:String:required,price:Number" --json
npm install express mongoose
```

Field format: `name:Type[:required][:indexed][:ref=Model]`. Types: `String`, `Number`, `Boolean`, `Date`, `ObjectId`.

- `--json` prints one JSON document: `{"model","dryRun","files":[{"path","status"}],"next"}`. The `next` field is the line that mounts the router.
- Errors print `{"error":{"code","message"}}` and exit with code `1`. Codes: `INVALID_MODEL_NAME`, `INVALID_FIELD`, `INVALID_FIELD_TYPE`, `UNKNOWN_MODIFIER`, `FILE_EXISTS`, `NO_FIELDS_NON_INTERACTIVE`.
- Existing files are never overwritten unless you pass `--force`.

Library equivalent:

```javascript
const { generateModel, writeFiles } = require('express-mongo-scaffold');
const files = generateModel({ name: 'Product', fields: 'name:String:required,price:Number' });
await writeFiles(files, '.', { overwrite: false, dryRun: false });
```

Full reference: [README.md](./README.md).

## Project layout

- `src/core/` - pure logic: `generate.ts` (`generateModel`, `writeFiles`), `validator.ts`, `naming.ts`, `errors.ts` (`ScaffoldError`), `templates.ts`, `renderer/`.
- `src/cli/` - commander CLI (`index.ts`, `commands/generate.ts`, `prompts/`).
- `src/templates/` - `model.ejs`, `controller.ejs`, `routes.ejs`.
- `src/types/` - ambient type declarations.
- `src/index.ts` - public exports.
- `tests/` - vitest tests (`tests/core`, `tests/cli`).

## Dev commands

```bash
npm ci
npm test
npm run build
```

## Conventions

- ESM source (`"type": "module"`). Use `.js` extensions in relative imports.
- `verbatimModuleSyntax` is on: use `import type` / `export type` for types.
- Templates are bundled into the build by the tsup `.ejs` text loader. Edit `src/templates/*.ejs`, then run `npm run build`.
- `varName` is the camelCase of the PascalCase model name, in both the CLI and the library.

## Gotchas

- CLI tests run `npm run build` and execute `dist/cli/index.js`.
- Library and CLI failures are `ScaffoldError` instances with a `.code`. Add a new code to `ScaffoldErrorCode` in `src/core/errors.ts` and document it in the README error table.
- `writeFiles` is all-or-nothing: it checks every target before writing.
- Keep CLI `--json` output to a single JSON document on stdout.
