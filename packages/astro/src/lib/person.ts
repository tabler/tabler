/** A person as `Avatar`, `Tag` and `Toast` take it. Other fields stay reachable through the index signature. */
export interface Person {
  /** mixed in the seed data — some entries use numeric ids */
  id?: string | number
  full_name?: string
  first_name?: string
  last_name?: string
  email?: string
  photo?: string
  company?: string
  job_title?: string
  city?: string
  country?: string
  country_code?: string
  birth_date?: string
  time_zone?: string
  university?: string
  [key: string]: unknown
}
