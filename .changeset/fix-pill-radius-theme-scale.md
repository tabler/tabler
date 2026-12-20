---
"@tabler/core": patch
---

Fixed round elements (notification dots, avatars, status dots, pill buttons and badges) turning square with `data-bs-theme-radius="0"`. The pill radius is no longer multiplied by the theme radius scale. Switches, range inputs, the password strength meter and step progress now use `--tblr-border-radius-xl`, so they follow the theme radius like the progress bar does.
