/**
 * Structured profile name: «الاسم الأول» «بن/بنت» «اسم الأب».
 *
 * In a name chain (nasab) the word is «بن» / «بنت» — «ابن» is only used at
 * the start of a name or after a break — so those are the two choices.
 */

// Must match the server's limit on PATCH /auth/me.
export const MAX_NAME_PART_LENGTH = 30;

export const LINEAGES = ['bin', 'bint'] as const;
export type Lineage = (typeof LINEAGES)[number];

export interface NameParts {
  firstName: string;
  lineage: Lineage;
  fatherName: string;
}

interface NamedUser {
  name?: string | null;
  firstName?: string | null;
  fatherName?: string | null;
  lineage?: string | null;
}

export function isLineage(value: unknown): value is Lineage {
  return value === 'bin' || value === 'bint';
}

export function cleanNamePart(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/**
 * Parts to edit for a user. Users who only have the legacy single `name`
 * (e.g. the Google account name) start with its first word as the first name.
 */
export function namePartsFromUser(
  user: NamedUser | null | undefined,
): NameParts {
  if (user?.firstName) {
    return {
      firstName: user.firstName,
      lineage: isLineage(user.lineage) ? user.lineage : 'bin',
      fatherName: user.fatherName ?? '',
    };
  }
  const firstWord = cleanNamePart(user?.name ?? '').split(' ')[0] ?? '';
  return {
    firstName: firstWord.slice(0, MAX_NAME_PART_LENGTH),
    lineage: 'bin',
    fatherName: '',
  };
}

export function composeName(
  parts: NameParts,
  lineageWord: (lineage: Lineage) => string,
): string {
  const first = cleanNamePart(parts.firstName);
  const father = cleanNamePart(parts.fatherName);
  if (!first) {
    return '';
  }
  return father ? `${first} ${lineageWord(parts.lineage)} ${father}` : first;
}

export function sameNameParts(a: NameParts, b: NameParts): boolean {
  return (
    cleanNamePart(a.firstName) === cleanNamePart(b.firstName) &&
    cleanNamePart(a.fatherName) === cleanNamePart(b.fatherName) &&
    // The lineage only matters when there is a father name to join.
    (!cleanNamePart(a.fatherName) || a.lineage === b.lineage)
  );
}

/** Name to show for a user, in the app's language. */
export function displayUserName(
  user: NamedUser | null | undefined,
  lineageWord: (lineage: Lineage) => string,
): string {
  if (user?.firstName) {
    return composeName(namePartsFromUser(user), lineageWord);
  }
  return user?.name ?? '';
}

/**
 * Starts the name with an RLM in an RTL UI, so a name typed in Latin letters
 * («Maryam بنت Imran») still reads first-name-first from the right.
 */
export function withNameDirection(name: string, rtl: boolean): string {
  return rtl && name ? `\u200F${name}` : name;
}
