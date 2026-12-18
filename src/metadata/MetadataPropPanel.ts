import type { Plugin, PropPanelSchema, Schema } from '@pdfme/common';
import { METADATA_INPUT_TYPES, METADATA_INPUT_WIDGET, METADATA_KEY_PATTERN } from '../constants';
import { FieldMetadata } from './FieldMetadata';
import { MetadataInputWidget } from './MetadataInputWidget';
import type { MetadataInputConfig, PropPanelSchemaProps, SchemaWithMetadata } from './types';

type PropPanelSchemaSource = Plugin<Schema>['propPanel']['schema'];

/** Names that every object already has, so they cannot hold a value of their own. */
const RESERVED_KEYS = new Set(Object.getOwnPropertyNames(Object.prototype));

/**
 * Adds extra inputs to the field settings of a pdfme plugin. The value of each input
 * is saved in the field's `metadata[key]`.
 */
export class MetadataPropPanel {
  /** Reads field metadata with the `defaultValue` of each input in this config. */
  public readonly fieldMetadata: FieldMetadata;

  public constructor(
    private readonly inputs: MetadataInputConfig[],
    private readonly widget?: MetadataInputWidget
  ) {
    this.validate();
    this.fieldMetadata = new FieldMetadata(inputs);
    this.widget = widget ?? new MetadataInputWidget(this.fieldMetadata);
  }

  /** A copy of the plugin with the metadata inputs. `pdf`, `ui`, `icon` and `defaultSchema` stay the same. */
  public extend<T extends Schema>(plugin: Plugin<T>): Plugin<T> {
    return {
      ...plugin,
      propPanel: {
        ...plugin.propPanel,
        schema: this.buildSchema.bind(this, plugin.propPanel.schema),
        widgets: {
          ...plugin.propPanel.widgets,
          [METADATA_INPUT_WIDGET]: this.renderWidget.bind(this),
        },
      },
    };
  }

  private renderWidget(props: Parameters<MetadataInputWidget['render']>[0]): void {
    const key = (props.schema?.metadataInput as { key?: string } | undefined)?.key;
    const input = this.inputs.find((entry) => entry.key === key);
    (this.widget as MetadataInputWidget).render(props, input && this.isShownFor.bind(this, input));
  }

  private buildSchema(
    base: PropPanelSchemaSource,
    props: PropPanelSchemaProps
  ): Record<string, PropPanelSchema> {
    const properties = { ...(typeof base === 'function' ? base(props) : base) };
    for (const input of this.inputs) {
      if (!this.isShownFor(input, props.activeSchema as SchemaWithMetadata)) continue;
      properties[`${METADATA_INPUT_WIDGET}_${input.key}`] = {
        type: 'void',
        widget: METADATA_INPUT_WIDGET,
        span: 24,
        metadataInput: {
          key: input.key,
          type: input.type,
          label: input.label,
          options: input.options,
          className: input.className,
          defaultValue: input.defaultValue,
        },
      };
    }
    return properties;
  }

  private isShownFor(input: MetadataInputConfig, field: SchemaWithMetadata): boolean {
    return !input.showIf || input.showIf(field) === true;
  }

  private validate(): void {
    const keys = new Set<string>();
    for (const input of this.inputs) {
      if (typeof input.key !== 'string' || !METADATA_KEY_PATTERN.test(input.key)) {
        this.fail(`key "${input.key}" must be an identifier (letters, digits, _ or $; no dots)`);
      }
      if (RESERVED_KEYS.has(input.key)) {
        this.fail(`key "${input.key}" is a reserved name`);
      }
      if (keys.has(input.key)) {
        this.fail(`key "${input.key}" is used more than once`);
      }
      keys.add(input.key);
      if (!(METADATA_INPUT_TYPES as readonly string[]).includes(input.type)) {
        this.fail(`input "${input.key}" has an unknown type "${input.type}"`);
      }
      if (input.type === 'select' && !input.options?.length) {
        this.fail(`select input "${input.key}" needs options`);
      }
      if (input.className !== undefined && typeof input.className !== 'string') {
        this.fail(`input "${input.key}" has a className that is not a string`);
      }
      if (input.showIf !== undefined && typeof input.showIf !== 'function') {
        this.fail(`input "${input.key}" has a showIf that is not a function`);
      }
      if (input.defaultValue !== undefined && !this.defaultFits(input)) {
        this.fail(`input "${input.key}" has a defaultValue that does not fit its type "${input.type}"`);
      }
    }
  }

  private defaultFits(input: MetadataInputConfig): boolean {
    if (input.type === 'checkbox' || input.type === 'switch') {
      return typeof input.defaultValue === 'boolean';
    }
    if (input.type === 'select') {
      return (input.options ?? []).some(this.isOptionValue.bind(this, input.defaultValue));
    }
    return typeof input.defaultValue === 'string';
  }

  private isOptionValue(value: unknown, option: { value: string }): boolean {
    return option.value === value;
  }

  private fail(message: string): never {
    throw new Error(`[pdfme-graphic-schema] ${message}`);
  }
}
