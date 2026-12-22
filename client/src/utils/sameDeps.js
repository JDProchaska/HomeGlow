/** Whether two dependency lists hold the same values, compared as React does. */
export const sameDeps = (a, b) => a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
