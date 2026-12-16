const rules = new Intl.PluralRules('en')

/** "1 Split" / "2 Splits": picks the form by the locale's plural rule. */
export function count(n: number, one: string, other: string): string {
  return `${n} ${rules.select(n) === 'one' ? one : other}`
}
