import data from '../data/event-registration.json'

export type Ticket = (typeof data.tickets)[number]
export type Workshop = (typeof data.workshops)[number]
export type PromoCode = (typeof data.promo_codes)[number]

export const event = data.event
export const tickets = data.tickets
export const workshops = data.workshops
export const dinner = data.dinner
export const hotel = data.hotel
export const promoCodes = data.promo_codes
export const tracks = data.tracks
export const dietary = data.dietary
export const shirtSizes = data.shirt_sizes
export const VAT_RATE = data.vat_rate
export const MAX_DINNER_GUESTS = 3

export interface RegistrationInput {
  ticketId: string
  workshopIds: string[]
  dinner: boolean
  guests: number
  checkIn: string
  checkOut: string
  promo: string
}

export interface SummaryLine {
  label: string
  amount: number
}

export interface Summary {
  lines: SummaryLine[]
  hotelLines: SummaryLine[]
  discount: number
  promo: PromoCode | undefined
  net: number
  vat: number
  total: number
  nights: number
}

export function findTicket(id: string): Ticket | undefined {
  return tickets.find((ticket) => ticket.id === id)
}

export function findPromo(code: string): PromoCode | undefined {
  const normalized = code.trim().toUpperCase()
  return promoCodes.find((promo) => promo.code === normalized)
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000)
  return Number.isFinite(nights) && nights > 0 ? nights : 0
}

export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100
}

export function summarize(input: RegistrationInput): Summary {
  const ticket = findTicket(input.ticketId)
  const lines: SummaryLine[] = []

  if (ticket) lines.push({ label: `${ticket.title} ticket`, amount: ticket.price })

  if (ticket && !ticket.includes_workshops) {
    for (const workshop of workshops) {
      if (input.workshopIds.includes(workshop.id)) lines.push({ label: workshop.title, amount: workshop.price })
    }
  }

  const hasDinner = Boolean(ticket) && !ticket?.includes_dinner && input.dinner
  const extraGuests = input.dinner ? Math.min(Math.max(Math.floor(input.guests) || 0, 0), MAX_DINNER_GUESTS) : 0
  if (hasDinner) lines.push({ label: 'Gala dinner', amount: dinner.price })
  if (ticket && input.dinner && extraGuests > 0) {
    lines.push({ label: `Gala dinner guest × ${extraGuests}`, amount: extraGuests * dinner.price })
  }

  const nights = nightsBetween(input.checkIn, input.checkOut)
  const hotelLines: SummaryLine[] = nights > 0 ? [{ label: `Hotel · ${nights} ${nights === 1 ? 'night' : 'nights'}`, amount: nights * hotel.rate }] : []

  const promo = findPromo(input.promo)
  const discountable = lines.reduce((sum, line) => sum + line.amount, 0)
  const discount = promo ? roundMoney((discountable * promo.percent) / 100) : 0
  const hotelTotal = hotelLines.reduce((sum, line) => sum + line.amount, 0)
  const net = roundMoney(discountable - discount + hotelTotal)
  const vat = roundMoney(net * VAT_RATE)

  return { lines, hotelLines, discount, promo, net, vat, total: roundMoney(net + vat), nights }
}

export interface RegistrationFields {
  firstName: string
  lastName: string
  email: string
  ticketId: string
  hasStudentId: boolean
  accommodation: boolean
  checkIn: string
  checkOut: string
  acceptedConduct: boolean
}

export function validateRegistration(fields: RegistrationFields): string[] {
  const errors: string[] = []
  const ticket = findTicket(fields.ticketId)

  if (!fields.firstName.trim() || !fields.lastName.trim()) errors.push('Enter your first and last name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) errors.push('Enter a valid email address.')
  if (!ticket) errors.push('Choose a ticket.')
  if (ticket?.requires_student_id && !fields.hasStudentId) errors.push('Upload your student ID for the student ticket.')
  if (fields.accommodation && nightsBetween(fields.checkIn, fields.checkOut) === 0) errors.push('Pick the check-in and check-out dates.')
  if (!fields.acceptedConduct) errors.push('Accept the code of conduct.')

  return errors
}
