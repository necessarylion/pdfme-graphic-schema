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
    namePattern: '^logo',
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
| `namePattern` | No          | A RegExp source, or a list of them. The input shows only on fields with a name that matches (with a list, any one pattern). For example, `'^logo'` shows the input on `logo` and `logo-footer`, but not on `headline`. Without it, the input shows on all fields. |
| `className`   | No          | CSS class names for the switch, checkbox, text input or select. Use it to style the input. |
| `showIf`      | No          | A function that gets the field schema and returns `true` (show the input) or `false` (hide it). |

Rules for the config:

- `key` must be an identifier: letters, digits, `_` or `$`. It cannot start with a digit or contain a dot.
- Each `key` must be unique in the config.
- A `select` input must have one or more `options`.
- `namePattern` must be a valid RegExp source, or a list with one or more valid RegExp sources.
- `className` must be a string.
- `showIf` must be a function.

If the config is not correct, the `MetadataPropPanel` constructor throws an error.

### Style an input

Use `className` to add CSS classes to the input element.

```javascript
{ key: 'note', type: 'text', label: 'Note', className: 'my-note-input' }
```

```css
.my-note-input { width: 100%; border-radius: 4px; }
```

### Show an input only on some fields

Use `namePattern`, `showIf` or both.

- `namePattern` checks the field name with a RegExp. Give a list to allow more than one pattern. The input shows when one of the patterns matches.
- `showIf` is a function. pdfme gives it the field schema. Return `true` to show the input, or `false` to hide it.

```javascript
const metadataPanel = new MetadataPropPanel([
  // Only on fields with a name that starts with "logo"
  { key: 'locked', type: 'checkbox', label: 'Locked', namePattern: '^logo' },
  // On fields with a name that starts with "banner-" or ends with "-photo"
  { key: 'note', type: 'text', label: 'Note', namePattern: ['^banner-', '-photo$'] },
  // Only on fields that are wider than 50 mm
  { key: 'highlight', type: 'switch', label: 'Highlight', showIf: (field) => field.width > 50 },
])
```

If you set both, the input shows only when the name matches and `showIf` returns `true`. Make `showIf` fast, because pdfme calls it each time it draws the settings panel.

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
{ "metadata": { "note": "Only for the January flyer" } }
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

If the designer has not set an input, its key is not in `metadata`. A field with no set inputs has no `metadata` object.

### Read the values

#### With the package

Use `FieldMetadata`.

```javascript
import { FieldMetadata } from 'pdfme-graphic-schema'

const fieldMetadata = new FieldMetadata()

fieldMetadata.isTrue(schema, 'locked') // true only when the value is exactly true
fieldMetadata.get(schema, 'size') // 's', 'l' or undefined
fieldMetadata.get(schema, 'note') // a string or undefined
```

- `get(schema, key)` gives the value of `metadata[key]`. If the value is not set, it gives `undefined`.
- `isTrue(schema, key)` gives `true` only when the value is exactly `true`. A missing value, `false` or a different value gives `false`.

#### Without the package

A backend that does not use the package can read the template JSON directly. Use the same rule as `isTrue`: only `true` counts as true.

```javascript
const locked = schema.metadata?.locked === true
```

If `metadata` or `locked` is missing, the value counts as not true.

### Constants

| Constant       | Value        | Use                                                               |
| -------------- | ------------ | ----------------------------------------------------------------- |
| `METADATA_KEY` | `'metadata'` | The name of the object in the field schema that holds the values. |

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
