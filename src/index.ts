// Types (must use `export type` due to verbatimModuleSyntax)
export type { FieldType, FieldDefinition, ModelConfig, GeneratedFile } from './core/types.js';
export type { GenerateModelInput, WriteResult, WriteStatus } from './core/generate.js';
export type { ScaffoldErrorCode } from './core/errors.js';

// Naming utilities
export { toPascalCase, toCamelCase, pluralize, toRoutePath } from './core/naming.js';

// Validation
export { validateModelName, validateFieldName, validateRefName, parseFieldsFlag } from './core/validator.js';

// Template rendering
export { renderTemplate, renderAll } from './core/renderer/templateRenderer.js';

// High-level API
export { generateModel, writeFiles } from './core/generate.js';
export { defaultTemplates } from './core/templates.js';
export { ScaffoldError } from './core/errors.js';
