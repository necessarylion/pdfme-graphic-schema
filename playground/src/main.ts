import { BLANK_A4_PDF } from '@pdfme/common';
import type { Template } from '@pdfme/common';
import { Designer } from '@pdfme/ui';
import { MetadataPropPanel, image } from '../../src';

const metadataPanel = new MetadataPropPanel([
  {
    key: 'locked',
    type: 'checkbox',
    label: 'Locked (example checkbox, logo fields only)',
    showIf: (field) => field.name.startsWith('logo'),
  },
  {
    key: 'highlight',
    type: 'switch',
    label: 'Highlight (example switch, fields wider than 50 mm)',
    showIf: (field) => field.width > 50,
  },
  {
    key: 'printable',
    type: 'checkbox',
    label: 'Printable (example defaultValue: true)',
    defaultValue: true,
  },
  { key: 'note', type: 'text', label: 'Note (example text)' },
  {
    key: 'size',
    type: 'select',
    label: 'Size (example select, defaultValue: s)',
    defaultValue: 's',
    options: [
      { label: 'Small', value: 's' },
      { label: 'Large', value: 'l' },
    ],
  },
]);

const imageContent = image.propPanel.defaultSchema.content as string;

const seedTemplate: Template = {
  basePdf: BLANK_A4_PDF,
  schemas: [
    [
      {
        name: 'logo',
        type: 'image',
        content: imageContent,
        position: { x: 20, y: 20 },
        width: 60,
        height: 40,
        metadata: { locked: true, other: 'x' },
      },
      {
        name: 'photo',
        type: 'image',
        content: imageContent,
        position: { x: 90, y: 20 },
        width: 40,
        height: 40,
      },
    ],
  ],
};

class PlaygroundApp {
  public constructor(
    private readonly designerElement: HTMLElement,
    private readonly jsonElement: HTMLElement
  ) {}

  public start(): void {
    const designer = new Designer({
      domContainer: this.designerElement,
      template: seedTemplate,
      plugins: { image: metadataPanel.extend(image) },
    });
    designer.onChangeTemplate(this.showTemplate.bind(this));
    this.showTemplate(designer.getTemplate());
  }

  private showTemplate(template: Template): void {
    // basePdf is a large data URL; show only the schemas.
    this.jsonElement.textContent = JSON.stringify(template.schemas, this.shortenDataUrls, 2);
  }

  private shortenDataUrls(key: string, value: unknown): unknown {
    if (typeof value === 'string' && value.startsWith('data:')) {
      return `${value.slice(0, 30)}… (${value.length} chars)`;
    }
    return value;
  }
}

new PlaygroundApp(
  document.getElementById('designer') as HTMLElement,
  document.getElementById('template-json') as HTMLElement
).start();
