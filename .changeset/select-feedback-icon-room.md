---
"@tabler/core": patch
---

Fixed the room a validated `.form-select` (and combobox) reserves for its feedback icon: it followed Bootstrap's larger icon size, leaving a gap between the text and the icon Tabler draws at the size of the field icons. A custom `$form-select-feedback-icon-size` now sets both the room and the icon drawn in it.
