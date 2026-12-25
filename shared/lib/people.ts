// Demo-data access for people.json. Lives in the demo/lib layer so ui
// primitives (Avatar) stay data-free — call sites pass resolved objects via
// the `person` prop instead. The json→Person assertion lives here, once;
// consumers import the typed `people` array instead of re-casting the json.
import type { Person } from '@tabler/astro/lib/person'
import peopleData from '../data/people.json'

export type { Person }

export const people = peopleData as Person[]

export function personById(id: number): Person | undefined {
  return people[id - 1]
}
