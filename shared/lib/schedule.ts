// Places the events of `Schedule.astro` on its scale: hours as plain numbers, and a
// lane for each event that shares its time with another one.

/** An hour of the day: `"10:30"`, or the same hour as a number, `10.5` */
export type ScheduleHour = string | number

export interface ScheduleEvent {
  title: string
  start: ScheduleHour
  end: ScheduleHour
  /** schedule-event-{color} */
  color?: string
  /** renders the event as a link */
  href?: string
  /** aria-current="true": the event in progress, or the one that is open */
  active?: boolean
}

export interface PlacedScheduleEvent extends Omit<ScheduleEvent, 'start' | 'end'> {
  start: number
  end: number
  /** place among the events that share the time, from 0 */
  lane: number
  /** how many events stand side by side */
  lanes: number
}

export function parseHour(value: ScheduleHour): number {
  const [hours, minutes = 0] = typeof value === 'number' ? [value] : value.split(':').map(Number)
  const hour = (hours ?? NaN) + minutes / 60
  if (!(hour >= 0 && hour <= 24)) {
    throw new Error(`Expected an hour from 0 to 24 or "HH:mm", got "${value}"`)
  }
  return hour
}

function clock(hour: number) {
  const total = Math.round(hour * 60)
  return { hours: Math.floor(total / 60), minutes: String(total % 60).padStart(2, '0') }
}

/** `HH:mm` for the `datetime` attribute of `<time>` */
export function hourDatetime(hour: number): string {
  const { hours, minutes } = clock(hour % 24)
  return `${String(hours).padStart(2, '0')}:${minutes}`
}

/** `10:30 AM`, or `10:30` on a 24-hour clock */
export function formatHour(hour: number, hour24 = false): string {
  if (hour24) return hourDatetime(hour)
  const { hours, minutes } = clock(hour)
  return `${hours % 12 || 12}:${minutes} ${hours % 24 < 12 ? 'AM' : 'PM'}`
}

/** Texts of both ends, with AM or PM once when it is the same: `10:00`, `11:30 AM` */
export function formatHourRange(start: number, end: number, hour24 = false): [string, string] {
  const [from, to] = [formatHour(start, hour24), formatHour(end, hour24)]
  return [!hour24 && from.slice(-2) === to.slice(-2) ? from.slice(0, -3) : from, to]
}

/** Labels of the rail, one for each hour, the last one included: `9 AM`, or `09:00` */
export function hourLabels(from: number, to: number, hour24 = false): string[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => formatHour(from + i, hour24).replace(hour24 ? '' : ':00', ''))
}

/**
 * Sorts the events by time and gives a lane to each. Events that overlap, directly or
 * through another event, form one group and share the width of the day.
 */
export function placeEvents(events: readonly ScheduleEvent[]): PlacedScheduleEvent[] {
  const sorted = events.map((event) => ({ ...event, start: parseHour(event.start), end: parseHour(event.end), lane: 0, lanes: 1 })).sort((a, b) => a.start - b.start || b.end - a.end)

  let group: PlacedScheduleEvent[] = []
  let laneEnds: number[] = []
  const closeGroup = () => {
    for (const event of group) event.lanes = laneEnds.length
    group = []
    laneEnds = []
  }

  for (const event of sorted) {
    if (event.end <= event.start) {
      throw new Error(`Schedule event "${event.title}" ends before it starts`)
    }
    if (laneEnds.every((end) => end <= event.start)) closeGroup()
    const free = laneEnds.findIndex((end) => end <= event.start)
    event.lane = free === -1 ? laneEnds.length : free
    laneEnds[event.lane] = event.end
    group.push(event)
  }
  closeGroup()

  return sorted
}
