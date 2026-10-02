/**
 * Tiny className combiner — merges strings and ignores falsy values.
 * Keeps components clean without pulling in an external dependency.
 *
 * @param {...(string | false | null | undefined)} classes
 * @returns {string}
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default cn;
