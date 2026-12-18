import type { Schema } from '@pdfme/common';
import type { SchemaWithMetadata } from './types';

/** Reads the metadata of a field. Use it in the frontend and the backend. */
export class FieldMetadata {
  /** The value of `metadata[key]`, or `undefined` when it is not set. */
  public get(schema: Schema, key: string): unknown {
    return (schema as SchemaWithMetadata).metadata?.[key];
  }

  /** `true` only when `metadata[key]` is exactly `true`. Missing or `false` gives `false`. */
  public isTrue(schema: Schema, key: string): boolean {
    return this.get(schema, key) === true;
  }
}
