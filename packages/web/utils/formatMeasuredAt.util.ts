// Format measurement dates for the dashboard using Rome time.
const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export const formatMeasuredAt = (measuredAt: number): string => {
  const parts = formatter.formatToParts(measuredAt);

  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${getPart('day')} ${getPart('month')} · ${getPart('hour')}:${getPart('minute')}:${getPart('second')}`;
};
