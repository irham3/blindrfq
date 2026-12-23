/**
 * Encrypted operations cost slightly different gas from block to block and nest calls deeply, so an exact
 * estimate can run out halfway. Unused gas is not charged.
 */
export const withMargin = (estimate: bigint) => (estimate * 13n) / 10n;
