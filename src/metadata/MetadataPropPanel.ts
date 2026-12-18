import type { Plugin, PropPanelSchema, Schema } from '@pdfme/common';
import { METADATA_INPUT_TYPES, METADATA_INPUT_WIDGET, METADATA_KEY_PATTERN } from '../constants';
import { MetadataInputWidget } from './MetadataInputWidget';
import type { MetadataInputConfig, PropPanelSchemaProps, SchemaWithMetadata } from './types';

type PropPanelSchemaSource = Plugin<Schema>['propPanel']['schema'];

/**
 * Adds extra inputs to the field settings of a pdfme plugin. The value of each input
 * is saved in the field's `metadata[key]`.
 */
export class MetadataPropPanel {
  private readonly namePatterns = new Map<string, RegExp>();

  public constructor(
    private readonly inputs: MetadataInputConfig[],
    private readonly widget: MetadataInputWidget = new MetadataInputWidget()
  ) {
    this.validate();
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
          [METADATA_INPUT_WIDGET]: this.widget.render.bind(this.widget),
        },
      },
    };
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
        },
      };
    }
    return properties;
  }

  private isShownFor(input: MetadataInputConfig, field: SchemaWithMetadata): boolean {
    const pattern = this.namePatterns.get(input.key);
    if (pattern && !pattern.test(field.name)) return false;
    return !input.showIf || input.showIf(field) === true;
  }

  private validate(): void {
    const keys = new Set<string>();
    for (const input of this.inputs) {
      if (typeof input.key !== 'string' || !METADATA_KEY_PATTERN.test(input.key)) {
        this.fail(`key "${input.key}" must be an identifier (letters, digits, _ or $; no dots)`);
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
      if (input.showIf !== undefined && typeof input.showIf !== 'function') {
        this.fail(`input "${input.key}" has a showIf that is not a function`);
      }
      if (input.namePattern !== undefined) {
        this.namePatterns.set(input.key, this.compile(input));
      }
    }
  }

  private compile(input: MetadataInputConfig): RegExp {
    try {
      return new RegExp(input.namePattern as string);
    } catch {
      return this.fail(`input "${input.key}" has an invalid namePattern "${input.namePattern}"`);
    }
  }

  private fail(message: string): never {
    throw new Error(`[pdfme-graphic-schema] ${message}`);
  }
}
