// Google requires a full ISO 8601 date-time with a timezone offset for VideoObject.uploadDate.
const DEFAULT_OFFSET = '+05:30';
const ISO_PATTERN = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?)?$/;

export const toIsoDateTime = (value: string | Date): string => {
  // Unquoted YAML dates arrive as Date objects. Midnight UTC means no time was written.
  const text = value instanceof Date
    ? value.toISOString().replace('T00:00:00.000Z', '')
    : value.trim();
  const match = text.match(ISO_PATTERN);
  const [, date, time = '00:00:00', offset = DEFAULT_OFFSET] = match ?? [];
  const isRealDate = date !== undefined
    && !Number.isNaN(Date.parse(date))
    && new Date(date).toISOString().startsWith(date);

  if (!isRealDate || Number.isNaN(Date.parse(`${date}T${time}${offset}`))) {
    throw new Error(`Invalid date "${text}". Use YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS+05:30.`);
  }

  const timeWithSeconds = time.length === 5 ? `${time}:00` : time;
  return `${date}T${timeWithSeconds}${offset}`;
};
