import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile, writeFile, mkdir, access, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeFiles } from '../../src/core/generate.js';

const files = [
  { filePath: 'models/A.js', content: 'model' },
  { filePath: 'controllers/aController.js', content: 'controller' },
  { filePath: 'routes/aRoutes.js', content: 'routes' },
];

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'writefiles-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function exists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function preCreate(rel: string, content: string): Promise<string> {
  const p = join(dir, rel);
  await mkdir(join(p, '..'), { recursive: true });
  await writeFile(p, content, 'utf-8');
  return p;
}

describe('writeFiles', () => {
  it('creates all files, including nested directories', async () => {
    const results = await writeFiles(files, join(dir, 'deep', 'out'));
    expect(results.map((r) => r.status)).toEqual(['created', 'created', 'created']);
    expect(await readFile(join(dir, 'deep', 'out', 'models', 'A.js'), 'utf-8')).toBe('model');
    expect(await readFile(join(dir, 'deep', 'out', 'routes', 'aRoutes.js'), 'utf-8')).toBe('routes');
  });

  it('rejects with FILE_EXISTS on a second call without overwrite and leaves files unchanged', async () => {
    await writeFiles(files, dir);
    const changed = files.map((f) => ({ ...f, content: 'changed' }));
    await expect(writeFiles(changed, dir)).rejects.toMatchObject({ code: 'FILE_EXISTS' });
    expect(await readFile(join(dir, 'models', 'A.js'), 'utf-8')).toBe('model');
  });

  it('is all-or-nothing: one existing target prevents writing the others', async () => {
    const existing = await preCreate('routes/aRoutes.js', 'original');
    await expect(writeFiles(files, dir)).rejects.toMatchObject({ code: 'FILE_EXISTS' });
    expect(await readFile(existing, 'utf-8')).toBe('original');
    expect(await exists(join(dir, 'models', 'A.js'))).toBe(false);
    expect(await exists(join(dir, 'controllers', 'aController.js'))).toBe(false);
  });

  it('overwrite: true replaces existing content with status overwritten', async () => {
    const existing = await preCreate('models/A.js', 'original');
    const results = await writeFiles(files, dir, { overwrite: true });
    expect(results.map((r) => r.status)).toEqual(['overwritten', 'created', 'created']);
    expect(await readFile(existing, 'utf-8')).toBe('model');
  });

  it('dryRun reports dry-run and writes nothing', async () => {
    const results = await writeFiles(files, dir, { dryRun: true });
    expect(results.map((r) => r.status)).toEqual(['dry-run', 'dry-run', 'dry-run']);
    expect(await readdir(dir)).toEqual([]);
  });

  it('dryRun with an existing file and no overwrite reports exists and leaves it untouched', async () => {
    const existing = await preCreate('models/A.js', 'original');
    const results = await writeFiles(files, dir, { dryRun: true });
    expect(results.map((r) => r.status)).toEqual(['exists', 'dry-run', 'dry-run']);
    expect(await readFile(existing, 'utf-8')).toBe('original');
    expect(await exists(join(dir, 'routes'))).toBe(false);
  });
});
