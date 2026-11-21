/** English message boundary; keeps UI copy ready for future translations. */
export function t(message: string): string {
  return message;
}

/** Format a known USD observation, preserving missing prices as unknown. */
export function money(cents: number | null): string {
  return cents === null
    ? t('Unknown')
    : new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(cents / 100);
}
