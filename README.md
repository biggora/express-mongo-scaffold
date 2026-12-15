# express-mongo-scaffold

[![CI](https://github.com/biggora/express-mongo-scaffold/actions/workflows/ci.yml/badge.svg)](https://github.com/biggora/express-mongo-scaffold/actions/workflows/ci.yml)
[![NPM version](https://badge.fury.io/js/express-mongo-scaffold.svg)](http://badge.fury.io/js/express-mongo-scaffold)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

CLI generator for Express.js + MongoDB REST API boilerplate. Generate Mongoose schemas, CRUD controllers with pagination, and Express routers in seconds.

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

Works in both ESM (`import`) and CommonJS (`require`), with full TypeScript types.

```javascript
import {
  renderAll,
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

const files = renderAll(
  {
    model: '// EJS model template for <%= config.modelName %>',
    controller: '// EJS controller template for <%= config.varName %>',
    routes: '// EJS routes template for /<%= config.routePath %>',
  },
  config,
);
```

### Exported API

| Export | Description |
|--------|-------------|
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
  varName: string;
  routePath: string;
  fields: FieldDefinition[];
  timestamps: boolean;
}

interface GeneratedFile {
  filePath: string;
  content: string;
}
```

## Development

```bash
npm install
npm test
npm run test:coverage
npm run build
```

## License

[MIT](./LICENSE)
