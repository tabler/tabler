// The shape of a `<name>.meta.ts` file next to a component in shared/ui/: what
// a caller has to know that the Props interface cannot say. Read by people and
// agents before they use the component, and by the design system validator.

/** A case where the component is the wrong choice, or is used the wrong way. */
export interface MisuseCase {
  /** a class written as `class="…"` is refused even when DESIGN.md allows it; "inside `Parent`" limits that to one parent */
  when: string
  why: string
  /** what to write instead, ready to copy where possible */
  instead: string
}

/** Numbers the validator can check. A new kind of limit needs a check there first. */
export interface ComponentLimits {
  /** longest label, in characters, as a literal string */
  maxLabelChars?: number
  /** how many times a prop may have this value in one file */
  maxPerView?: { prop: string; value: string; max: number }
}

export interface ComponentMeta {
  /** the file name without `.astro` */
  component: string
  whenNotToUse: MisuseCase[]
  limits?: ComponentLimits
  /** other names people look the component up by */
  aliases?: string[]
  /** classes that mean this component was written by hand, as `.btn` */
  replaces?: string[]
  /** a call that follows the rules, taken from a real page */
  example: string
  /** classes a caller may add on top of the list in DESIGN.md; `*` matches any ending */
  allowedClasses?: string[]
  /** style keys a caller may set on top of the list in DESIGN.md */
  allowedStyles?: string[]
}
