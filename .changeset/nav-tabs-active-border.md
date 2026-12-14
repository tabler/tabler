---
"@tabler/core": patch
---

Fixed the active `.nav-tabs` link drawing a border along its bottom edge: `$nav-tabs-link-active-border-color` now uses the tab background for the bottom side, so the active tab opens into the content below. Inside a `.card` the active tab takes the card background instead of the page background.
