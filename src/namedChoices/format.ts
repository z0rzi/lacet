export const capitalised = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

export const activityCount = (count: number): string => `${count} ${count === 1 ? 'activity' : 'activities'}`
