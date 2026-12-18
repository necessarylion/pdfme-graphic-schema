import type { Schema } from '@pdfme/common';
import type { MetadataInputConfig, SchemaWithMetadata } from './types';

/**
 * Reads the metadata of a field. Use it in the frontend and the backend. Give it the same
 * input config as `MetadataPropPanel`, so a missing value falls back to its `defaultValue`.
 */
export class FieldMetadata {
  private readonly defaults = new Map<string, unknown>();

  public constructor(inputs: Pick<MetadataInputConfig, 'key' | 'defaultValue'>[] = []) {
    for (const input of inputs) {
      if (input.defaultValue !== undefined) {
        this.defaults.set(input.key, input.defaultValue);
      }
    }
  }

  /** The value of `metadata[key]`. When it is not set, the `defaultValue` of the key, or `undefined`. */
  public get(schema: Schema, key: string): unknown {
    const value = (schema as SchemaWithMetadata).metadata?.[key];
    return value === undefined ? this.defaults.get(key) : value;
  }

  /** `true` only when the value (or its default) is exactly `true`. */
  public isTrue(schema: Schema, key: string): boolean {
    return this.get(schema, key) === true;
  }
}
