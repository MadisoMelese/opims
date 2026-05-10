/**
 * Central permission configuration for OPIMS.
 *
 * Every role-based decision in the frontend should reference this file.
 * Backend enforces the same rules independently via middleware/auth.js.
 *
 * Roles:
 *   administrator  — full system access
 *   registrar      — inmate intake, sentence recording, read visitations
 *   prison_officer — cell/status management, visitation approval, occupancy
 *   medical_staff  — read-only inmate profiles, full medical records
 */

export const ROLES = {
  ADMIN:   'administrator',
  REG:     'registrar',
  OFFICER: 'prison_officer',
  MEDICAL: 'medical_staff',
};

// ─── Navigation visibility ────────────────────────────────────────────────────
// Empty array = visible to all authenticated users
export const NAV_PERMISSIONS = {
  dashboard:   [],                                          // everyone
  inmates:     [],                                          // everyone
  visitations: [ROLES.ADMIN, ROLES.OFFICER],               // admin + officer only
  medical:     [ROLES.ADMIN, ROLES.MEDICAL],               // admin + medical only
  reports:     [ROLES.ADMIN, ROLES.REG, ROLES.OFFICER],    // not medical
  users:       [ROLES.ADMIN],                              // admin only
  visitorMgmt: [ROLES.ADMIN],                              // admin only
};

// ─── Inmate actions ───────────────────────────────────────────────────────────
export const CAN_REGISTER_INMATE   = [ROLES.ADMIN, ROLES.REG];
export const CAN_EDIT_INMATE       = [ROLES.ADMIN, ROLES.REG];
export const CAN_UPDATE_CELL       = [ROLES.ADMIN, ROLES.OFFICER];
export const CAN_UPDATE_STATUS     = [ROLES.ADMIN, ROLES.OFFICER];

// ─── Sentence actions ─────────────────────────────────────────────────────────
export const CAN_CREATE_SENTENCE   = [ROLES.ADMIN, ROLES.REG];
export const CAN_EDIT_SENTENCE     = [ROLES.ADMIN, ROLES.REG];
export const CAN_VIEW_SENTENCE     = [ROLES.ADMIN, ROLES.REG, ROLES.OFFICER, ROLES.MEDICAL];

// ─── Visitation actions ───────────────────────────────────────────────────────
export const CAN_BOOK_VISIT        = [ROLES.ADMIN, ROLES.OFFICER];
export const CAN_REVIEW_VISIT      = [ROLES.ADMIN, ROLES.OFFICER];
export const CAN_VIEW_VISITS       = [ROLES.ADMIN, ROLES.OFFICER];

// ─── Medical actions ──────────────────────────────────────────────────────────
export const CAN_VIEW_MEDICAL      = [ROLES.ADMIN, ROLES.MEDICAL];
export const CAN_EDIT_MEDICAL      = [ROLES.ADMIN, ROLES.MEDICAL];

// ─── Report access ────────────────────────────────────────────────────────────
export const CAN_VIEW_AUDIT_TRAIL  = [ROLES.ADMIN];
export const CAN_VIEW_POPULATION   = [ROLES.ADMIN, ROLES.REG, ROLES.OFFICER];
export const CAN_VIEW_OCCUPANCY    = [ROLES.ADMIN, ROLES.OFFICER];

// ─── User management ─────────────────────────────────────────────────────────
export const CAN_MANAGE_USERS      = [ROLES.ADMIN];

// ─── Helper ───────────────────────────────────────────────────────────────────
/**
 * Returns true if the given role is in the allowed list.
 * @param {string} role - user.role from auth store
 * @param {string[]} allowed - permission constant from above
 */
export const can = (role, allowed) => allowed.includes(role);
