const DAY = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

/** The day of a post, as `Nov 28, 2026`. */
export function formatDay(date: Date): string {
    return DAY.format(date)
}
