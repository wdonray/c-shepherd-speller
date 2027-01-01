/**
 * Count with its noun, pluralized: countLabel(1, 'pattern') is
 * "1 pattern", countLabel(2, 'pattern') is "2 patterns". Pass the
 * plural explicitly for nouns that do not take a plain s
 * (countLabel(2, 'class', 'classes')).
 */
export function countLabel(count: number, singular: string, plural: string = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}
