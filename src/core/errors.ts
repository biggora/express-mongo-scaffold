export type ScaffoldErrorCode =
  | 'INVALID_MODEL_NAME'
  | 'INVALID_FIELD'
  | 'INVALID_FIELD_TYPE'
  | 'UNKNOWN_MODIFIER'
  | 'FILE_EXISTS'
  | 'NO_FIELDS_NON_INTERACTIVE';

/**
 * Error thrown by the scaffold library, carrying a machine-readable code.
 *
 * @example
 * throw new ScaffoldError('INVALID_FIELD', 'Field name is required');
 */
export class ScaffoldError extends Error {
  constructor(public readonly code: ScaffoldErrorCode, message: string) {
    super(message);
    this.name = 'ScaffoldError';
  }
}
