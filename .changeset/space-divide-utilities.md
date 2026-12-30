---
"@tabler/core": major
"@tabler/preview": patch
"@tabler/docs": minor
---

Changed `.space-*` and `.divide-*` to the Bootstrap 6 utilities: `.space-*` sets a margin on the children instead of flex with `gap`, and `.divide-*` sets only the border without padding. Added responsive variants such as `.md:space-y-4` and a `child-selector` option for the utilities API.
