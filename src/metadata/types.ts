import type { PropPanel, PropPanelSchema, Schema } from '@pdfme/common';
import type { METADATA_INPUT_TYPES } from '../constants';

export type MetadataInputType = (typeof METADATA_INPUT_TYPES)[number];

export interface MetadataInputOption {
  label: string;
  value: string;
}

/** One extra input in the field settings. Its value is saved as `metadata[key]`. */
export interface MetadataInputConfig {
  key: string;
  type: MetadataInputType;
  label: string;
  /** Required for `select`. */
  options?: MetadataInputOption[];
  /**
   * CSS class names, added after the pdfme (antd) classes of the input: on the `<input>` of a
   * text input, the checkbox wrapper `<label>`, the switch `<button>` or the select container.
   */
  className?: string;
  /**
   * The value to use when the field has no value for `key`. The input shows it, and
   * `FieldMetadata` gives it. A boolean for checkbox and switch, a string for text, and one of
   * the option values for select. It is not written to the field until the designer changes the input.
   */
  defaultValue?: boolean | string;
  /**
   * Decides on which fields the input shows. It gets the full field schema (name, type,
   * position, width, height, content, metadata and all other properties). Return `true` to
   * show the input, `false` to hide it. Without it, the input shows on all fields.
   */
  showIf?: (field: SchemaWithMetadata) => boolean;
}

/** The part of the config that the widget needs. It is put on the prop-panel property. */
export type MetadataInputDefinition = Omit<MetadataInputConfig, 'showIf'>;

export interface SchemaMetadata {
  [key: string]: unknown;
}

export interface SchemaWithMetadata extends Schema {
  metadata?: SchemaMetadata;
}

/** The argument pdfme gives to a function `propPanel.schema`. */
export type PropPanelSchemaProps = Parameters<
  Exclude<PropPanel<Schema>['schema'], Record<string, PropPanelSchema>>
>[0];
