import { describe, it, expect } from 'vitest';
import { generateModel } from '../../src/core/generate.js';
import { defaultTemplates } from '../../src/core/templates.js';
import { ScaffoldError } from '../../src/core/errors.js';
import type { FieldDefinition } from '../../src/core/types.js';

describe('defaultTemplates', () => {
  it.each(['model', 'controller', 'routes'] as const)(
    '%s is a non-empty EJS template string',
    (key) => {
      expect(defaultTemplates[key]).toBeTypeOf('string');
      expect(defaultTemplates[key]).toContain('<%=');
    },
  );
});

function byPath(files: { filePath: string; content: string }[], filePath: string) {
  return files.find((f) => f.filePath === filePath);
}

function catchError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return e;
  }
  throw new Error('expected function to throw');
}

describe('generateModel', () => {
  describe('inputs', () => {
    it('generates 3 files from a fields string', () => {
      const files = generateModel({ name: 'User', fields: 'name:String:required' });
      expect(files.map((f) => f.filePath).sort()).toEqual([
        'controllers/userController.js',
        'models/User.js',
        'routes/userRoutes.js',
      ]);
    });

    it('generates the same files from a FieldDefinition array', () => {
      const fields: FieldDefinition[] = [
        { name: 'name', type: 'String', required: true, indexed: false },
      ];
      const fromArray = generateModel({ name: 'User', fields });
      const fromString = generateModel({ name: 'User', fields: 'name:String:required' });
      expect(fromArray).toEqual(fromString);
    });
  });

  describe('name normalization', () => {
    it('normalizes blog-post to BlogPost with camelCase controller and routes files', () => {
      const files = generateModel({ name: 'blog-post', fields: 'title:String' });
      expect(files.map((f) => f.filePath).sort()).toEqual([
        'controllers/blogPostController.js',
        'models/BlogPost.js',
        'routes/blogPostRoutes.js',
      ]);
    });

    it('derives controller/routes names from the PascalCase model name (userProfile)', () => {
      const files = generateModel({ name: 'userProfile', fields: 'bio:String' });
      expect(byPath(files, 'models/UserProfile.js')).toBeDefined();
      expect(byPath(files, 'controllers/userProfileController.js')).toBeDefined();
      expect(byPath(files, 'routes/userProfileRoutes.js')).toBeDefined();
    });
  });

  describe('content', () => {
    it('emits required: true for required fields', () => {
      const files = generateModel({ name: 'User', fields: 'name:String:required' });
      expect(byPath(files, 'models/User.js')?.content).toContain('required: true');
    });

    it("emits ref: 'User' for ref modifiers", () => {
      const files = generateModel({ name: 'Post', fields: 'author:ObjectId:ref=User' });
      expect(byPath(files, 'models/Post.js')?.content).toContain("ref: 'User'");
    });

    it('emits timestamps: false when timestamps is false', () => {
      const files = generateModel({ name: 'Widget', fields: 'label:String', timestamps: false });
      expect(byPath(files, 'models/Widget.js')?.content).toContain('timestamps: false');
    });

    it('does not emit timestamps: false by default', () => {
      const files = generateModel({ name: 'Widget', fields: 'label:String' });
      expect(byPath(files, 'models/Widget.js')?.content).not.toContain('timestamps: false');
    });
  });

  describe('duplicate fields', () => {
    it('keeps the first definition of a duplicated field name', () => {
      const files = generateModel({ name: 'User', fields: 'name:String:required,name:Number' });
      const model = byPath(files, 'models/User.js')?.content ?? '';
      expect(model.match(/\bname:/g)).toHaveLength(1);
      expect(model).toContain('String');
      expect(model).not.toContain('Number');
    });
  });

  describe('errors', () => {
    it('rejects a reserved model name with INVALID_MODEL_NAME', () => {
      const err = catchError(() => generateModel({ name: 'string', fields: 'a:String' }));
      expect(err).toBeInstanceOf(ScaffoldError);
      expect(err).toMatchObject({ code: 'INVALID_MODEL_NAME', name: 'ScaffoldError' });
      expect((err as Error).message).toContain('reserved');
    });

    it('rejects a too-short model name with INVALID_MODEL_NAME', () => {
      expect(() => generateModel({ name: 'x', fields: 'a:String' })).toThrow(
        expect.objectContaining({ code: 'INVALID_MODEL_NAME' }),
      );
    });

    it('rejects an invalid field type in array input with INVALID_FIELD_TYPE', () => {
      const fields = [
        { name: 'a', type: 'Bogus', required: false, indexed: false },
      ] as unknown as FieldDefinition[];
      const err = catchError(() => generateModel({ name: 'User', fields }));
      expect(err).toBeInstanceOf(ScaffoldError);
      expect(err).toMatchObject({ code: 'INVALID_FIELD_TYPE' });
    });

    it('rejects an invalid field name in array input with INVALID_FIELD', () => {
      const fields: FieldDefinition[] = [
        { name: 'Bad-Name', type: 'String', required: false, indexed: false },
      ];
      expect(() => generateModel({ name: 'User', fields })).toThrow(
        expect.objectContaining({ code: 'INVALID_FIELD' }),
      );
    });

    it('rejects an invalid field name in a fields string with INVALID_FIELD', () => {
      expect(() => generateModel({ name: 'User', fields: 'Name:String' })).toThrow(
        expect.objectContaining({ code: 'INVALID_FIELD' }),
      );
    });

    it('rejects an unknown modifier with UNKNOWN_MODIFIER and a helpful message', () => {
      const err = catchError(() => generateModel({ name: 'User', fields: 'name:String:requierd' }));
      expect(err).toBeInstanceOf(ScaffoldError);
      expect(err).toMatchObject({ code: 'UNKNOWN_MODIFIER' });
      expect((err as Error).message).toBe(
        'Unknown modifier "requierd" for field "name". Allowed: required, indexed, ref=<Model>',
      );
    });
  });
});
