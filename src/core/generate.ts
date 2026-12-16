import { access, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ScaffoldError } from './errors.js';
import { toCamelCase, toPascalCase, toRoutePath } from './naming.js';
import { renderAll } from './renderer/templateRenderer.js';
import { defaultTemplates } from './templates.js';
import type { FieldDefinition, GeneratedFile, ModelConfig } from './types.js';
import { parseFieldsFlag, validateFieldName, validateModelName, validateRefName } from './validator.js';

const FIELD_TYPES: ReadonlySet<string> = new Set(['String', 'Number', 'Boolean', 'Date', 'ObjectId']);

export interface GenerateModelInput {
  name: string;
  fields: string | FieldDefinition[];
  /** Defaults to `true`. */
  timestamps?: boolean;
}

export type WriteStatus = 'created' | 'overwritten' | 'exists' | 'dry-run';

export interface WriteResult {
  path: string;
  status: WriteStatus;
}

function validateFields(fields: FieldDefinition[]): void {
  for (const field of fields) {
    const nameResult = validateFieldName(field.name);
    if (nameResult !== true) {
      throw new ScaffoldError('INVALID_FIELD', nameResult);
    }
    if (!FIELD_TYPES.has(field.type)) {
      throw new ScaffoldError('INVALID_FIELD_TYPE', `Invalid field type "${field.type}" for field "${field.name}"`);
    }
    if (field.ref !== undefined) {
      const refResult = validateRefName(field.ref);
      if (refResult !== true) {
        throw new ScaffoldError('INVALID_FIELD', refResult);
      }
    }
  }
}

/**
 * Generates the model, controller and routes files using the bundled templates.
 * Pure: performs no disk or console I/O.
 *
 * @param input - Model name, fields (flag string or definitions) and options.
 * @returns The generated files with paths relative to the output directory.
 * @throws {ScaffoldError} On an invalid model name or field definition.
 *
 * @example
 * const files = generateModel({ name: 'blog-post', fields: 'title:String:required' });
 * // files[0].filePath === 'models/BlogPost.js'
 */
export function generateModel(input: GenerateModelInput): GeneratedFile[] {
  const modelName = toPascalCase(input.name);
  const nameResult = validateModelName(modelName);
  if (nameResult !== true) {
    throw new ScaffoldError('INVALID_MODEL_NAME', nameResult);
  }

  const parsed = typeof input.fields === 'string' ? parseFieldsFlag(input.fields) : input.fields;
  validateFields(parsed);

  const seen = new Set<string>();
  const fields = parsed.filter((field) => {
    if (seen.has(field.name)) return false;
    seen.add(field.name);
    return true;
  });

  const config: ModelConfig = {
    modelName,
    varName: toCamelCase(modelName),
    routePath: toRoutePath(modelName),
    fields,
    timestamps: input.timestamps ?? true,
  };

  return renderAll(defaultTemplates, config);
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Writes generated files under `outputDir`. All-or-nothing: if any target
 * exists and neither `overwrite` nor `dryRun` is set, nothing is written.
 *
 * @param files - Files to write.
 * @param outputDir - Root directory for `file.filePath`.
 * @param opts - `overwrite` replaces existing files; `dryRun` writes nothing.
 * @returns Per-file results in input order.
 * @throws {ScaffoldError} `FILE_EXISTS` when a target exists and overwriting is not allowed.
 *
 * @example
 * await writeFiles(files, './src', { overwrite: false });
 */
export async function writeFiles(
  files: GeneratedFile[],
  outputDir: string,
  opts: { overwrite?: boolean; dryRun?: boolean } = {},
): Promise<WriteResult[]> {
  const { overwrite = false, dryRun = false } = opts;
  const targets = files.map((file) => join(outputDir, file.filePath));
  const existing = await Promise.all(targets.map(pathExists));

  if (!overwrite && !dryRun) {
    const idx = existing.indexOf(true);
    if (idx !== -1) {
      throw new ScaffoldError(
        'FILE_EXISTS',
        `File already exists: ${targets[idx]}. Use overwrite/--force to replace.`,
      );
    }
  }

  const results: WriteResult[] = [];
  for (const [i, file] of files.entries()) {
    const path = targets[i] as string;
    const exists = existing[i] as boolean;
    if (dryRun) {
      results.push({ path, status: exists && !overwrite ? 'exists' : 'dry-run' });
      continue;
    }
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, file.content, 'utf-8');
    results.push({ path, status: exists ? 'overwritten' : 'created' });
  }
  return results;
}
