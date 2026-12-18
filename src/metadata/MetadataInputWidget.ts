import type { PropPanelWidgetProps } from '@pdfme/common';
import { METADATA_KEY } from '../constants';
import { FieldMetadata } from './FieldMetadata';
import { MetadataInputCommit } from './MetadataInputCommit';
import type { MetadataInputDefinition } from './types';

/** The antd "down" icon that the built-in select shows. */
const DOWN_ICON =
  '<svg viewBox="64 64 896 896" focusable="false" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M884 256h-75c-5.1 0-9.9 2.5-12.9 6.6L512 654.2 227.9 262.6c-3-4.1-7.8-6.6-12.9-6.6h-75c-6.5 0-10.3 7.4-6.5 12.7l352.6 486.1c12.8 17.6 39 17.6 51.7 0l352.6-486.1c3.9-5.3.1-12.7-6.4-12.7z"></path></svg>';

/**
 * The prop-panel widget for one metadata input. It draws plain DOM into `rootElement` with
 * the same elements and class names as the built-in pdfme inputs (antd form items), so the
 * styles of the Designer and of the host app apply to it. It reads the input config from the
 * property's `metadataInput`.
 */
export class MetadataInputWidget {
  public constructor(private readonly fieldMetadata: FieldMetadata = new FieldMetadata()) {}

  public render(props: PropPanelWidgetProps): void {
    const input = props.schema?.metadataInput as MetadataInputDefinition | undefined;
    if (!input) return;

    const doc = props.rootElement.ownerDocument;
    const value = this.currentValue(props, input);
    const commit = new MetadataInputCommit(
      props.changeSchemas,
      props.activeSchema.id,
      input.key,
      input.type
    );
    const builder = new AntdElementBuilder(doc, this.cssHash(props.rootElement));
    const id = `${METADATA_KEY}.${input.key}`;

    const item = builder.element('div', ['ant-form-item', 'fr-field', builder.hash, 'ant-form-item-vertical']);
    const row = builder.element('div', ['ant-row', 'ant-form-item-row', builder.hash]);
    item.appendChild(row);
    if (input.type !== 'checkbox') {
      row.appendChild(builder.labelColumn(id, input.label));
    }
    const content = builder.controlColumn(row);

    if (input.type === 'checkbox') {
      const checkbox = builder.checkbox(id, input, value === true);
      checkbox.input.addEventListener('change', commit);
      content.appendChild(checkbox.wrapper);
      const text = doc.createElement('span');
      // The same inline margin that pdfme's built-in checkbox text gets.
      text.style.marginLeft = '12px';
      text.textContent = input.label;
      content.appendChild(text);
    } else if (input.type === 'switch') {
      const button = builder.switchButton(id, input, value === true);
      button.addEventListener('click', commit);
      content.appendChild(button);
    } else if (input.type === 'select') {
      const select = builder.select(id, input, typeof value === 'string' ? value : '');
      select.control.addEventListener('change', commit);
      content.appendChild(select.container);
    } else {
      const text = builder.textInput(id, input, typeof value === 'string' ? value : '');
      text.addEventListener('change', commit);
      content.appendChild(text);
    }
    props.rootElement.appendChild(item);
  }

  /** The saved value, or the input's `defaultValue` when the field has none. */
  private currentValue(props: PropPanelWidgetProps, input: MetadataInputDefinition): unknown {
    const value = this.fieldMetadata.get(props.activeSchema, input.key);
    return value === undefined ? input.defaultValue : value;
  }

  /**
   * The antd style class (`css-...`) of the settings form. The built-in inputs have it; antd
   * scopes its styles with it. It is read from the page, not hard-coded.
   */
  private cssHash(rootElement: HTMLElement): string {
    const form = rootElement.closest?.('.ant-form');
    const classes = form ? form.className.split(' ') : [];
    return classes.find(this.isCssHash) ?? '';
  }

  private isCssHash(className: string): boolean {
    return className.startsWith('css-');
  }
}

/** Makes the antd form-item elements that pdfme's built-in inputs use. */
class AntdElementBuilder {
  public constructor(
    private readonly doc: Document,
    public readonly hash: string
  ) {}

  public element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    classes: (string | false | undefined)[]
  ): HTMLElementTagNameMap[K] {
    const element = this.doc.createElement(tag);
    const className = classes.filter(Boolean).join(' ');
    if (className) element.className = className;
    return element;
  }

  public labelColumn(id: string, text: string): HTMLElement {
    const column = this.element('div', ['ant-col', 'ant-form-item-label', 'ant-form-item-label-wrap', this.hash]);
    const label = this.doc.createElement('label');
    label.htmlFor = id;
    label.title = text;
    label.textContent = text;
    column.appendChild(label);
    return column;
  }

  /** Adds the control column to `row` and gives back the element for the control. */
  public controlColumn(row: HTMLElement): HTMLElement {
    const column = this.element('div', ['ant-col', 'ant-form-item-control', this.hash]);
    const controlInput = this.element('div', ['ant-form-item-control-input']);
    const content = this.element('div', ['ant-form-item-control-input-content']);
    controlInput.appendChild(content);
    column.appendChild(controlInput);
    row.appendChild(column);
    return content;
  }

  public checkbox(
    id: string,
    input: MetadataInputDefinition,
    checked: boolean
  ): { wrapper: HTMLLabelElement; input: HTMLInputElement } {
    const wrapper = this.element('label', [
      'ant-checkbox-wrapper',
      checked && 'ant-checkbox-wrapper-checked',
      'ant-checkbox-wrapper-in-form-item',
      this.hash,
      input.className,
    ]);
    const box = this.element('span', ['ant-checkbox', 'ant-wave-target', this.hash, checked && 'ant-checkbox-checked']);
    const control = this.element('input', ['ant-checkbox-input']);
    control.id = id;
    control.type = 'checkbox';
    control.checked = checked;
    control.setAttribute('aria-label', input.label);
    box.appendChild(control);
    box.appendChild(this.element('span', ['ant-checkbox-inner']));
    wrapper.appendChild(box);
    return { wrapper, input: control };
  }

  public switchButton(id: string, input: MetadataInputDefinition, checked: boolean): HTMLButtonElement {
    const button = this.element('button', ['ant-switch', this.hash, checked && 'ant-switch-checked', input.className]);
    button.id = id;
    button.type = 'button';
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-checked', String(checked));
    button.appendChild(this.element('div', ['ant-switch-handle']));
    const inner = this.element('span', ['ant-switch-inner']);
    inner.appendChild(this.element('span', ['ant-switch-inner-checked']));
    inner.appendChild(this.element('span', ['ant-switch-inner-unchecked']));
    button.appendChild(inner);
    return button;
  }

  public textInput(id: string, input: MetadataInputDefinition, value: string): HTMLInputElement {
    const control = this.element('input', ['ant-input', this.hash, 'ant-input-outlined', input.className]);
    control.id = id;
    control.type = 'text';
    control.value = value;
    return control;
  }

  /**
   * The antd select look (selector, selected item, arrow) with a native `<select>` on top.
   * The native select is transparent and covers the box, so a click opens the browser's list.
   */
  public select(
    id: string,
    input: MetadataInputDefinition,
    value: string
  ): { container: HTMLElement; control: HTMLSelectElement } {
    const container = this.element('div', [
      'ant-select',
      'ant-select-outlined',
      'ant-select-in-form-item',
      this.hash,
      'ant-select-single',
      'ant-select-show-arrow',
      input.className,
    ]);
    const selector = this.element('div', ['ant-select-selector']);
    const wrap = this.element('span', ['ant-select-selection-wrap']);
    const selected = (input.options ?? []).find(this.hasValue.bind(this, value));
    if (selected) {
      const item = this.element('span', ['ant-select-selection-item']);
      item.title = selected.label;
      item.textContent = selected.label;
      wrap.appendChild(item);
    }
    selector.appendChild(wrap);
    container.appendChild(selector);

    const arrow = this.element('span', ['ant-select-arrow']);
    arrow.setAttribute('unselectable', 'on');
    const icon = this.element('span', ['anticon', 'anticon-down', 'ant-select-suffix']);
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', 'down');
    icon.innerHTML = DOWN_ICON;
    arrow.appendChild(icon);
    container.appendChild(arrow);

    const control = this.doc.createElement('select');
    control.id = id;
    // ponytail: functional overlay only (no colors or sizes), so the antd look shows through.
    Object.assign(control.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      opacity: '0',
      cursor: 'pointer',
    });
    control.appendChild(this.option('', ''));
    for (const option of input.options ?? []) {
      control.appendChild(this.option(option.label, option.value));
    }
    control.value = value;
    container.appendChild(control);
    return { container, control };
  }

  private hasValue(value: string, option: { value: string }): boolean {
    return option.value === value;
  }

  private option(label: string, value: string): HTMLOptionElement {
    const option = this.doc.createElement('option');
    option.value = value;
    option.textContent = label;
    return option;
  }
}
