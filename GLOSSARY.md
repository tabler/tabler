# Tabler

Tabler is a UI framework: CSS and JavaScript in `@tabler/core`, plus the preview and docs sites that show it.

## Plugin lifecycle

**Plugin**:
A JavaScript class that attaches behaviour to one element and has at most one instance per element. Bootstrap components and Tabler's own plugins are the same kind of thing.
_Avoid_: component (in JS), widget, module

**Registration**:
The record that tells Tabler which elements a Plugin belongs to and how it starts on them. Every Plugin has one, even a Plugin that only starts from a trigger.
_Avoid_: entry, descriptor

**Attribute alias**:
The rule that every data attribute a user writes works as `data-bs-*` and as `data-tblr-*`, and that `data-tblr-*` wins when an element has both.
_Avoid_: prefix fallback, dual attribute

**Trigger**:
An element whose click (or other event) creates or drives a Plugin instance on a target, such as `data-bs-toggle="modal"`. A Plugin declares its Triggers with its Registration; it does not listen on the document itself.
_Avoid_: toggle, handler

**Page start**:
The single start of the whole page when the bundle loads, at import time, on `DOMContentLoaded` or on `load`. It includes effects that concern the whole document, such as opening a tab from the URL hash.
_Avoid_: boot, auto-init

**Root init**:
Starting Plugins for the markup under one root after the page has started, for example after a fetched fragment is added. It can be repeated and never touches anything outside the root.
_Avoid_: re-init, refresh

**Root dispose**:
Releasing every Plugin instance on the elements under one root before that markup is removed or replaced.
_Avoid_: destroy, teardown

## Stylesheet build

**Entry**:
An `.scss` file whose name does not start with an underscore. Each Entry becomes one stylesheet, such as `tabler.scss` and `tabler.css`.
_Avoid_: bundle (in CSS), source file

**Stylesheet pipeline**:
The steps that turn an Entry into the CSS that ships: Sass, the `--tblr-` prefix, vendor prefixes, the right-to-left variant and the minified variant. The build, the checks and the tests all get their CSS from it.
_Avoid_: CSS build, compile step

## JavaScript build

**Bundle**:
A JavaScript file `@tabler/core` ships in `dist/js`, built from one entry file under `core/js`. Each Bundle comes in four variants: UMD and ES module, each also minified.
_Avoid_: bundle for a stylesheet (that is an Entry), package, chunk

**Core bundle**:
`tabler-core.js`: the main Bundle without the plugins. It holds the Bootstrap components, the theme and `init()` / `dispose()`. A page loads it instead of `tabler.js`.
_Avoid_: base bundle, slim build

**Plugin bundle**:
A Bundle that holds one plugin `tabler.js` also has, such as `tabler-datepicker.js`. It is loaded after the Core bundle and adds its class to the `tabler` global. Every plugin has one. A Plugin bundle that uses the plugin of another lists it under `needs` in the Bundle manifest and does not carry a copy.
_Avoid_: add-on (that is a Bundle for a component `tabler.js` does not have, such as `tabler-map.js`)

**Shared module**:
`tabler-base.esm.js`: the code the ES module builds of the Core bundle and the Plugin bundles have in common. They import it. It is not an entry point and has no UMD build.
_Avoid_: chunk, base bundle

**Bundle manifest**:
The list of Bundles and Entries the package ships, in `core/bundles.json`. The build, the size budget, the SRI hashes and the CDN tags in the docs all read it.
_Avoid_: bundle list, build config

## Gates

**Gate**:
A check that fails the build when it finds a kind of problem nothing else reports, such as a dangling custom property or a name the last release shipped and the build dropped.
_Avoid_: linter (a Gate reads built output or the whole tree, not one file's style), validator

**Baseline**:
The list of findings a Gate already knows about, kept in a text file next to it. A finding that is not listed fails the Gate, and so does a listed entry that is no longer found.
_Avoid_: allowlist, ignore list, snapshot

## Pages

**Class reference**:
The list of classes a component ships, written by hand in the `classnames` front matter of its docs page and shown as a table at the end of the page. A Gate compares it with the stylesheets.
_Avoid_: class list, class table, API reference

**Preview menu**:
The navigation of the preview site, from `shared/data/menu.json`. The entry whose url is the page being shown is the active one; a page does not name its own entry.
_Avoid_: navbar menu, sidebar menu (both render the same Preview menu), nav

**Page library**:
A third-party library from `core/libs.json` that a page asks for by name, such as `apexcharts`. The layout loads its files; the page never writes the tags itself.
_Avoid_: vendor, plugin (a Plugin is a Tabler JavaScript class), dependency

**Docs menu**:
The tree of documentation pages in `shared/data/docs.json`: sections, their groups, and the pages of each group. It sets the sidebar, the previous and next links, the breadcrumb names and the reading order of `llms.txt`.
_Avoid_: sidebar (the sidebar is one place the Docs menu is shown), docs navigation, docs tree
