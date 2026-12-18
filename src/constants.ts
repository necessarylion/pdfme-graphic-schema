export const DEFAULT_OPACITY = 1;
export const HEX_COLOR_PATTERN = '^#(?:[A-Fa-f0-9]{6})$';

/** Schema key that holds the values of the extra metadata inputs. */
export const METADATA_KEY = 'metadata';
/** Name of the prop-panel widget that draws one metadata input. */
export const METADATA_INPUT_WIDGET = 'PdfmeGraphicMetadataInput';
/** Input types that a metadata input can have. */
export const METADATA_INPUT_TYPES = ['switch', 'checkbox', 'text', 'select'] as const;
/** A metadata key must be a plain identifier: no dots, not only digits. */
export const METADATA_KEY_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
