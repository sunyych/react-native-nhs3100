/**
 * Time utilities for timestamp conversion
 */

/**
 * Convert Date to Unix timestamp (seconds)
 */
export function dateToUnixTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

/**
 * Convert Unix timestamp (seconds) to Date
 */
export function unixTimestampToDate(timestamp: number): Date {
  return new Date(timestamp * 1000);
}

/**
 * Convert seconds to TimeSpan object
 */
export function secondsToTimeSpan(seconds: number): {
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
} {
  return {
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
    totalSeconds: seconds,
  };
}

/**
 * Convert TimeSpan object to seconds
 */
export function timeSpanToSeconds(timeSpan: {
  hours?: number;
  minutes?: number;
  seconds?: number;
  totalSeconds?: number;
}): number {
  if (timeSpan.totalSeconds !== undefined) {
    return timeSpan.totalSeconds;
  }
  const hours = timeSpan.hours || 0;
  const minutes = timeSpan.minutes || 0;
  const seconds = timeSpan.seconds || 0;
  return hours * 3600 + minutes * 60 + seconds;
}
