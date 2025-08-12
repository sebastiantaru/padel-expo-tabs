// utils/generateName.ts

/* export function generateGameName(level?: string): string {
    switch (level) {
      case 'beginner':
        return 'Beginner Match';
      case 'intermediate':
        return 'Intermediate Match';
      case 'advanced':
        return 'Advanced Match';
      default:
        return 'Padel Game';
    }
} */

const levelNameMap: Record<string, string> = {
  beginner: 'Beginner Match',
  intermediate: 'Intermediate Match',
  advanced: 'Advanced Match',
};

export function generateGameName(level?: string): string {
  return levelNameMap[level ?? ''] ?? 'Padel Game';
}
