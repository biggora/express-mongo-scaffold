import { Command } from 'commander';
import { ScaffoldError } from '../../core/errors.js';
import { toCamelCase, toPascalCase, toRoutePath } from '../../core/naming.js';
import { generateModel, writeFiles } from '../../core/generate.js';
import type { FieldDefinition } from '../../core/types.js';
import { promptForFields } from '../prompts/fieldPrompt.js';

interface ModelOptions {
  fields?: string;
  outputDir: string;
  timestamps: boolean;
  dryRun?: boolean;
  force?: boolean;
  json?: boolean;
  interactive?: boolean;
}

const HELP_EXAMPLES = `
Examples:
  Interactive (prompts for each field):
    $ express-mongo-scaffold generate model User

  Non-interactive:
    $ express-mongo-scaffold generate model User --fields "name:String:required,email:String:indexed"

  Preview without writing files:
    $ express-mongo-scaffold generate model User --fields "name:String:required" --dry-run

  Machine-readable output (never prompts):
    $ express-mongo-scaffold generate model User --fields "name:String:required" --json

Existing files are never overwritten unless --force is given.

Exit codes:
  0  success
  1  error (invalid input, file already exists, no fields in a non-interactive terminal)
`;

async function resolveFields(options: ModelOptions): Promise<string | FieldDefinition[]> {
  if (options.fields) return options.fields;

  const interactive =
    process.stdin.isTTY && process.stdout.isTTY && options.interactive !== false && !options.json;
  if (interactive) {
    const fields = await promptForFields();
    if (fields.length === 0) {
      console.warn('Warning: No fields defined. Generating model with empty schema.');
    }
    return fields;
  }

  throw new ScaffoldError(
    'NO_FIELDS_NON_INTERACTIVE',
    'No --fields provided and no interactive terminal. Example: express-mongo-scaffold generate model User --fields "name:String:required,email:String:indexed"',
  );
}

export function registerGenerateCommand(program: Command): void {
  const generate = program
    .command('generate')
    .description('Generate scaffolding files');

  generate
    .command('model <name>')
    .description('Generate a Mongoose model, CRUD controller, and Express router')
    .option('--fields <fields>', 'Comma-separated field definitions (e.g. "name:String:required,age:Number")')
    .option('--output-dir <path>', 'Output directory', '.')
    .option('--no-timestamps', 'Disable timestamps (createdAt/updatedAt)')
    .option('--dry-run', 'Print the files that would be generated without writing them')
    .option('--force', 'Overwrite existing files')
    .option('--json', 'Print a single JSON document to stdout (never prompts)')
    .option('--no-interactive', 'Never prompt; fail if --fields is missing')
    .addHelpText('after', HELP_EXAMPLES)
    .action(async (name: string, options: ModelOptions) => {
      try {
        const fields = await resolveFields(options);
        const files = generateModel({ name, fields, timestamps: options.timestamps });
        const results = await writeFiles(files, options.outputDir, {
          overwrite: !!options.force,
          dryRun: !!options.dryRun,
        });

        const modelName = toPascalCase(name);
        const next = `app.use('/api/${toRoutePath(modelName)}', require('./routes/${toCamelCase(modelName)}Routes'));`;

        if (options.json) {
          const out = {
            model: modelName,
            dryRun: !!options.dryRun,
            files: results.map((r, i) => ({
              path: r.path,
              status: r.status,
              ...(options.dryRun ? { content: files[i]?.content } : {}),
            })),
            next,
          };
          console.log(JSON.stringify(out));
        } else if (options.dryRun) {
          console.log('Dry run — no files written.');
          for (const file of files) {
            console.log(`\n--- ${file.filePath} ---\n${file.content}`);
          }
        } else {
          console.log(`\nGenerated files for model "${modelName}":`);
          for (const result of results) {
            console.log(`  ✓ ${result.path}`);
          }
          console.log(`\nMount the router:\n  ${next}\n`);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'An unexpected error occurred';
        if (options.json) {
          const code = error instanceof ScaffoldError ? error.code : 'UNKNOWN';
          console.log(JSON.stringify({ error: { code, message } }));
        } else {
          console.error(`Error: ${message}`);
        }
        process.exitCode = 1;
      }
    });
}
