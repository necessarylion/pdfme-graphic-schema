# pdfme-graphic-schema

pdfme-graphic-schema is a package that provides a schema for defining and rendering graphics (image, svg, pdf) in PDF documents using the pdfme library.

## Installation

```bash
yarn add pdfme-graphic-schema
```

## Usage

### In Node.js (CommonJS)

```javascript
import { image } from 'pdfme-graphic-schema'

const viewer = new Viewer({
  domContainer: domContainer,
  ...
  plugins: {
    text,
    image, // use image plugin
  },
})
```

## Metadata inputs

### What it does

`MetadataPropPanel` adds extra inputs to the settings panel of a field in the pdfme Designer. The designer sets a value in an input. The package saves the value in the field's `metadata` object, as `metadata[key]`. The value is saved and loaded with the template.

You give the inputs in a config. The package does not know the meaning of a value. To add a new input, add an entry to the config. A package change is not necessary.

### Set up

Make a `MetadataPropPanel` with your config. Then use `extend()` on a plugin and give the result to the Designer.

```javascript
import { Designer } from '@pdfme/ui'
import { image, MetadataPropPanel } from 'pdfme-graphic-schema'

const metadataPanel = new MetadataPropPanel([
  {
    key: 'locked',
    type: 'checkbox',
    label: 'Locked',
    showIf: (field) => field.name.startsWith('logo'),
  },
])

const designer = new Designer({
  domContainer: domContainer,
  template: template,
  plugins: {
    image: metadataPanel.extend(image),
  },
})
```

`extend()` gives a copy of the plugin. The copy has the same `pdf`, `ui`, `icon` and `defaultSchema`. Only the settings panel changes. You can extend `image`, `svg` or a plugin from a different package.

### Config reference

Each entry in the config is one input.

| Property      | Required    | What it does                                                                                                   |
| ------------- | ----------- | -------------------------------------------------------------------------------------------------------------- |
| `key`         | Yes         | The name of the value in `metadata`. The input saves its value as `metadata[key]`.                              |
| `type`        | Yes         | The kind of input: `switch`, `checkbox`, `text` or `select`.                                                   |
| `label`       | Yes         | The text that the settings panel shows next to the input.                                                      |
| `options`     | Select only | The list of choices for a `select` input. Each choice has a `label` (the text) and a `value` (the saved text). |
| `className`   | No          | CSS class names to add to the input, after the pdfme classes. See [How the inputs look](#how-the-inputs-look). |
| `showIf`      | No          | A function that gets the full field schema and returns `true` (show the input) or `false` (hide it). Without it, the input shows on all fields. |
| `defaultValue` | No         | The value to use when the field has no value for `key`. See [Default values](#default-values). |

Rules for the config:

- `key` must be an identifier: letters, digits, `_` or `$`. It cannot start with a digit or contain a dot.
- Each `key` must be unique in the config.
- `key` cannot be a built-in object name, such as `toString`, `constructor` or `__proto__`.
- A `select` input must have one or more `options`.
- `className` must be a string.
- `showIf` must be a function.
- `defaultValue` must fit the input type: a boolean for `checkbox` and `switch`, a string for `text`, and the `value` of one of the `options` for `select`.

If the config is not correct, the `MetadataPropPanel` constructor throws an error.

### How the inputs look

The `checkbox`, `text` and `select` inputs have the same HTML elements and class names as the built-in inputs of the pdfme settings panel (Type, Name, Editable, Required, Width and Height). The package adds no styles to them, so the styles of the Designer, and the styles that your app sets on these classes, apply to them too. The `switch` has its own classes and default styles, because pdfme has no switch in its settings panel. See [Style the switch](#style-the-switch).

| Input      | Elements and classes                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| All        | `div.ant-form-item.fr-field.ant-form-item-vertical` > `div.ant-row.ant-form-item-row` > `div.ant-col.ant-form-item-control` > `div.ant-form-item-control-input` > `div.ant-form-item-control-input-content` |
| Label      | `div.ant-col.ant-form-item-label.ant-form-item-label-wrap` > `label` (for switch, text and select)                                                     |
| `checkbox` | `label.ant-checkbox-wrapper.ant-checkbox-wrapper-in-form-item` > `span.ant-checkbox.ant-wave-target` > `input.ant-checkbox-input` + `span.ant-checkbox-inner`, then a `span` with the label |
| `switch`   | `button.pdfme-metadata-switch` with `role="switch"` > `span.pdfme-metadata-switch-handle` (the package's own classes)                                |
| `text`     | `input.ant-input.ant-input-outlined`                                                                                                                   |
| `select`   | `div.ant-select.ant-select-outlined.ant-select-in-form-item.ant-select-single.ant-select-show-arrow` > `div.ant-select-selector` and `span.ant-select-arrow` |

The checked state adds `ant-checkbox-wrapper-checked` and `ant-checkbox-checked` to a checkbox, and `pdfme-metadata-switch-checked` to a switch. The package also adds the antd style class (`css-...`) of the settings form. It reads this class from the page when it draws the input.

Limits:

- The select uses a transparent native `<select>` on top of the antd select elements. A click opens the list of the browser, not the antd dropdown. The antd focus class `ant-select-focused` is not added.

Use `className` to add your own CSS classes. The package adds them after its classes: on the `<input>` of a `text` input, on the `label.ant-checkbox-wrapper` of a `checkbox`, on the `button.pdfme-metadata-switch` of a `switch` and on the `div.ant-select` of a `select`.

```javascript
{ key: 'note', type: 'text', label: 'Note', className: 'my-note-input' }
```

```css
.my-note-input { font-style: italic; }
```

### Style the switch

The switch uses these classes:

| Class                            | Element                         |
| -------------------------------- | ------------------------------- |
| `pdfme-metadata-switch`          | The `<button>` (the track)      |
| `pdfme-metadata-switch-checked`  | Added to the button when it is on |
| `pdfme-metadata-switch-handle`   | The `<span>` (the round handle) |

The package adds default styles for these classes once, in a `<style id="pdfme-metadata-switch-style">` at the start of `<head>`, so the switch shows without any setup. Each default rule is inside `:where()`, so it has no specificity. Any rule of your app on these classes wins, wherever your stylesheet is.

To change the colors or the size, set the CSS variables:

```css
:root {
  --pdfme-metadata-switch-on: #00a86b;     /* track when on (default #1677ff) */
  --pdfme-metadata-switch-off: #c4c4c4;    /* track when off (default rgba(0, 0, 0, 0.25)) */
  --pdfme-metadata-switch-handle: #ffffff; /* handle (default #fff) */
  --pdfme-metadata-switch-width: 40px;     /* default 44px */
  --pdfme-metadata-switch-height: 20px;    /* default 22px */
}
```

Or style the classes directly:

```css
.pdfme-metadata-switch { border-radius: 4px; }
.pdfme-metadata-switch-checked { background: #00a86b; }
.pdfme-metadata-switch-handle { border-radius: 2px; }
```

The class names are also exported as `METADATA_SWITCH_CLASS`, and the id of the style element as `METADATA_SWITCH_STYLE_ID`.

### Show an input only on some fields

Use `showIf`. pdfme gives it the full field schema: `name`, `type`, `position`, `width`, `height`, `content`, `metadata` and all other properties of the field. Write your own logic and return `true` to show the input, or `false` to hide it. Only `true` shows the input.

```javascript
const metadataPanel = new MetadataPropPanel([
  // Only on fields with a name that starts with "logo"
  { key: 'locked', type: 'checkbox', label: 'Locked', showIf: (field) => field.name.startsWith('logo') },
  // Only on image fields that are wider than 50 mm
  { key: 'highlight', type: 'switch', label: 'Highlight', showIf: (field) => field.type === 'image' && field.width > 50 },
  // Only on fields that already have a note
  { key: 'reviewed', type: 'checkbox', label: 'Reviewed', showIf: (field) => Boolean(field.metadata?.note) },
])
```

Make `showIf` fast, because pdfme calls it each time it draws the settings panel.

When you select several fields of the same type and change an input, the value is saved only on the selected fields that `showIf` allows.

### Default values

Use `defaultValue` to give a value to fields that do not have one.

```javascript
const metadataPanel = new MetadataPropPanel([
  { key: 'printable', type: 'checkbox', label: 'Printable', defaultValue: true },
  { key: 'note', type: 'text', label: 'Note', defaultValue: 'No note' },
  {
    key: 'size',
    type: 'select',
    label: 'Size',
    options: [
      { label: 'Small', value: 's' },
      { label: 'Large', value: 'l' },
    ],
    defaultValue: 's',
  },
])
```

- If a field has no value for the key, the input shows the default value.
- The package does not write the default value to the field. The key gets a value in `metadata` only when the designer changes the input.
- `FieldMetadata` gives the default value when the key is missing. See [Read the values](#read-the-values).
- A saved value always comes before the default value. For example, a saved `false` stays `false` when `defaultValue` is `true`.
- For a `select`, the empty option means "not set". Thus, if the designer selects the empty option, the default value applies again.

### Input types and the saved values

#### `checkbox`

```javascript
{ key: 'locked', type: 'checkbox', label: 'Locked' }
```

Ticked saves `true`. Not ticked saves `false`.

```json
{ "name": "logo", "type": "image", "metadata": { "locked": true } }
```

#### `switch`

```javascript
{ key: 'highlight', type: 'switch', label: 'Highlight' }
```

A switch saves the same values as a checkbox: on saves `true` and off saves `false`.

```json
{ "metadata": { "highlight": false } }
```

#### `text`

```javascript
{ key: 'note', type: 'text', label: 'Note' }
```

A text input saves the text as a string. The value is saved when the designer pushes Enter or when the input loses focus. An empty input saves `""`.

```json
{ "metadata": { "note": "Check the colors" } }
```

#### `select`

```javascript
{
  key: 'size',
  type: 'select',
  label: 'Size',
  options: [
    { label: 'Small', value: 's' },
    { label: 'Large', value: 'l' },
  ],
}
```

A select saves the `value` of the selected option, not its `label`. The first option of the list is empty. If the designer selects the empty option, the value is not set, and the key is not in the saved JSON.

```json
{ "metadata": { "size": "l" } }
```

If the designer has not set an input, its key is not in `metadata`. A field with no set inputs has no `metadata` object. Then the input shows its `defaultValue`, if the config has one.

### Read the values

#### With the package

Use `FieldMetadata`. Give it the same config as `MetadataPropPanel`, so that it knows the default values. `metadataPanel.fieldMetadata` is a `FieldMetadata` with the config of the panel.

```javascript
import { FieldMetadata } from 'pdfme-graphic-schema'

const inputs = [
  { key: 'locked', type: 'checkbox', label: 'Locked' },
  { key: 'printable', type: 'checkbox', label: 'Printable', defaultValue: true },
  { key: 'size', type: 'select', label: 'Size', options: [{ label: 'Small', value: 's' }, { label: 'Large', value: 'l' }], defaultValue: 's' },
]
const fieldMetadata = new FieldMetadata(inputs) // or metadataPanel.fieldMetadata

fieldMetadata.isTrue(schema, 'locked') // true only when the value is exactly true
fieldMetadata.isTrue(schema, 'printable') // true when the key is missing (default value)
fieldMetadata.get(schema, 'size') // 's', 'l', or 's' when the key is missing
```

- `get(schema, key)` gives the value of `metadata[key]`. If the value is not set, it gives the `defaultValue` of the key, or `undefined` if there is no default value.
- `isTrue(schema, key)` gives `true` only when the value (or the default value) is exactly `true`. A missing value with no default, `false` or a different value gives `false`.
- `new FieldMetadata()` with no config gives `undefined` for all missing keys.

#### Without the package

A backend that does not use the package can read the template JSON directly. Use the same rule as `isTrue`: only `true` counts as true.

```javascript
const locked = schema.metadata?.locked === true
```

If `metadata` or `locked` is missing, the value counts as not true.

If the input has a `defaultValue`, use it when the key is missing:

```javascript
const printable = (schema.metadata?.printable ?? true) === true
const size = schema.metadata?.size ?? 's'
```

### Constants

| Constant       | Value        | Use                                                               |
| -------------- | ------------ | ----------------------------------------------------------------- |
| `METADATA_KEY` | `'metadata'` | The name of the object in the field schema that holds the values. |
| `METADATA_SWITCH_CLASS` | `{ root, checked, handle }` | The class names of the switch. See [Style the switch](#style-the-switch). |
| `METADATA_SWITCH_STYLE_ID` | `'pdfme-metadata-switch-style'` | The id of the `<style>` element with the default switch styles. |

To use the same key names in the frontend and the backend, keep your keys in one shared constant.

### Notes

- An input changes only its own key. The package keeps all other `metadata` keys when a designer edits the field. This includes keys that are not in your config.
- If you change the type of a field in the Designer, pdfme removes the `metadata` of the field.
- `metadata` has no effect on the PDF. A template with `metadata` gives the same PDF as the same template without it.
- Old templates without `metadata` continue to work with no change.

## Playground

The playground is a local pdfme Designer with the metadata inputs. It shows the template JSON next to the Designer, so you can see the saved `metadata`.

To start the playground, run this command in the root folder:

```bash
pnpm playground
```

Then open http://localhost:5173.

The playground is in `playground/` and has its own dependencies. It imports the package from `src/`. If you use Node 20, use pnpm 10, for example `npx pnpm@10.6.3 playground`.
