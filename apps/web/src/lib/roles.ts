export const STAFF_ROLES = ['admin', 'moderator', 'support', 'finance'] as const;

export function isStaffRole(role: string | null | undefined): boolean {
  return Boolean(role && (STAFF_ROLES as readonly string[]).includes(role));
}
