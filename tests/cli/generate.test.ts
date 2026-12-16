import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync, execSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..', '..');
const tmpDir = join(projectRoot, 'tests', 'cli', '.tmp-generate');

function cli(args: string[], outDir: string): string {
  return execFileSync(
    process.execPath,
    ['dist/cli/index.js', ...args, '--output-dir', outDir],
    { encoding: 'utf-8', cwd: projectRoot, stdio: 'pipe' },
  );
}

beforeAll(() => {
  execSync('npm run build', {
    encoding: 'utf-8',
    cwd: projectRoot,
    stdio: 'pipe',
  });
  mkdirSync(tmpDir, { recursive: true });
});

afterAll(() => {
  rmSync(tmpDir, { recursive: true, force: true });
});

describe('CLI: generate model', () => {
  describe('generates 3 files with --fields flag', () => {
    const outDir = join(tmpDir, 'user-basic');

    beforeAll(() => {
      mkdirSync(outDir, { recursive: true });
      cli(
        ['generate', 'model', 'User', '--fields', 'name:String:required,email:String:required:indexed'],
        outDir,
      );
    });

    it('creates models/User.js', () => {
      expect(existsSync(join(outDir, 'models', 'User.js'))).toBe(true);
    });

    it('creates controllers/userController.js', () => {
      expect(existsSync(join(outDir, 'controllers', 'userController.js'))).toBe(true);
    });

    it('creates routes/userRoutes.js', () => {
      expect(existsSync(join(outDir, 'routes', 'userRoutes.js'))).toBe(true);
    });

    it('all 3 generated files are non-empty', () => {
      const model = readFileSync(join(outDir, 'models', 'User.js'), 'utf-8');
      const controller = readFileSync(join(outDir, 'controllers', 'userController.js'), 'utf-8');
      const routes = readFileSync(join(outDir, 'routes', 'userRoutes.js'), 'utf-8');
      expect(model.length).toBeGreaterThan(0);
      expect(controller.length).toBeGreaterThan(0);
      expect(routes.length).toBeGreaterThan(0);
    });
  });

  describe('generated model file is valid', () => {
    const outDir = join(tmpDir, 'user-model');

    beforeAll(() => {
      mkdirSync(outDir, { recursive: true });
      cli(
        ['generate', 'model', 'User', '--fields', 'name:String:required,email:String:required:indexed'],
        outDir,
      );
    });

    it('contains mongoose.Schema', () => {
      const content = readFileSync(join(outDir, 'models', 'User.js'), 'utf-8');
      expect(content).toContain('mongoose.Schema');
    });

    it("contains mongoose.model('User'", () => {
      const content = readFileSync(join(outDir, 'models', 'User.js'), 'utf-8');
      expect(content).toContain("mongoose.model('User'");
    });

    it('marks required fields with required: true', () => {
      const content = readFileSync(join(outDir, 'models', 'User.js'), 'utf-8');
      expect(content).toContain('required: true');
    });

    it('marks indexed fields with index: true', () => {
      const content = readFileSync(join(outDir, 'models', 'User.js'), 'utf-8');
      expect(content).toContain('index: true');
    });
  });

  describe('generated controller file is valid', () => {
    const outDir = join(tmpDir, 'user-controller');

    beforeAll(() => {
      mkdirSync(outDir, { recursive: true });
      cli(['generate', 'model', 'User', '--fields', 'name:String:required'], outDir);
    });

    it('contains all 5 CRUD function names', () => {
      const content = readFileSync(join(outDir, 'controllers', 'userController.js'), 'utf-8');
      expect(content).toContain('getAll');
      expect(content).toContain('getById');
      expect(content).toContain('create');
      expect(content).toContain('update');
      expect(content).toContain('remove');
    });

    it('uses Promise.all', () => {
      const content = readFileSync(join(outDir, 'controllers', 'userController.js'), 'utf-8');
      expect(content).toContain('Promise.all');
    });

    it('uses .lean()', () => {
      const content = readFileSync(join(outDir, 'controllers', 'userController.js'), 'utf-8');
      expect(content).toContain('.lean()');
    });
  });

  describe('generated routes file is valid', () => {
    const outDir = join(tmpDir, 'user-routes');

    beforeAll(() => {
      mkdirSync(outDir, { recursive: true });
      cli(['generate', 'model', 'User', '--fields', 'name:String:required'], outDir);
    });

    it('creates an express.Router()', () => {
      const content = readFileSync(join(outDir, 'routes', 'userRoutes.js'), 'utf-8');
      expect(content).toContain('express.Router()');
    });

    it('registers a GET route', () => {
      const content = readFileSync(join(outDir, 'routes', 'userRoutes.js'), 'utf-8');
      expect(content).toContain('router.get');
    });

    it('registers a POST route', () => {
      const content = readFileSync(join(outDir, 'routes', 'userRoutes.js'), 'utf-8');
      expect(content).toContain('router.post');
    });

    it('registers a PUT route', () => {
      const content = readFileSync(join(outDir, 'routes', 'userRoutes.js'), 'utf-8');
      expect(content).toContain('router.put');
    });

    it('registers a DELETE route', () => {
      const content = readFileSync(join(outDir, 'routes', 'userRoutes.js'), 'utf-8');
      expect(content).toContain('router.delete');
    });
  });

  describe('--no-timestamps flag', () => {
    const outDir = join(tmpDir, 'no-timestamps');

    beforeAll(() => {
      mkdirSync(outDir, { recursive: true });
      cli(
        ['generate', 'model', 'Widget', '--fields', 'label:String:required', '--no-timestamps'],
        outDir,
      );
    });

    it('sets timestamps: false in the model', () => {
      const content = readFileSync(join(outDir, 'models', 'Widget.js'), 'utf-8');
      expect(content).toContain('timestamps: false');
    });
  });

  describe('--output-dir flag', () => {
    const customDir = join(tmpDir, 'custom-output');

    beforeAll(() => {
      mkdirSync(customDir, { recursive: true });
      cli(['generate', 'model', 'Tag', '--fields', 'label:String:required'], customDir);
    });

    it('writes model file to the specified output directory', () => {
      expect(existsSync(join(customDir, 'models', 'Tag.js'))).toBe(true);
    });

    it('writes controller file to the specified output directory', () => {
      expect(existsSync(join(customDir, 'controllers', 'tagController.js'))).toBe(true);
    });

    it('writes routes file to the specified output directory', () => {
      expect(existsSync(join(customDir, 'routes', 'tagRoutes.js'))).toBe(true);
    });
  });

  describe('error cases', () => {
    it('exits with non-zero code for an invalid model name', () => {
      let threw = false;
      try {
        execFileSync(
          process.execPath,
          ['dist/cli/index.js', 'generate', 'model', '123bad', '--fields', 'name:String'],
          { encoding: 'utf-8', cwd: projectRoot, stdio: 'pipe' },
        );
      } catch {
        threw = true;
      }
      expect(threw).toBe(true);
    });

    it('exits with non-zero code for an invalid field type', () => {
      let threw = false;
      try {
        execFileSync(
          process.execPath,
          [
            'dist/cli/index.js',
            'generate',
            'model',
            'Valid',
            '--fields',
            'name:InvalidType',
            '--output-dir',
            join(tmpDir, 'invalid-type'),
          ],
          { encoding: 'utf-8', cwd: projectRoot, stdio: 'pipe' },
        );
      } catch {
        threw = true;
      }
      expect(threw).toBe(true);
    });
  });
});

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the built CLI with stdin that is not a TTY. */
function run(args: string[]): CliResult {
  const r = spawnSync(process.execPath, ['dist/cli/index.js', ...args], {
    encoding: 'utf-8',
    cwd: projectRoot,
    input: '',
    timeout: 5000,
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

const productFields = ['--fields', 'name:String:required'];

describe('CLI: generate model flags', () => {
  describe('--dry-run', () => {
    const outDir = join(tmpDir, 'dry-run');

    it('prints "Dry run" and writes nothing', () => {
      mkdirSync(outDir, { recursive: true });
      const r = run(['generate', 'model', 'Product', ...productFields, '--dry-run', '--output-dir', outDir]);
      expect(r.status).toBe(0);
      expect(r.stdout).toContain('Dry run');
      expect(readdirSync(outDir)).toEqual([]);
    });
  });

  describe('--json', () => {
    it('success prints 3 files with status created', () => {
      const outDir = join(tmpDir, 'json-ok');
      mkdirSync(outDir, { recursive: true });
      const r = run(['generate', 'model', 'Product', ...productFields, '--json', '--output-dir', outDir]);
      expect(r.status).toBe(0);
      const doc = JSON.parse(r.stdout);
      expect(doc.model).toBe('Product');
      expect(doc.dryRun).toBe(false);
      expect(doc.files).toHaveLength(3);
      for (const f of doc.files) expect(f.status).toBe('created');
      expect(existsSync(join(outDir, 'models', 'Product.js'))).toBe(true);
    });

    it('--dry-run includes content strings and writes nothing', () => {
      const outDir = join(tmpDir, 'json-dry');
      mkdirSync(outDir, { recursive: true });
      const r = run(['generate', 'model', 'Product', ...productFields, '--json', '--dry-run', '--output-dir', outDir]);
      expect(r.status).toBe(0);
      const doc = JSON.parse(r.stdout);
      expect(doc.dryRun).toBe(true);
      expect(doc.files).toHaveLength(3);
      for (const f of doc.files) {
        expect(f.status).toBe('dry-run');
        expect(typeof f.content).toBe('string');
        expect(f.content.length).toBeGreaterThan(0);
      }
      expect(readdirSync(outDir)).toEqual([]);
    });

    it('unknown modifier exits 1 with UNKNOWN_MODIFIER in the JSON error', () => {
      const outDir = join(tmpDir, 'json-modifier');
      const r = run(['generate', 'model', 'Product', '--fields', 'name:String:requierd', '--json', '--output-dir', outDir]);
      expect(r.status).toBe(1);
      expect(JSON.parse(r.stdout).error.code).toBe('UNKNOWN_MODIFIER');
    });
  });

  describe('existing files', () => {
    it('fails without --force, mentions "already exists", and leaves content untouched', () => {
      const outDir = join(tmpDir, 'exists-no-force');
      mkdirSync(join(outDir, 'models'), { recursive: true });
      const modelPath = join(outDir, 'models', 'Product.js');
      writeFileSync(modelPath, 'ORIGINAL');
      const r = run(['generate', 'model', 'Product', ...productFields, '--output-dir', outDir]);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('already exists');
      expect(readFileSync(modelPath, 'utf-8')).toBe('ORIGINAL');
    });

    it('--force overwrites and reports overwritten in JSON', () => {
      const outDir = join(tmpDir, 'exists-force');
      mkdirSync(join(outDir, 'models'), { recursive: true });
      const modelPath = join(outDir, 'models', 'Product.js');
      writeFileSync(modelPath, 'ORIGINAL');
      const r = run(['generate', 'model', 'Product', ...productFields, '--force', '--json', '--output-dir', outDir]);
      expect(r.status).toBe(0);
      const doc = JSON.parse(r.stdout);
      expect(doc.files.filter((f: { status: string }) => f.status === 'overwritten')).toHaveLength(1);
      expect(readFileSync(modelPath, 'utf-8')).toContain('mongoose.Schema');
    });
  });

  describe('missing --fields without a TTY', () => {
    it('exits 1 with a "No --fields provided" message on stderr', () => {
      const outDir = join(tmpDir, 'no-fields');
      const r = run(['generate', 'model', 'Product', '--output-dir', outDir]);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('No --fields provided');
    });

    it('with --json reports NO_FIELDS_NON_INTERACTIVE', () => {
      const outDir = join(tmpDir, 'no-fields-json');
      const r = run(['generate', 'model', 'Product', '--json', '--output-dir', outDir]);
      expect(r.status).toBe(1);
      expect(JSON.parse(r.stdout).error.code).toBe('NO_FIELDS_NON_INTERACTIVE');
    });
  });

  describe('--version', () => {
    it('prints the package.json version', () => {
      const pkg = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf-8'));
      const r = run(['--version']);
      expect(r.status).toBe(0);
      expect(r.stdout.trim()).toBe(pkg.version);
    });
  });

  describe('human output', () => {
    it('shows the app.use mount line for the model', () => {
      const outDir = join(tmpDir, 'human-mount');
      mkdirSync(outDir, { recursive: true });
      const r = run(['generate', 'model', 'Product', ...productFields, '--output-dir', outDir]);
      expect(r.status).toBe(0);
      expect(r.stdout).toContain("app.use('/api/products', require('./routes/productRoutes'));");
    });
  });

  describe('--help', () => {
    it('lists --dry-run, --force and --json for generate model', () => {
      const r = run(['generate', 'model', '--help']);
      expect(r.status).toBe(0);
      expect(r.stdout).toContain('--dry-run');
      expect(r.stdout).toContain('--force');
      expect(r.stdout).toContain('--json');
    });
  });
});
