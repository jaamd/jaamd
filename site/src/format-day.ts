const DAY = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

/** A day as the post writes it, `2026-11-28`, as `Nov 28, 2026`. */
export function formatDay(day: string): string {
    return DAY.format(new Date(`${day}T00:00:00Z`))
}
