// Colore del badge score, stesse soglie della VerdictCard (PR11: file separato per react-refresh)
export const scoreBadgeClass = (score: number): string => {
  if (score >= 80) return 'bg-success-100 text-success-800 dark:bg-success-500/20 dark:text-success-300';
  if (score >= 60) return 'bg-primary-100 text-primary-800 dark:bg-primary-900/60 dark:text-primary-300';
  if (score >= 40) return 'bg-yellow-100 text-yellow-800 dark:bg-brand-amber/20 dark:text-brand-amber';
  return 'bg-danger-100 text-danger-800 dark:bg-danger-500/20 dark:text-danger-300';
};
