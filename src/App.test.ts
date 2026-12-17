import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { activities, candidateDates, itineraries, proposedDates, proposedItinerary } from './types'

describe('seed trip content', () => {
  it('keeps Andretti as an alternate', () => {
    expect(activities.find(activity => activity.id === 'andretti')?.tier).toBe('alternate')
  })

  it('includes the State Fair as a date-bound flagship option', () => {
    const fair = activities.find(activity => activity.id === 'state-fair')
    expect(fair?.tier).toBe('flagship')
    expect(fair?.seasonal).toContain('Fall 2027')
  })

  it('includes the approved seasonal and dining expansion', () => {
    const ids = activities.map(activity => activity.id)
    expect(ids).toEqual(expect.arrayContaining([
      'scarborough', 'mustang-magic', 'goodguys',
      'lonesome-dove', 'the-mexican', 'fearings', 'pappas-bros', 'cattlemens', 'whataburger',
    ]))
  })

  it('includes the new adventures, landmarks, and food tour', () => {
    const ids = activities.map(activity => activity.id)
    expect(ids).toEqual(expect.arrayContaining([
      'mountain-bike', 'helicopter-tour', 'ifly', 'activate', 'ebike-tour',
      'museum-illusions', 'sixth-floor', 'go-ape', 'att-stadium-tour', 'reunion-tower', 'uptown-eats',
    ]))
  })

  it('includes the latest participant-requested catalog additions', () => {
    const ids = activities.map(activity => activity.id)
    expect(ids).toEqual(expect.arrayContaining([
      'chapel-thanksgiving', 'national-videogame-museum', 'escape-game', 'katy-trail',
      'buc-ees', 'fowling', 'future-flight', 'horseback', 'smash-n-bash', 'summit-climbing',
      'moviehouse-eatery',
    ]))
    expect(ids).not.toContain('public-school-214')
  })

  it('models Zero-G and skydiving as an either-or slot', () => {
    expect(itineraries.find(itinerary => itinerary.id === 'premium')?.days[1].stops[0]).toMatch(/Zero-G OR Skydiving/)
  })

  it('publishes the proposed phase-two itinerary and its alternates', () => {
    expect(proposedItinerary.days).toHaveLength(3)
    expect(proposedItinerary.days.flatMap(day => day.stops)).toEqual(expect.arrayContaining([
      'iFLY Indoor Skydiving', 'Activate Games Southlake', 'Six Flags Over Texas',
      'Medieval Times dinner tournament', 'Go Ape Plano zipline + ropes course', 'National Videogame Museum',
    ]))
    expect(proposedItinerary.days.every(day => day.alternate)).toBe(true)
  })

  it('offers the four Thursday-Saturday phase-two date windows', () => {
    expect(proposedDates.map(option => [option.start, option.end])).toEqual([
      ['2027-04-15', '2027-04-17'],
      ['2027-05-06', '2027-05-08'],
      ['2027-06-24', '2027-06-26'],
      ['2027-10-07', '2027-10-09'],
    ])
  })

  it('provides distinct candidate dates across multiple months', () => {
    expect(candidateDates).toHaveLength(365)
    expect(candidateDates[0]).toBe('2027-01-01')
    expect(candidateDates[candidateDates.length - 1]).toBe('2027-12-31')
    expect(candidateDates.every(date => date.startsWith('2027-'))).toBe(true)
    expect(new Set(candidateDates.map(date => date.slice(0, 7))).size).toBeGreaterThan(1)
  })

  it('has no duplicate activity IDs for Supabase vote seeding', () => {
    const ids = activities.map(activity => activity.id)
    expect(new Set(ids)).toHaveLength(ids.length)
  })

  it('seeds every activity ID that a participant can vote for', () => {
    const seed = readFileSync('supabase/seed.sql', 'utf8')
    for (const activity of activities) expect(seed).toContain(`'${activity.id}'`)
  })

  it('seeds the full availability-calendar range', () => {
    const seed = readFileSync('supabase/seed.sql', 'utf8')
    expect(seed).toContain("generate_series('2027-01-01'::date, '2027-12-31'::date")
  })

  it('documents the per-activity voting migration', () => {
    const migration = readFileSync('supabase/activity-preferences.sql', 'utf8')
    expect(migration).toContain("'definitely', 'interested', 'no_thanks'")
  })

  it('documents the anonymous availability summary migration', () => {
    const migration = readFileSync('supabase/availability-summary.sql', 'utf8')
    expect(migration).toContain('get_availability_summary')
    expect(migration).toContain('grant execute on function public.get_availability_summary() to authenticated')
  })

  it('provides a usable cost figure for every catalog item', () => {
    for (const activity of activities) {
      expect(activity.estimate).toMatch(/\$|[Ff]ree/)
      expect(activity.estimate).not.toMatch(/\b(?:varies|tbd)\b/i)
    }
  })
})
