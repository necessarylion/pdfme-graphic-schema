import type { PropPanelWidgetProps } from '@pdfme/common';
import { FieldMetadata } from './FieldMetadata';
import { MetadataInputCommit } from './MetadataInputCommit';
import type { MetadataInputDefinition } from './types';

/**
 * The prop-panel widget for one metadata input. It draws plain DOM into `rootElement`
 * and reads the input config from the property's `metadataInput`.
 */
export class MetadataInputWidget {
  public constructor(private readonly fieldMetadata: FieldMetadata = new FieldMetadata()) {}

  public render(props: PropPanelWidgetProps): void {
    const input = props.schema?.metadataInput as MetadataInputDefinition | undefined;
    if (!input) return;

    const doc = props.rootElement.ownerDocument;
    const current = this.fieldMetadata.get(props.activeSchema, input.key);
    const commit = new MetadataInputCommit(
      props.changeSchemas,
      props.activeSchema.id,
      input.key,
      input.type
    );

    const label = doc.createElement('label');
    Object.assign(label.style, { display: 'flex', gap: '8px', alignItems: 'center' });
    const text = doc.createElement('span');
    text.textContent = input.label;

    const control = this.createControl(doc, input, current);
    if (input.className) {
      control.className = input.className;
    }
    control.addEventListener('change', commit);

    if (input.type === 'switch' || input.type === 'checkbox') {
      label.appendChild(control);
      label.appendChild(text);
    } else {
      Object.assign(label.style, { flexDirection: 'column', alignItems: 'stretch' });
      label.appendChild(text);
      label.appendChild(control);
    }
    props.rootElement.appendChild(label);
  }

  private createControl(
    doc: Document,
    input: MetadataInputDefinition,
    current: unknown
  ): HTMLInputElement | HTMLSelectElement {
    if (input.type === 'select') {
      const select = doc.createElement('select');
      select.appendChild(this.createOption(doc, '', ''));
      for (const option of input.options ?? []) {
        select.appendChild(this.createOption(doc, option.label, option.value));
      }
      select.value = typeof current === 'string' ? current : '';
      return select;
    }

    const element = doc.createElement('input');
    if (input.type === 'text') {
      element.type = 'text';
      element.value = typeof current === 'string' ? current : '';
      return element;
    }
    element.type = 'checkbox';
    element.checked = current === true;
    if (input.type === 'switch') {
      element.setAttribute('role', 'switch');
    }
    return element;
  }

  private createOption(doc: Document, label: string, value: string): HTMLOptionElement {
    const option = doc.createElement('option');
    option.value = value;
    option.textContent = label;
    return option;
  }
}
