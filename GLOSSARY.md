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
An element whose click (or other event) creates or drives a Plugin instance on a target, such as `data-bs-toggle="dialog"`. A Plugin declares its Triggers with its Registration; it does not listen on the document itself.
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

## Layers

**Overlay**:
A `<dialog>` that is open over the page, such as a Dialog, a Drawer, a lightbox or a sidebar below its breakpoint. A sidebar that stands in the page as a column is not an Overlay.
_Avoid_: panel, dialog (a Dialog is one kind of Overlay), modal

**Popup**:
An element a **Plugin** opens next to the element it belongs to, such as a tooltip, a calendar or a menu. A Popup that belongs to an element in an **Overlay** closes with that Overlay.
_Avoid_: floating layer, panel, flyout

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

**Bundle manifest**:
The list of Bundles and Entries the package ships, in `core/bundles.json`. The build, the size budget, the SRI hashes and the CDN tags in the docs all read it.
_Avoid_: bundle list, build config

## Bootstrap 6 compatibility

**Bootstrap 6 compatibility**:
The promise that markup and JavaScript written for Bootstrap 6 work on Tabler without changes. Tabler is a superset: every name of Bootstrap 6 exists in Tabler, and Tabler's own names and the names kept from 1.x live next to them.
_Avoid_: parity, port, Bootstrap 6 support

**Compatibility surface**:
The three kinds of names the promise covers: classes with their markup structure, the JavaScript API (data attributes, events, options, methods, exports) and the custom properties read at runtime. The Sass API is outside of it.
_Avoid_: public API (that also covers Tabler's own names), contract

**Reference version**:
The one release of Bootstrap 6 that compatibility is measured against. It changes only on purpose, when a newer release is reviewed.
_Avoid_: upstream, latest Bootstrap

**Deviation**:
A name of the Reference version that Tabler leaves out or defines differently on purpose. Each one is listed in the Baseline of the compatibility Gate.
_Avoid_: exception, gap (a gap is a missing name nobody decided on)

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
A third-party library from `core/libs.json` that a page asks for by name, such as `fullcalendar`. The layout loads its files; the page never writes the tags itself.
_Avoid_: vendor, plugin (a Plugin is a Tabler JavaScript class), dependency

**Docs menu**:
The tree of documentation pages in `shared/data/docs.json`: sections, their groups, and the pages of each group. It sets the sidebar, the previous and next links, the breadcrumb names and the reading order of `llms.txt`.
_Avoid_: sidebar (the sidebar is one place the Docs menu is shown), docs navigation, docs tree
