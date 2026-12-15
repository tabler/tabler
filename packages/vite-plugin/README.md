# @tabler/vite-plugin

A Vite plugin that removes the rules your project does not use from the Tabler stylesheets. It runs in `vite build` only; the dev server serves the full CSS.

An app of eight pages of the Tabler demo goes from 96 kB to 56 kB of gzipped CSS. The more components you use, the less there is to remove.

## Usage

```js
// vite.config.js
import tabler from '@tabler/vite-plugin'

export default {
  plugins: [tabler()],
}
```

Import the stylesheet from the package, as usual:

```js
import '@tabler/core/dist/css/tabler.min.css'
```

An `@import` in a stylesheet of your own works too:

```css
@import '@tabler/core/dist/css/tabler.min.css';
```

> [!IMPORTANT]
> By default the plugin only reads `index.html` and the files under `src/`. A class that is used only in a file outside them, for example in `app/`, `pages/`, `views/` or `resources/`, is removed from the CSS, and the plugin cannot warn about it. If your templates live elsewhere, set [`content`](#templates-outside-src) so that it covers every file that holds a class name. The build log prints how many files were scanned.

## How it works

1. The plugin reads your source files and collects every word that could be a class name.
2. It reads `dist/purge-manifest.json` from the `@tabler/core` you have installed. The file lists the classes each component adds at runtime, such as `.modal-backdrop` or `.tooltip-inner`. A component counts as used when your sources hold its name, for example `data-bs-toggle="modal"` or `new Modal()`.
3. A rule stays when every class in its selector is in your sources or belongs to a component you use.

Custom properties, `@keyframes`, `@font-face`, and selectors without a class are never removed. `tabler-vendors.css` is left as it is, because it styles the markup of third-party libraries.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `string[]` | `['index.html', 'src/**/*.{html,htm,js,jsx,mjs,cjs,ts,tsx,vue,svelte,astro,md,mdx}']` | Globs of the files that hold class names, from the Vite root. |
| `safelist` | `(string \| RegExp)[]` | `[]` | Classes to keep although no source file holds them. |
| `components` | `string[]` | `[]` | Components to treat as used, by their name in the manifest. |

### Templates outside `src/`

```js
tabler({
  content: ['resources/views/**/*.blade.php', 'resources/js/**/*.{js,vue}'],
})
```

### Classes built at runtime

The plugin cannot see a class that is put together in a script. Add it to `safelist`:

```js
// <span class={`badge bg-${color}-lt`}>
tabler({
  safelist: [/^bg-\w+-lt$/],
})
```

The same goes for class names that come from an API or a CMS.

## Limits

- Only the CSS files of `@tabler/core/dist/css/` are processed. A stylesheet you compile yourself from `@tabler/core/scss` is not.
- With `css.transformer: 'lightningcss'`, import Tabler from a script. Lightning CSS inlines an `@import` itself, so the plugin does not see the file.
- An import with `?raw` gives the full stylesheet as text.
- Only the classes written directly in a selector decide. A class inside `:not()`, `:is()`, `:where()` or `:has()` never removes a rule, so a few rules stay that a stricter purge would drop.
- The purged CSS has no source map. Vite does not write source maps for CSS in a build, and the plugin does not run in the dev server.
- When `@tabler/core` has no manifest, or no file matches `content`, the plugin prints a warning and leaves the CSS as it is.
