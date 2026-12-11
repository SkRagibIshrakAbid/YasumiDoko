import type { DateKey } from '../time'

export interface Holiday {
  date: DateKey
  /** English name. */
  name: string
  /** Name in the country's own language. */
  localName: string
}
