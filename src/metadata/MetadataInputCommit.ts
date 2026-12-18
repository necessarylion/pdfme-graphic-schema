import type { ChangeSchemas } from '@pdfme/common';
import { METADATA_KEY } from '../constants';
import type { MetadataInputType } from './types';

/** A field that a change must not reach, with its own current value for the key. */
export interface MetadataCommitGuard {
  schemaId: string;
  value: unknown;
}

/**
 * DOM event listener for one metadata input: `change` for checkbox, text and select, `click`
 * for the switch button. It saves only `metadata.<key>` through `changeSchemas`, so other
 * metadata entries stay as they are. It writes one change for each field in `schemaIds`.
 *
 * When the designer selects several fields of the same type, pdfme copies a change that is
 * aimed only at the active field to all of them. `guard` stops that: it adds an unchanged
 * write for a field that must not get the new value, so the changes no longer all aim at the
 * active field.
 */
export class MetadataInputCommit implements EventListenerObject {
  public constructor(
    private readonly changeSchemas: ChangeSchemas,
    private readonly schemaIds: string[],
    private readonly key: string,
    private readonly type: MetadataInputType,
    private readonly guard?: MetadataCommitGuard
  ) {}

  public handleEvent(event: Event): void {
    const target = (event.currentTarget ?? event.target) as HTMLInputElement | HTMLSelectElement;
    const path = `${METADATA_KEY}.${this.key}`;
    const value = this.read(target);
    const changes = this.schemaIds.map((schemaId) => ({ key: path, value, schemaId }));
    if (this.guard) {
      changes.push({ key: path, value: this.guard.value, schemaId: this.guard.schemaId });
    }
    this.changeSchemas(changes);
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
      // The empty option means "not set".
      return undefined;
    }
    return target.value;
  }
}
