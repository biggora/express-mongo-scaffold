# express-mongo-scaffold

[![CI](https://github.com/biggora/express-mongo-scaffold/actions/workflows/ci.yml/badge.svg)](https://github.com/biggora/express-mongo-scaffold/actions/workflows/ci.yml)
[![NPM version](https://badge.fury.io/js/express-mongo-scaffold.svg)](http://badge.fury.io/js/express-mongo-scaffold)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Generate a Mongoose model, an Express CRUD controller (with pagination) and an Express router from one CLI command or one JavaScript call. Output is deterministic. The CLI never prompts when it cannot, and `--json` prints a single machine-readable document.

## When to use / When NOT to use

**Use it when** you need a Mongoose model, CRUD controller and router for an Express app quickly, and you want to script it (AI agents, CI, shell scripts).

**Do not use it when** you need TypeScript or ESM output, authentication, a database other than MongoDB, or a framework other than Express (NestJS, Fastify).

```bash
npx express-mongo-scaffold generate model Product --fields "name:String:required,price:Number" --json
```

## Features

- Mongoose model with schema validation, timestamps, and `toJSON` transform (`_id` → `id`, strips `__v`)
- CRUD controller with pagination (`page`/`limit`), bounds clamping, and tiered error handling (`CastError`, `ValidationError`, `404`, `500`)
- Express router with RESTful endpoints
- Interactive and non-interactive (CI-friendly) modes
- Programmatic API with ESM, CommonJS, and TypeScript declarations
- Zero-config — works out of the box

## Installation

```bash
npm install -g express-mongo-scaffold
```

Or use directly with `npx`:

```bash
npx express-mongo-scaffold generate model User
```

## Requirements

- **CLI / Library:** Node.js `>= 18.0.0`
- **Generated code runtime:** `express` and `mongoose` (generated files use CommonJS)

## Usage

### Interactive Mode

```bash
npx express-mongo-scaffold generate model User
```

You will be prompted for each field's name, type, and options.

### Non-Interactive Mode

```bash
npx express-mongo-scaffold generate model User \
  --fields "name:String:required,email:String:required:indexed,age:Number"
```

### Options

| Option | Description | Default |
|--------|-------------|---------|
| `--fields <fields>` | Comma-separated field definitions | Interactive prompts |
| `--output-dir <path>` | Output directory | `.` (current directory) |
| `--no-timestamps` | Disable `createdAt`/`updatedAt` | Enabled |
| `--dry-run` | Write nothing; print the files that would be generated | Off |
| `--force` | Overwrite existing files | Off (existing files cause an error) |
| `--json` | Print a single JSON document to stdout; never prompts | Off |
| `--no-interactive` | Never prompt; fail if `--fields` is missing | Prompts only when stdin and stdout are TTYs |

Without `--fields`, the CLI prompts only if stdin and stdout are both TTYs and neither `--json` nor `--no-interactive` is set. Otherwise it exits with code `NO_FIELDS_NON_INTERACTIVE`.

After a successful run, the CLI prints the line that mounts the router in your app.

### Field Definition Format

```text
fieldName:Type[:modifier[:modifier...]]
```

**Types:** `String`, `Number`, `Boolean`, `Date`, `ObjectId`

**Modifiers:**
- `required` — marks the field as required
- `indexed` — adds a MongoDB index (`index: true`)
- `ref=ModelName` — sets a Mongoose model reference (`ObjectId` fields only)

**Examples:**
```text
name:String:required
email:String:required:indexed
author:ObjectId:ref=User:required
createdAt:Date
active:Boolean
```

Unknown modifiers are errors (`UNKNOWN_MODIFIER`).

## For AI agents

Use the CLI non-interactively and parse its JSON output.

1. Preview first: `npx express-mongo-scaffold generate model Product --fields "name:String:required,price:Number" --dry-run --json`
2. If the result is what you want, run the same command without `--dry-run`.
3. Add `--force` only when you intend to replace existing files.

With `--json`, stdout is one JSON document and the CLI never prompts.

Success (exit code `0`):

```json
{"model":"Product","dryRun":false,"files":[{"path":"models/Product.js","status":"created"}],"next":"app.use('/api/products', require('./routes/productRoutes'));"}
```

- `files[].path` is the output directory joined with the file path (the OS separator applies, so on Windows it is `models\Product.js`).
- `files[].status` is `created`, `overwritten`, `exists` or `dry-run`.
- With `--dry-run`, each file also has a `content` string.
- `next` is the line to add to your Express app.

Error (exit code `1`):

```json
{"error":{"code":"UNKNOWN_MODIFIER","message":"Unknown modifier \"foo\" for field \"a\". Allowed: required, indexed, ref=<Model>"}}
```

Exit codes: `0` success, `1` error. Without `--json`, errors go to stderr as `Error: <message>`.

| Code | Meaning | Fix |
|------|---------|-----|
| `INVALID_MODEL_NAME` | The model name is empty, does not start with a letter, has non-alphanumeric characters, or is not 2-50 characters long | Use 2-50 letters and digits, starting with a letter |
| `INVALID_FIELD` | A field name or `ref=` target is invalid (field names start with a lowercase letter and are alphanumeric) | Fix the name in `name:Type[:modifier...]` |
| `INVALID_FIELD_TYPE` | The field type is not supported | Use `String`, `Number`, `Boolean`, `Date` or `ObjectId` |
| `UNKNOWN_MODIFIER` | A modifier is not `required`, `indexed` or `ref=<Model>` | Remove or correct the modifier |
| `FILE_EXISTS` | A target file already exists (nothing was written) | Re-run with `--force`, or choose another `--output-dir` |
| `NO_FIELDS_NON_INTERACTIVE` | No `--fields` and no interactive terminal | Pass `--fields "<defs>"` |

## Integration recipe

1. Install the generator: `npm install --save-dev express-mongo-scaffold` (or use `npx`).
2. Generate the files in your app root: `npx express-mongo-scaffold generate model Product --fields "name:String:required,price:Number"`
3. Install the runtime dependencies of the generated code: `npm install express mongoose`
4. Mount the router in your Express app (use the `next` line from the output):
   ```javascript
   app.use(express.json());
   app.use('/api/products', require('./routes/productRoutes'));
   ```
5. Verify the model loads: `node -e "require('./models/Product')"`

## Generated Files

For `npx express-mongo-scaffold generate model Product --fields "name:String:required,price:Number"`:

| File | Description |
|------|-------------|
| `models/Product.js` | Mongoose schema with validation and `toJSON` transform |
| `controllers/productController.js` | CRUD operations (`getAll`, `getById`, `create`, `update`, `remove`) with pagination and error handling |
| `routes/productRoutes.js` | Express router with RESTful endpoints |

### Generated Endpoints

Mount the generated router in your Express app:

```javascript
const express = require('express');
const productRoutes = require('./routes/productRoutes');

const app = express();
app.use(express.json());
app.use('/api/products', productRoutes);
```

| Method | Path | Controller | Description |
|--------|------|------------|-------------|
| `GET` | `/` | `getAll` | List documents with pagination (`?page=1&limit=10`, `page >= 1`, `1 <= limit <= 100`) |
| `GET` | `/:id` | `getById` | Fetch a single document by ID |
| `POST` | `/` | `create` | Create a new document (`201 Created`) |
| `PUT` | `/:id` | `update` | Update a document by ID with schema validators enabled |
| `DELETE` | `/:id` | `remove` | Delete a document by ID |

## Programmatic API

Works in both ESM (`import`) and CommonJS (`require`), with full TypeScript types. `generateModel` is pure (no disk or console access) and uses the bundled templates. `writeFiles` writes the result to disk.

ESM:

```javascript
import { generateModel, writeFiles } from 'express-mongo-scaffold';

const files = generateModel({
  name: 'Product',
  fields: 'name:String:required,price:Number', // or a FieldDefinition[]
  timestamps: true, // default
});
const results = await writeFiles(files, '.', { overwrite: false, dryRun: false });
console.log(results);
// [{ path: 'models/Product.js', status: 'created' }, ...]
```

CommonJS:

```javascript
const { generateModel, writeFiles, ScaffoldError } = require('express-mongo-scaffold');

(async () => {
  try {
    const files = generateModel({ name: 'Product', fields: 'name:String:required,price:Number' });
    console.log(await writeFiles(files, '.'));
  } catch (err) {
    if (err instanceof ScaffoldError) console.error(err.code, err.message);
    else throw err;
  }
})();
```

`writeFiles` is all-or-nothing: if a target file exists and neither `overwrite` nor `dryRun` is set, it throws `ScaffoldError` with code `FILE_EXISTS` and writes nothing. Result `path` values are joined with `outputDir` using the OS separator.

### Low-level rendering

`renderAll` renders your own EJS templates. Use it only if you need custom templates; `defaultTemplates` holds the bundled ones.

```javascript
import {
  renderAll,
  defaultTemplates,
  parseFieldsFlag,
  toPascalCase,
  toCamelCase,
  toRoutePath,
} from 'express-mongo-scaffold';

const modelName = toPascalCase('product');
const config = {
  modelName,
  varName: toCamelCase(modelName),
  routePath: toRoutePath(modelName),
  fields: parseFieldsFlag('name:String:required,price:Number'),
  timestamps: true,
};

const files = renderAll(defaultTemplates, config);
```

### Exported API

| Export | Description |
|--------|-------------|
| `generateModel({ name, fields, timestamps? })` | Generate the model, controller and router files; returns `GeneratedFile[]`. Throws `ScaffoldError` on invalid input |
| `writeFiles(files, outputDir, { overwrite?, dryRun? })` | Write files to disk; returns `Promise<WriteResult[]>`. Throws `ScaffoldError('FILE_EXISTS')` if a target exists and `overwrite`/`dryRun` is not set |
| `defaultTemplates` | The bundled EJS templates (`model`, `controller`, `routes`) |
| `ScaffoldError` | Error class with a `.code` of type `ScaffoldErrorCode` |
| `renderAll(templates, config)` | Render all three templates and return `GeneratedFile[]` |
| `renderTemplate(templateString, config)` | Render a single EJS template string |
| `parseFieldsFlag(flagValue)` | Parse a `--fields` flag string into `FieldDefinition[]` |
| `validateModelName(name)` | Validate a model name; returns `true` or an error string |
| `validateFieldName(name)` | Validate a field name; returns `true` or an error string |
| `validateRefName(name)` | Validate a `ref=` target name; returns `true` or an error string |
| `toPascalCase(str)` | Convert a string to `PascalCase` |
| `toCamelCase(str)` | Convert a string to `camelCase` |
| `pluralize(str)` | Naive English pluralization |
| `toRoutePath(modelName)` | Derive a lowercase plural route segment from a model name |

### Types

```typescript
type FieldType = 'String' | 'Number' | 'Boolean' | 'Date' | 'ObjectId';

interface FieldDefinition {
  name: string;
  type: FieldType;
  required: boolean;
  indexed: boolean;
  ref?: string; // ObjectId fields only
}

interface ModelConfig {
  modelName: string;
  varName: string; // camelCase of the PascalCase model name
  routePath: string;
  fields: FieldDefinition[];
  timestamps: boolean;
}

interface GeneratedFile {
  filePath: string;
  content: string;
}

interface GenerateModelInput {
  name: string;
  fields: string | FieldDefinition[];
  timestamps?: boolean; // default true
}

type WriteStatus = 'created' | 'overwritten' | 'exists' | 'dry-run';

interface WriteResult {
  path: string;
  status: WriteStatus;
}

type ScaffoldErrorCode =
  | 'INVALID_MODEL_NAME'
  | 'INVALID_FIELD'
  | 'INVALID_FIELD_TYPE'
  | 'UNKNOWN_MODIFIER'
  | 'FILE_EXISTS'
  | 'NO_FIELDS_NON_INTERACTIVE';
```

## Known limitations

- Output is CommonJS JavaScript only (no TypeScript or ESM output).
- No authentication, and no request-body validation beyond Mongoose schema validation.
- MongoDB with Mongoose only; Express only.
- Route paths use naive English pluralization (`pluralize`), so irregular nouns may need a manual rename.
- The generated code needs `express` and `mongoose` installed in the target app.
- Requires Node.js `>= 18`.

## Upgrading from 0.1.x

- Existing target files are no longer overwritten by default (0.1.x overwrote them with a warning). The CLI exits with `FILE_EXISTS` unless you pass `--force`; `writeFiles` requires `overwrite: true`.
- Unknown field modifiers are now errors (`UNKNOWN_MODIFIER`) instead of being silently ignored.
- `varName` is now the camelCase of the PascalCase model name in both the CLI and the library.

## Development

```bash
npm install
npm test
npm run test:coverage
npm run build
```

## License

[MIT](./LICENSE)
