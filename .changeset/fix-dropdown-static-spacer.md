---
"@tabler/core": patch
---

Fixed the gap between a dropdown toggle and a menu placed without Popper (`data-bs-popper="static"`): the menu's 1px edge ring used the whole 1px spacer, so the menu touched the toggle. `$dropdown-spacer` is now 2px, which matches Popper's default offset.
