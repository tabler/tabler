// Renamed/moved docs pages; add an entry whenever a docs URL changes.
// Shared by astro.config.mjs (real HTTP redirects) and middleware.ts (which
// must let these urls fall through instead of rewriting them to `.md`).

type Redirect = { status: 301; destination: string }

export const redirects: Record<string, Redirect> = {
  '/ui/base/markdown': { status: 301, destination: '/ui/base/prose' },
  // Payments became its own product section, like icons/illustrations/emails;
  // the old plugin page's content lives on /payments/css, keeping anchors valid.
  '/ui/plugins/payments': { status: 301, destination: '/payments/css' },
  // Flags followed Payments into its own section in 1.7.
  '/ui/plugins/flags': { status: 301, destination: '/flags/css' },
  // Tom Select left in 2.0, the combobox replaces it.
  '/ui/plugins/advanced-select': { status: 301, destination: '/ui/forms/combobox' },
  // The color picker is a Tabler plugin since 1.7, not a third-party library.
  '/ui/plugins/color-picker': { status: 301, destination: '/ui/forms/color-picker' },
  // @tabler/icons-eps is no longer maintained; PDF is the vector format to use.
  '/icons/static-files/eps': { status: 301, destination: '/icons/static-files/pdf' },
  // Tag became an alias of Chip in 2.0.
  '/ui/components/tag': { status: 301, destination: '/ui/components/chip' },
  // The page covers skills as well as llms.txt, so it took the broader name.
  '/ui/getting-started/llms': { status: 301, destination: '/ui/getting-started/ai' },
  // The Dropdown became the Menu in 2.0.
  '/ui/components/dropdown': { status: 301, destination: '/ui/components/menu' },
  // The Offcanvas became the Drawer in 2.0.
  '/ui/components/offcanvas': { status: 301, destination: '/ui/components/drawer' },
  // pre-Astro plural slugs, still present in the Google index and backlinks
  ...Object.fromEntries(
    [
      ['alerts', 'alert'],
      ['avatars', 'avatar'],
      ['badges', 'badge'],
      ['buttons', 'button'],
      ['cards', 'card'],
      ['dropdowns', 'menu'],
      ['icons', 'icon'],
      ['modal', 'dialog'],
      ['modals', 'dialog'],
      ['ribbons', 'ribbon'],
      ['spinners', 'spinner'],
      ['statuses', 'status'],
      ['steps', 'step'],
      ['tables', 'table'],
      ['tabs', 'tab'],
      ['timelines', 'timeline'],
      ['toasts', 'toast'],
      ['tooltips', 'tooltip'],
    ].map(([from, to]): [string, Redirect] => [`/ui/components/${from}`, { status: 301, destination: `/ui/components/${to}` }]),
  ),
  // Components that need a third-party library moved to /ui/plugins/.
  ...Object.fromEntries(['autosize', 'chart', 'countup', 'fullcalendar', 'inline-player', 'lightbox', 'range-slider', 'signature', 'vector-map', 'wysiwyg'].map((slug): [string, Redirect] => [`/ui/components/${slug}`, { status: 301, destination: `/ui/plugins/${slug}` }])),
  // Pre-Astro plural urls for two of those pages, sent straight to the new home.
  '/ui/components/charts': { status: 301, destination: '/ui/plugins/chart' },
  '/ui/components/vector-maps': { status: 301, destination: '/ui/plugins/vector-map' },
  // Old slugs the search index and backlinks still hold: the editor page was
  // named after TinyMCE, and the navs page had a typo in its url.
  '/ui/components/tinymce': { status: 301, destination: '/ui/plugins/wysiwyg' },
  '/ui/layout/navs-tabls': { status: 301, destination: '/ui/layout/navs-tabs' },
  // Dropzone became a native form plugin and moved next to the other form pages.
  '/ui/plugins/dropzone': { status: 301, destination: '/ui/forms/dropzone' },
  '/ui/components/dropzone': { status: 301, destination: '/ui/forms/dropzone' },
  // The form- prefix was redundant inside /ui/forms/.
  '/ui/forms/form-elements': { status: 301, destination: '/ui/forms/elements' },
  '/ui/forms/form-fieldset': { status: 301, destination: '/ui/forms/fieldset' },
  '/ui/forms/form-floating': { status: 301, destination: '/ui/forms/floating-labels' },
  '/ui/forms/form-helpers': { status: 301, destination: '/ui/forms/helpers' },
  // The quantity stepper was renamed before 1.7 shipped; `stepper` is the v6 wizard component.
  '/ui/forms/stepper': { status: 301, destination: '/ui/forms/number-input' },
  '/ui/forms/form-selectboxes': { status: 301, destination: '/ui/forms/select-group' },
  '/ui/forms/form-image-check': { status: 301, destination: '/ui/forms/image-check' },
  '/ui/forms/form-color-check': { status: 301, destination: '/ui/forms/color-check' },
  '/ui/forms/form-select-tomselect': { status: 301, destination: '/ui/forms/combobox' },
  '/ui/forms/form-colorpicker': { status: 301, destination: '/ui/forms/color-picker' },
  '/ui/forms/form-datepicker': { status: 301, destination: '/ui/plugins/date-picker' },
  '/ui/forms/form-input-mask': { status: 301, destination: '/ui/plugins/input-mask' },
  '/ui/forms/form-validation': { status: 301, destination: '/ui/forms/validation' },
  // Illustrations and Emails lost their "introduction" wrapper.
  '/illustrations/introduction': { status: 301, destination: '/illustrations' },
  '/illustrations/introduction/preview': { status: 301, destination: '/illustrations/preview' },
  '/illustrations/introduction/contents': { status: 301, destination: '/illustrations/contents' },
  '/illustrations/introduction/customization': { status: 301, destination: '/illustrations/customization' },
  '/illustrations/introduction/license': { status: 301, destination: '/illustrations/license' },
  '/emails/introduction': { status: 301, destination: '/emails' },
  '/emails/introduction/contents': { status: 301, destination: '/emails/contents' },
  '/emails/introduction/compiled-html': { status: 301, destination: '/emails/compiled-html' },
  '/emails/introduction/source-html': { status: 301, destination: '/emails/source-html' },
}
