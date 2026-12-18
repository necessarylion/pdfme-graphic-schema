// checkTemplate does not use pdf-lib (only link annotations do), and pdf-lib pulls in
// more ES-module-only packages. A stub keeps the Jest setup small.
jest.mock('@pdfme/pdf-lib', () => ({}));

import { BLANK_PDF, checkTemplate } from '@pdfme/common';
import type { Plugin, PropPanelWidgetProps, Schema } from '@pdfme/common';
import { METADATA_INPUT_WIDGET } from '../constants';
import { FieldMetadata } from '../metadata/FieldMetadata';
import { MetadataInputWidget } from '../metadata/MetadataInputWidget';
import { MetadataPropPanel } from '../metadata/MetadataPropPanel';
import type { MetadataInputConfig, PropPanelSchemaProps } from '../metadata/types';

// Minimal DOM stand-in: the package has no jsdom.
class FakeElement {
  public children: FakeElement[] = [];
  public style: Record<string, string> = {};
  public attributes: Record<string, string> = {};
  public listeners: Record<string, EventListenerObject> = {};
  public textContent = '';
  public value = '';
  public checked = false;
  public type = '';
  public className = '';

  public constructor(public readonly tagName: string) {}

  public appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    return child;
  }

  public setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }

  public addEventListener(type: string, listener: EventListenerObject): void {
    this.listeners[type] = listener;
  }

  public fire(type: string): void {
    this.listeners[type].handleEvent({ target: this } as unknown as Event);
  }
}

class FakeDocument {
  public createElement(tagName: string): FakeElement {
    return new FakeElement(tagName);
  }
}

const noop = jest.fn();
const stubPlugin: Plugin<Schema> = {
  pdf: noop,
  ui: noop,
  icon: '<svg/>',
  propPanel: {
    schema: { color: { title: 'Color', type: 'string' } },
    defaultSchema: {
      name: '',
      type: 'stub',
      content: '',
      position: { x: 0, y: 0 },
      width: 10,
      height: 10,
    },
  },
};

const LOCKED = 'locked';

const lockedInput: MetadataInputConfig = {
  key: LOCKED,
  type: 'checkbox',
  label: 'Locked',
  showIf: (field) => field.name.startsWith('logo'),
};

function schemaProps(name: string): PropPanelSchemaProps {
  return {
    activeSchema: { ...stubPlugin.propPanel.defaultSchema, id: 'field-1', name },
  } as unknown as PropPanelSchemaProps;
}

function buildSchema(plugin: Plugin<Schema>, name: string) {
  const schema = plugin.propPanel.schema;
  if (typeof schema !== 'function') throw new Error('schema must be a function');
  return schema(schemaProps(name));
}

function renderWidget(
  metadataInput: object,
  metadata?: Record<string, unknown>
): { root: FakeElement; changeSchemas: jest.Mock } {
  const root = new FakeElement('div');
  (root as unknown as { ownerDocument: FakeDocument }).ownerDocument = new FakeDocument();
  const changeSchemas = jest.fn();
  new MetadataInputWidget().render({
    rootElement: root,
    schema: { type: 'void', metadataInput },
    activeSchema: { ...stubPlugin.propPanel.defaultSchema, id: 'field-1', metadata },
    changeSchemas,
  } as unknown as PropPanelWidgetProps);
  return { root, changeSchemas };
}

describe('MetadataPropPanel validation', () => {
  it.each([
    [[{ key: 'a.b', type: 'text', label: 'x' }], /identifier/],
    [[{ key: '1a', type: 'text', label: 'x' }], /identifier/],
    [[{ key: '', type: 'text', label: 'x' }], /identifier/],
    [
      [
        { key: 'a', type: 'text', label: 'x' },
        { key: 'a', type: 'switch', label: 'y' },
      ],
      /more than once/,
    ],
    [[{ key: 'a', type: 'radio', label: 'x' }], /unknown type/],
    [[{ key: 'a', type: 'select', label: 'x' }], /needs options/],
    [[{ key: 'a', type: 'select', label: 'x', options: [] }], /needs options/],
    [[{ key: 'a', type: 'text', label: 'x', showIf: true }], /showIf that is not a function/],
    [[{ key: 'a', type: 'text', label: 'x', className: 1 }], /className that is not a string/],
  ])('rejects %j', (inputs, message) => {
    expect(() => new MetadataPropPanel(inputs as MetadataInputConfig[])).toThrow(message);
  });

  it('accepts a valid config', () => {
    expect(() => new MetadataPropPanel([lockedInput])).not.toThrow();
  });
});

describe('MetadataPropPanel.extend', () => {
  const extended = new MetadataPropPanel([
    lockedInput,
    { key: 'note', type: 'text', label: 'Note' },
  ]).extend(stubPlugin);

  it('keeps pdf, ui, icon and defaultSchema', () => {
    expect(extended.pdf).toBe(stubPlugin.pdf);
    expect(extended.ui).toBe(stubPlugin.ui);
    expect(extended.icon).toBe(stubPlugin.icon);
    expect(extended.propPanel.defaultSchema).toBe(stubPlugin.propPanel.defaultSchema);
  });

  it('registers the widget', () => {
    expect(typeof extended.propPanel.widgets?.[METADATA_INPUT_WIDGET]).toBe('function');
  });

  it('shows a showIf input only on fields it allows', () => {
    const logo = buildSchema(extended, 'logo');
    expect(logo.color).toEqual({ title: 'Color', type: 'string' });
    expect(logo[`${METADATA_INPUT_WIDGET}_${LOCKED}`]).toEqual({
      type: 'void',
      widget: METADATA_INPUT_WIDGET,
      span: 24,
      metadataInput: {
        key: LOCKED,
        type: 'checkbox',
        label: 'Locked',
        options: undefined,
      },
    });
    expect(logo[`${METADATA_INPUT_WIDGET}_note`]).toBeDefined();

    const other = buildSchema(extended, 'headline');
    expect(other[`${METADATA_INPUT_WIDGET}_${LOCKED}`]).toBeUndefined();
    expect(other[`${METADATA_INPUT_WIDGET}_note`]).toBeDefined();
  });

  it('shows a showIf input only when the callback returns true', () => {
    const showIf = jest.fn((field: Schema) => field.type === 'stub' && field.width > 20);
    const plugin = new MetadataPropPanel([{ key: 'locked', type: 'checkbox', label: 'Locked', showIf }]).extend(stubPlugin);
    const key = `${METADATA_INPUT_WIDGET}_locked`;
    const props = (width: number) =>
      ({ activeSchema: { ...stubPlugin.propPanel.defaultSchema, name: 'photo', width } }) as unknown as PropPanelSchemaProps;
    const schema = plugin.propPanel.schema as (props: PropPanelSchemaProps) => Record<string, unknown>;

    expect(schema(props(40))[key]).toBeDefined();
    expect(showIf).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'photo', width: 40 }));
    expect(schema(props(10))[key]).toBeUndefined();
  });

  it('gives showIf the full field schema', () => {
    const showIf = jest.fn(() => true);
    const plugin = new MetadataPropPanel([{ key: 'locked', type: 'checkbox', label: 'Locked', showIf }]).extend(stubPlugin);
    const field = {
      ...stubPlugin.propPanel.defaultSchema,
      id: 'field-1',
      name: 'photo',
      opacity: 0.5,
      metadata: { locked: true, other: 'x' },
    };
    const schema = plugin.propPanel.schema as (props: PropPanelSchemaProps) => Record<string, unknown>;
    schema({ activeSchema: field } as unknown as PropPanelSchemaProps);
    expect(showIf).toHaveBeenCalledWith(field);
  });

  it('hides the input when showIf returns something other than true', () => {
    const showIf = (() => 'yes') as unknown as () => boolean;
    const plugin = new MetadataPropPanel([{ key: 'locked', type: 'checkbox', label: 'Locked', showIf }]).extend(stubPlugin);
    expect(buildSchema(plugin, 'logo')[`${METADATA_INPUT_WIDGET}_locked`]).toBeUndefined();
  });

  it('keeps a function propPanel.schema of the base plugin', () => {
    const base = { ...stubPlugin, propPanel: { ...stubPlugin.propPanel, schema: jest.fn(() => ({ size: { type: 'number' } })) } };
    const schema = buildSchema(new MetadataPropPanel([lockedInput]).extend(base), 'logo');
    expect(base.propPanel.schema).toHaveBeenCalled();
    expect(Object.keys(schema)).toEqual(['size', `${METADATA_INPUT_WIDGET}_${LOCKED}`]);
  });
});

describe('MetadataInputWidget', () => {
  it('commits a checkbox as metadata.<key>', () => {
    const { root, changeSchemas } = renderWidget(
      { key: LOCKED, type: 'checkbox', label: 'Locked' },
      { other: 'x' }
    );
    const [checkbox, text] = root.children[0].children;
    expect(checkbox.type).toBe('checkbox');
    expect(checkbox.checked).toBe(false);
    expect(text.textContent).toBe('Locked');

    checkbox.checked = true;
    checkbox.fire('change');
    expect(changeSchemas).toHaveBeenCalledWith([
      { key: 'metadata.locked', value: true, schemaId: 'field-1' },
    ]);
  });

  it('puts className on the control', () => {
    const plugin = new MetadataPropPanel([
      { key: 'note', type: 'text', label: 'Note', className: 'my-input wide' },
    ]).extend(stubPlugin);
    const property = buildSchema(plugin, 'logo')[`${METADATA_INPUT_WIDGET}_note`] as { metadataInput: object };
    const { root } = renderWidget(property.metadataInput);
    const [, control] = root.children[0].children;
    expect(control.className).toBe('my-input wide');

    const plain = renderWidget({ key: 'on', type: 'switch', label: 'On' });
    expect(plain.root.children[0].children[0].className).toBe('');
  });

  it('draws a switch with the saved value', () => {
    const { root } = renderWidget({ key: 'on', type: 'switch', label: 'On' }, { on: true });
    const [control] = root.children[0].children;
    expect(control.checked).toBe(true);
    expect(control.attributes.role).toBe('switch');
  });

  it('commits a text value', () => {
    const { root, changeSchemas } = renderWidget({ key: 'note', type: 'text', label: 'Note' }, { note: 'old' });
    const [, control] = root.children[0].children;
    expect(control.value).toBe('old');
    control.value = 'new';
    control.fire('change');
    expect(changeSchemas).toHaveBeenCalledWith([{ key: 'metadata.note', value: 'new', schemaId: 'field-1' }]);
  });

  it('commits a select value, and undefined for the empty option', () => {
    const { root, changeSchemas } = renderWidget({
      key: 'size',
      type: 'select',
      label: 'Size',
      options: [{ label: 'Small', value: 's' }],
    });
    const [, select] = root.children[0].children;
    expect(select.children.map((option) => option.value)).toEqual(['', 's']);
    select.value = 's';
    select.fire('change');
    select.value = '';
    select.fire('change');
    expect(changeSchemas.mock.calls).toEqual([
      [[{ key: 'metadata.size', value: 's', schemaId: 'field-1' }]],
      [[{ key: 'metadata.size', value: undefined, schemaId: 'field-1' }]],
    ]);
  });

  it('draws nothing without metadataInput', () => {
    const root = new FakeElement('div');
    new MetadataInputWidget().render({ rootElement: root, schema: {} } as unknown as PropPanelWidgetProps);
    expect(root.children).toHaveLength(0);
  });
});

describe('FieldMetadata', () => {
  const fieldMetadata = new FieldMetadata();
  const base = stubPlugin.propPanel.defaultSchema;

  it('is true only for exactly true', () => {
    expect(fieldMetadata.isTrue({ ...base, metadata: { locked: true } } as Schema, LOCKED)).toBe(true);
    expect(fieldMetadata.isTrue({ ...base, metadata: { locked: false } } as Schema, LOCKED)).toBe(false);
    expect(fieldMetadata.isTrue({ ...base, metadata: { locked: 'true' } } as Schema, LOCKED)).toBe(false);
    expect(fieldMetadata.isTrue({ ...base, metadata: {} } as Schema, LOCKED)).toBe(false);
    expect(fieldMetadata.isTrue(base, LOCKED)).toBe(false);
  });

  it('gets other values as they are', () => {
    expect(fieldMetadata.get({ ...base, metadata: { size: 's' } } as Schema, 'size')).toBe('s');
  });
});

describe('template round trip', () => {
  it('keeps metadata through JSON and checkTemplate', () => {
    const metadata = { locked: true, other: 'x' };
    const template = {
      basePdf: BLANK_PDF,
      schemas: [[{ ...stubPlugin.propPanel.defaultSchema, name: 'logo', type: 'image', metadata }]],
    };
    const loaded = JSON.parse(JSON.stringify(template));
    expect(() => checkTemplate(loaded)).not.toThrow();
    expect(loaded.schemas[0][0].metadata).toEqual(metadata);
    expect(new FieldMetadata().isTrue(loaded.schemas[0][0], LOCKED)).toBe(true);
  });
});
