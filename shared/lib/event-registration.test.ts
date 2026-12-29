import { describe, expect, it } from 'vitest'
import { event, findPromo, findTicket, hotel, MAX_DINNER_GUESTS, nightsBetween, summarize, tickets, validateRegistration, workshops, type RegistrationFields, type RegistrationInput } from './event-registration'

const base: RegistrationInput = { ticketId: 'standard', workshopIds: [], dinner: false, guests: 0, checkIn: '', checkOut: '', promo: '' }

const validFields: RegistrationFields = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  ticketId: 'standard',
  hasStudentId: false,
  accommodation: false,
  checkIn: '',
  checkOut: '',
  acceptedConduct: true,
}

describe('data', () => {
  it('keeps the hotel window around the event', () => {
    expect(hotel.window_start < event.start).toBe(true)
    expect(hotel.window_end > event.end).toBe(true)
  })

  it('schedules every workshop inside the event', () => {
    for (const workshop of workshops) {
      expect(workshop.day >= event.start && workshop.day <= event.end).toBe(true)
    }
  })

  it('lists each ticket once', () => {
    expect(new Set(tickets.map((ticket) => ticket.id)).size).toBe(tickets.length)
  })
})

describe('nightsBetween', () => {
  it('counts the nights between two dates', () => {
    expect(nightsBetween('2027-09-13', '2027-09-16')).toBe(3)
  })

  it('is zero when a date is missing or the order is wrong', () => {
    expect(nightsBetween('', '2027-09-16')).toBe(0)
    expect(nightsBetween('2027-09-16', '2027-09-14')).toBe(0)
    expect(nightsBetween('2027-09-14', '2027-09-14')).toBe(0)
  })
})

describe('findPromo', () => {
  it('ignores case and spaces', () => {
    expect(findPromo(' early10 ')?.percent).toBe(10)
  })

  it('returns nothing for an unknown code', () => {
    expect(findPromo('NOPE')).toBeUndefined()
  })
})

describe('summarize', () => {
  it('prices the ticket plus VAT', () => {
    const summary = summarize(base)
    expect(summary.net).toBe(299)
    expect(summary.vat).toBe(59.8)
    expect(summary.total).toBe(358.8)
  })

  it('adds the chosen workshops', () => {
    const summary = summarize({ ...base, workshopIds: ['accessibility', 'web-performance'] })
    expect(summary.net).toBe(299 + 160)
  })

  it('includes workshops and dinner in the VIP ticket', () => {
    const summary = summarize({ ...base, ticketId: 'vip', workshopIds: workshops.map((workshop) => workshop.id), dinner: true })
    expect(summary.net).toBe(599)
  })

  it('charges guests only when the dinner is on', () => {
    expect(summarize({ ...base, guests: 2 }).net).toBe(299)
    expect(summarize({ ...base, dinner: true, guests: 2 }).net).toBe(299 + 60 + 120)
  })

  it('caps the dinner guests', () => {
    const summary = summarize({ ...base, dinner: true, guests: 50 })
    expect(summary.net).toBe(299 + 60 + MAX_DINNER_GUESTS * 60)
  })

  it('takes the promo off everything but the hotel', () => {
    const summary = summarize({ ...base, promo: 'TEAM20', checkIn: '2027-09-13', checkOut: '2027-09-15' })
    expect(summary.discount).toBe(59.8)
    expect(summary.net).toBe(299 - 59.8 + 2 * hotel.rate)
  })

  it('leaves out an hotel stay with impossible dates', () => {
    const summary = summarize({ ...base, checkIn: '2027-09-16', checkOut: '2027-09-14' })
    expect(summary.hotelLines).toHaveLength(0)
    expect(summary.nights).toBe(0)
  })

  it('is empty for an unknown ticket', () => {
    const summary = summarize({ ...base, ticketId: 'nope' })
    expect(summary.lines).toHaveLength(0)
    expect(summary.total).toBe(0)
  })
})

describe('validateRegistration', () => {
  it('passes a complete form', () => {
    expect(validateRegistration(validFields)).toEqual([])
  })

  it('asks for the name, a real email and the code of conduct', () => {
    const errors = validateRegistration({ ...validFields, firstName: ' ', email: 'ada@', acceptedConduct: false })
    expect(errors).toHaveLength(3)
  })

  it('needs a student ID for the student ticket only', () => {
    expect(findTicket('student')?.requires_student_id).toBe(true)
    expect(validateRegistration({ ...validFields, ticketId: 'student' })).toHaveLength(1)
    expect(validateRegistration({ ...validFields, ticketId: 'student', hasStudentId: true })).toEqual([])
  })

  it('needs both hotel dates when accommodation is on', () => {
    expect(validateRegistration({ ...validFields, accommodation: true })).toHaveLength(1)
    expect(validateRegistration({ ...validFields, accommodation: true, checkIn: '2027-09-13', checkOut: '2027-09-15' })).toEqual([])
  })
})
