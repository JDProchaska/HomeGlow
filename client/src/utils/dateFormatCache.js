// One Intl.DateTimeFormat for each locale and set of options. Making one costs
// far more than using it, and the chores widget asks for today's date several
// times for every chore it draws.

const formatters = new Map();

/** A shared formatter. Throws, like Intl, for a time zone it doesn't know. */
export const cachedDateFormat = (locale, options) => {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
};
