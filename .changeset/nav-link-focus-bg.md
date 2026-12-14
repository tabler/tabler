---
"@tabler/core": patch
---

Fixed `.nav-link` keeping its hover background after a click: the background now shows on `:hover` and `:focus-visible` instead of `:focus`. `.nav-underline` links no longer get a hover background, like `.nav-bordered`; their active link is now `--primary` and hover darkens the text to `--body-color` (`$nav-underline-link-hover-color`).
