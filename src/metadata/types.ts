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
  /** CSS class names for the switch, checkbox, text input or select. */
  className?: string;
  /**
   * RegExp source, or a list of them. When set, the input shows only on fields whose name
   * matches the pattern (or any pattern of the list).
   */
  namePattern?: string | string[];
  /**
   * Called with the field. Return `true` to show the input on that field, `false` to hide it.
   * When `namePattern` is set too, the input shows only when both allow it.
   */
  showIf?: (field: SchemaWithMetadata) => boolean;
}

/** The part of the config that the widget needs. It is put on the prop-panel property. */
export type MetadataInputDefinition = Omit<MetadataInputConfig, 'namePattern' | 'showIf'>;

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
