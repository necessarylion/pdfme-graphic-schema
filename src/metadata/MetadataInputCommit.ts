import type { ChangeSchemas } from '@pdfme/common';
import { METADATA_KEY } from '../constants';
import type { MetadataInputType } from './types';

/**
 * DOM event listener for one metadata input: `change` for checkbox, text and select, `click`
 * for the switch button. It saves only `metadata.<key>` through `changeSchemas`, so other
 * metadata entries stay as they are.
 */
export class MetadataInputCommit implements EventListenerObject {
  public constructor(
    private readonly changeSchemas: ChangeSchemas,
    private readonly schemaId: string,
    private readonly key: string,
    private readonly type: MetadataInputType
  ) {}

  public handleEvent(event: Event): void {
    const target = (event.currentTarget ?? event.target) as HTMLInputElement | HTMLSelectElement;
    this.changeSchemas([
      { key: `${METADATA_KEY}.${this.key}`, value: this.read(target), schemaId: this.schemaId },
    ]);
  }

  private read(target: HTMLInputElement | HTMLSelectElement): unknown {
    if (this.type === 'switch') {
      // The switch is a button: a click turns it to the other state.
      return target.getAttribute('aria-checked') !== 'true';
    }
    if (this.type === 'checkbox') {
      return (target as HTMLInputElement).checked;
    }
    if (this.type === 'select' && target.value === '') {
      // ponytail: the empty option means "not set"
      return undefined;
    }
    return target.value;
  }
}
