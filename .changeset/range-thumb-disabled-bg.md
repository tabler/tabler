---
"@tabler/core": patch
---

Fixed the thumb of a disabled `.form-range` showing almost black: `$form-range-thumb-disabled-bg` now mixes the body colour at 40% (the strength of `--tblr-disabled-color`) with `--tblr-bg-surface`, so the thumb is a light, opaque grey and the track does not show through it.
