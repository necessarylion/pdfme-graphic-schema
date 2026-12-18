// checkTemplate does not use pdf-lib (only link annotations do), and pdf-lib pulls in
// more ES-module-only packages. A stub keeps the Jest setup small.
jest.mock('@pdfme/pdf-lib', () => ({}));

import { BLANK_PDF, checkTemplate } from '@pdfme/common';
import type { Plugin, PropPanelWidgetProps, Schema } from '@pdfme/common';
import { METADATA_INPUT_WIDGET } from '../constants';
import { FieldMetadata } from '../metadata/FieldMetadata';
import { METADATA_SWITCH_STYLE_ID, MetadataInputWidget } from '../metadata/MetadataInputWidget';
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
  public id = '';
  public htmlFor = '';
  public title = '';
  public innerHTML = '';
  public ownerDocument?: FakeDocument;
  public closestResult: { className: string } | null = null;

  public constructor(public readonly tagName: string) {}

  public closest(): { className: string } | null {
    return this.closestResult;
  }

  public getAttribute(name: string): string | null {
    return this.attributes[name] ?? null;
  }

  /** Depth-first search for the first element that has all the given classes. */
  public find(...classes: string[]): FakeElement {
    const found = this.search(classes);
    if (!found) throw new Error(`no element with ${classes.join(' ')}`);
    return found;
  }

  private search(classes: string[]): FakeElement | undefined {
    for (const child of this.children) {
      const own = child.className.split(' ');
      if (classes.every((name) => own.includes(name))) return child;
      const deeper = child.search(classes);
      if (deeper) return deeper;
    }
    return undefined;
  }

  public findTag(tagName: string): FakeElement {
    for (const child of this.children) {
      if (child.tagName === tagName) return child;
      try {
        return child.findTag(tagName);
      } catch {
        // keep looking
      }
    }
    throw new Error(`no ${tagName}`);
  }

  public appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    return child;
  }

  public prepend(child: FakeElement): void {
    this.children.unshift(child);
  }

  public setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }

  public addEventListener(type: string, listener: EventListenerObject): void {
    this.listeners[type] = listener;
  }

  public fire(type: string): void {
    this.listeners[type].handleEvent({ target: this, currentTarget: this } as unknown as Event);
  }
}

class FakeDocument {
  public head: FakeElement | null = new FakeElement('head');

  public createElement(tagName: string): FakeElement {
    return new FakeElement(tagName);
  }

  public getElementById(id: string): FakeElement | null {
    return this.head?.children.find((child) => child.id === id) ?? null;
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
  metadata?: Record<string, unknown>,
  widget: MetadataInputWidget = new MetadataInputWidget()
): { root: FakeElement; changeSchemas: jest.Mock } {
  const root = new FakeElement('div');
  root.ownerDocument = new FakeDocument();
  root.closestResult = { className: 'ant-form ant-form-vertical css-abc123 fr-form' };
  const changeSchemas = jest.fn();
  widget.render({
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
    [[{ key: 'toString', type: 'text', label: 'x' }], /reserved name/],
    [[{ key: '__proto__', type: 'text', label: 'x' }], /reserved name/],
    [[{ key: 'a', type: 'select', label: 'x' }], /needs options/],
    [[{ key: 'a', type: 'select', label: 'x', options: [] }], /needs options/],
    [[{ key: 'a', type: 'text', label: 'x', showIf: true }], /showIf that is not a function/],
    [[{ key: 'a', type: 'text', label: 'x', className: 1 }], /className that is not a string/],
    [[{ key: 'a', type: 'checkbox', label: 'x', defaultValue: 'yes' }], /defaultValue that does not fit/],
    [[{ key: 'a', type: 'switch', label: 'x', defaultValue: 1 }], /defaultValue that does not fit/],
    [[{ key: 'a', type: 'text', label: 'x', defaultValue: false }], /defaultValue that does not fit/],
    [
      [{ key: 'a', type: 'select', label: 'x', options: [{ label: 'A', value: 'a' }], defaultValue: 'b' }],
      /defaultValue that does not fit/,
    ],
  ])('rejects %j', (inputs, message) => {
    expect(() => new MetadataPropPanel(inputs as MetadataInputConfig[])).toThrow(message);
  });

  it('accepts a valid config', () => {
    expect(() => new MetadataPropPanel([lockedInput])).not.toThrow();
  });

  it('accepts a defaultValue that fits each type', () => {
    expect(
      () =>
        new MetadataPropPanel([
          { key: 'a', type: 'checkbox', label: 'a', defaultValue: false },
          { key: 'b', type: 'switch', label: 'b', defaultValue: true },
          { key: 'c', type: 'text', label: 'c', defaultValue: '' },
          { key: 'd', type: 'select', label: 'd', options: [{ label: 'D', value: 'd' }], defaultValue: 'd' },
        ])
    ).not.toThrow();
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

  it('saves on every selected field of the same type that the input is shown for', () => {
    const showIf = (field: Schema) => field.name.startsWith('logo');
    const plugin = new MetadataPropPanel([{ key: 'locked', type: 'checkbox', label: 'Locked', showIf }]).extend(stubPlugin);
    const base = stubPlugin.propPanel.defaultSchema;
    const fields = [
      { ...base, id: 'a', name: 'logo-a', metadata: { locked: false } },
      { ...base, id: 'b', name: 'logo-b' },
      { ...base, id: 'c', name: 'photo', metadata: { locked: 'own' } },
    ];
    const render = (activeIds: string[]) => {
      const root = new FakeElement('div');
      root.ownerDocument = new FakeDocument();
      const changeSchemas = jest.fn();
      const widget = plugin.propPanel.widgets![METADATA_INPUT_WIDGET] as (props: unknown) => void;
      widget({
        rootElement: root,
        schema: { type: 'void', metadataInput: { key: 'locked', type: 'checkbox', label: 'Locked' } },
        activeSchema: fields[0],
        activeElements: activeIds.map((id) => ({ id })),
        schemas: fields,
        changeSchemas,
      });
      const input = root.find('ant-checkbox-input');
      input.checked = true;
      input.fire('change');
      return changeSchemas.mock.calls[0][0];
    };

    // Field c is hidden by showIf, so it keeps its own value and stops pdfme copying the change to it.
    expect(render(['a', 'b', 'c'])).toEqual([
      { key: 'metadata.locked', value: true, schemaId: 'a' },
      { key: 'metadata.locked', value: true, schemaId: 'b' },
    ]);
    expect(render(['a', 'c'])).toEqual([
      { key: 'metadata.locked', value: true, schemaId: 'a' },
      { key: 'metadata.locked', value: 'own', schemaId: 'c' },
    ]);
  });

  it('keeps a function propPanel.schema of the base plugin', () => {
    const base = { ...stubPlugin, propPanel: { ...stubPlugin.propPanel, schema: jest.fn(() => ({ size: { type: 'number' } })) } };
    const schema = buildSchema(new MetadataPropPanel([lockedInput]).extend(base), 'logo');
    expect(base.propPanel.schema).toHaveBeenCalled();
    expect(Object.keys(schema)).toEqual(['size', `${METADATA_INPUT_WIDGET}_${LOCKED}`]);
  });
});

describe('MetadataInputWidget', () => {
  it('draws a checkbox like the built-in pdfme checkbox and commits metadata.<key>', () => {
    const { root, changeSchemas } = renderWidget(
      { key: LOCKED, type: 'checkbox', label: 'Locked' },
      { other: 'x' }
    );
    const item = root.find('ant-form-item', 'fr-field', 'css-abc123', 'ant-form-item-vertical');
    expect(() => item.find('ant-form-item-label')).toThrow();
    const wrapper = item.find('ant-checkbox-wrapper', 'ant-checkbox-wrapper-in-form-item', 'css-abc123');
    expect(wrapper.className).not.toContain('ant-checkbox-wrapper-checked');
    const input = item.find('ant-checkbox-input');
    expect(input.id).toBe('metadata.locked');
    expect(input.checked).toBe(false);
    const text = item.find('ant-form-item-control-input-content').children[1];
    expect(text.textContent).toBe('Locked');
    expect(text.style.marginLeft).toBe('12px');

    input.checked = true;
    input.fire('change');
    expect(changeSchemas).toHaveBeenCalledWith([
      { key: 'metadata.locked', value: true, schemaId: 'field-1' },
    ]);
  });

  it('marks a saved checkbox as checked', () => {
    const { root } = renderWidget({ key: LOCKED, type: 'checkbox', label: 'Locked' }, { locked: true });
    expect(root.find('ant-checkbox-wrapper').className).toContain('ant-checkbox-wrapper-checked');
    expect(root.find('ant-checkbox').className).toContain('ant-checkbox-checked');
  });

  it('draws a label column like the built-in inputs', () => {
    const { root } = renderWidget({ key: 'note', type: 'text', label: 'Note' });
    const column = root.find('ant-col', 'ant-form-item-label', 'ant-form-item-label-wrap', 'css-abc123');
    const label = column.children[0];
    expect([label.tagName, label.htmlFor, label.title, label.textContent]).toEqual([
      'label',
      'metadata.note',
      'Note',
      'Note',
    ]);
    root.find('ant-col', 'ant-form-item-control', 'css-abc123').find('ant-form-item-control-input');
  });

  it('works without an antd form around it', () => {
    const root = new FakeElement('div');
    root.ownerDocument = new FakeDocument();
    new MetadataInputWidget().render({
      rootElement: root,
      schema: { metadataInput: { key: 'note', type: 'text', label: 'Note' } },
      activeSchema: { ...stubPlugin.propPanel.defaultSchema, id: 'field-1' },
      changeSchemas: jest.fn(),
    } as unknown as PropPanelWidgetProps);
    expect(root.find('ant-input').className).toBe('ant-input ant-input-outlined');
  });

  it('adds className after the pdfme classes', () => {
    const plugin = new MetadataPropPanel([
      { key: 'note', type: 'text', label: 'Note', className: 'my-input wide' },
    ]).extend(stubPlugin);
    const property = buildSchema(plugin, 'logo')[`${METADATA_INPUT_WIDGET}_note`] as { metadataInput: object };
    expect(renderWidget(property.metadataInput).root.find('ant-input').className).toBe(
      'ant-input css-abc123 ant-input-outlined my-input wide'
    );
    expect(
      renderWidget({ key: 'a', type: 'checkbox', label: 'A', className: 'mine' }).root.find('ant-checkbox-wrapper').className
    ).toMatch(/ mine$/);
    expect(renderWidget({ key: 'a', type: 'switch', label: 'A', className: 'mine' }).root.find('pdfme-metadata-switch').className).toMatch(
      / mine$/
    );
    expect(
      renderWidget({ key: 'a', type: 'select', label: 'A', className: 'mine', options: [{ label: 'X', value: 'x' }] }).root.find(
        'ant-select'
      ).className
    ).toMatch(/ mine$/);
  });

  it('draws the package switch with its own classes and commits the other state on click', () => {
    const on = renderWidget({ key: 'on', type: 'switch', label: 'On' }, { on: true });
    const button = on.root.find('pdfme-metadata-switch');
    expect([button.tagName, button.type, button.id]).toEqual(['button', 'button', 'metadata.on']);
    expect(button.className).toBe('pdfme-metadata-switch pdfme-metadata-switch-checked');
    expect(button.attributes).toEqual({ role: 'switch', 'aria-checked': 'true' });
    expect(button.style).toEqual({});
    button.find('pdfme-metadata-switch-handle');
    expect(() => on.root.find('ant-switch')).toThrow();
    button.fire('click');
    expect(on.changeSchemas).toHaveBeenCalledWith([{ key: 'metadata.on', value: false, schemaId: 'field-1' }]);

    const off = renderWidget({ key: 'on', type: 'switch', label: 'On' });
    expect(off.root.find('pdfme-metadata-switch').className).toBe('pdfme-metadata-switch');
    off.root.find('pdfme-metadata-switch').fire('click');
    expect(off.changeSchemas).toHaveBeenCalledWith([{ key: 'metadata.on', value: true, schemaId: 'field-1' }]);
  });

  it('adds the default switch styles once, first in head, with no specificity', () => {
    const root = new FakeElement('div');
    const doc = new FakeDocument();
    doc.head!.appendChild(new FakeElement('link'));
    root.ownerDocument = doc;
    const props = {
      rootElement: root,
      schema: { metadataInput: { key: 'on', type: 'switch', label: 'On' } },
      activeSchema: { id: 'field-1', name: 'logo', metadata: {} },
      changeSchemas: jest.fn(),
    } as unknown as PropPanelWidgetProps;
    const widget = new MetadataInputWidget();
    widget.render(props);
    widget.render(props);
    const styles = doc.head!.children.filter((child) => child.tagName === 'style');
    expect(styles).toHaveLength(1);
    expect(doc.head!.children[0]).toBe(styles[0]);
    expect(styles[0].id).toBe(METADATA_SWITCH_STYLE_ID);
    expect(styles[0].textContent).toContain(':where(.pdfme-metadata-switch)');
    expect(styles[0].textContent.replace(/:where\([^)]*\)/g, '')).not.toMatch(/\.pdfme/);
  });

  it('adds no styles for other input types or without a head', () => {
    const text = renderWidget({ key: 'a', type: 'text', label: 'A' });
    expect((text.root.ownerDocument as FakeDocument).head!.children).toHaveLength(0);
    const root = new FakeElement('div');
    const doc = new FakeDocument();
    doc.head = null;
    root.ownerDocument = doc;
    new MetadataInputWidget().render({
      rootElement: root,
      schema: { metadataInput: { key: 'on', type: 'switch', label: 'On' } },
      activeSchema: { id: 'field-1', name: 'logo' },
      changeSchemas: jest.fn(),
    } as unknown as PropPanelWidgetProps);
    root.find('pdfme-metadata-switch');
  });

  it('commits a text value', () => {
    const { root, changeSchemas } = renderWidget({ key: 'note', type: 'text', label: 'Note' }, { note: 'old' });
    const control = root.find('ant-input', 'ant-input-outlined');
    expect([control.id, control.type, control.value]).toEqual(['metadata.note', 'text', 'old']);
    control.value = 'new';
    control.fire('change');
    expect(changeSchemas).toHaveBeenCalledWith([{ key: 'metadata.note', value: 'new', schemaId: 'field-1' }]);
  });

  it('draws a select like the built-in select and commits the value, or undefined for the empty option', () => {
    const options = [
      { label: 'Small', value: 's' },
      { label: 'Large', value: 'l' },
    ];
    const { root, changeSchemas } = renderWidget({ key: 'size', type: 'select', label: 'Size', options }, { size: 'l' });
    const container = root.find('ant-select', 'ant-select-outlined', 'ant-select-in-form-item', 'ant-select-single', 'ant-select-show-arrow');
    const item = container.find('ant-select-selector').find('ant-select-selection-wrap').find('ant-select-selection-item');
    expect([item.textContent, item.title]).toEqual(['Large', 'Large']);
    expect(container.find('ant-select-arrow').find('anticon-down').innerHTML).toContain('<svg');
    const select = container.findTag('select');
    expect(select.id).toBe('metadata.size');
    expect(select.value).toBe('l');
    expect(select.style.opacity).toBe('0');
    expect(container.style.position).toBe('relative');
    expect(select.children.map((option) => option.value)).toEqual(['', 's', 'l']);
    select.value = 's';
    select.fire('change');
    select.value = '';
    select.fire('change');
    expect(changeSchemas.mock.calls).toEqual([
      [[{ key: 'metadata.size', value: 's', schemaId: 'field-1' }]],
      [[{ key: 'metadata.size', value: undefined, schemaId: 'field-1' }]],
    ]);

    const empty = renderWidget({ key: 'size', type: 'select', label: 'Size', options });
    expect(() => empty.root.find('ant-select-selection-item')).toThrow();
  });

  it('shows the defaultValue when the field has no value', () => {
    const options = [{ label: 'Small', value: 's' }];
    expect(renderWidget({ key: 'a', type: 'checkbox', label: 'A', defaultValue: true }).root.find('ant-checkbox-input').checked).toBe(true);
    expect(renderWidget({ key: 'a', type: 'checkbox', label: 'A', defaultValue: true }, { a: false }).root.find('ant-checkbox-input').checked).toBe(false);
    expect(renderWidget({ key: 'a', type: 'switch', label: 'A', defaultValue: true }).root.find('pdfme-metadata-switch').attributes['aria-checked']).toBe('true');
    expect(renderWidget({ key: 'a', type: 'text', label: 'A', defaultValue: 'hi' }).root.find('ant-input').value).toBe('hi');
    expect(
      renderWidget({ key: 'a', type: 'select', label: 'A', options, defaultValue: 's' }).root.find('ant-select-selection-item').textContent
    ).toBe('Small');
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

  it('ignores names inherited from Object.prototype', () => {
    expect(fieldMetadata.get({ ...base, metadata: {} } as Schema, 'constructor')).toBeUndefined();
  });

  it('gets other values as they are', () => {
    expect(fieldMetadata.get({ ...base, metadata: { size: 's' } } as Schema, 'size')).toBe('s');
  });

  it('falls back to the defaultValue only when the key is missing', () => {
    const withDefaults = new FieldMetadata([
      { key: 'printable', defaultValue: true },
      { key: 'size', defaultValue: 's' },
      { key: 'note' },
    ]);
    expect(withDefaults.isTrue(base, 'printable')).toBe(true);
    expect(withDefaults.isTrue({ ...base, metadata: { printable: false } } as Schema, 'printable')).toBe(false);
    expect(withDefaults.get({ ...base, metadata: { other: 'x' } } as Schema, 'size')).toBe('s');
    expect(withDefaults.get({ ...base, metadata: { size: 'l' } } as Schema, 'size')).toBe('l');
    expect(withDefaults.get(base, 'note')).toBeUndefined();
  });

  it('is given by MetadataPropPanel with the config defaults', () => {
    const panel = new MetadataPropPanel([{ key: 'printable', type: 'checkbox', label: 'Printable', defaultValue: true }]);
    expect(panel.fieldMetadata.isTrue(base, 'printable')).toBe(true);
    const property = buildSchema(panel.extend(stubPlugin), 'logo')[`${METADATA_INPUT_WIDGET}_printable`] as {
      metadataInput: { defaultValue: unknown };
    };
    expect(property.metadataInput.defaultValue).toBe(true);
  });

  it('uses the panel reader in the panel widget', () => {
    const panel = new MetadataPropPanel([{ key: 'size', type: 'text', label: 'Size', defaultValue: 'm' }]);
    const plugin = panel.extend(stubPlugin);
    const root = new FakeElement('div');
    root.ownerDocument = new FakeDocument();
    plugin.propPanel.widgets?.[METADATA_INPUT_WIDGET]({
      rootElement: root,
      schema: { metadataInput: { key: 'size', type: 'text', label: 'Size' } },
      activeSchema: { ...base, id: 'field-1' },
      changeSchemas: jest.fn(),
    } as unknown as PropPanelWidgetProps);
    expect(root.find('ant-input').value).toBe('m');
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
