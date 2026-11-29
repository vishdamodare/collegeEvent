/**
 * Who may do what in the organizer console.
 *
 * OWNER  = the organizer themself (and super admins): everything.
 * ADMIN  = "Full Edit + Team": everything except owner-only items (deleting the account, the owner's own notification prefs).
 * EDITOR = "Edit Fests only": create / edit / duplicate / archive events and open / close registration, plus read all reports.
 * VIEWER = "Reports only": read-only.
 *
 * Pure data, no imports, so it is safe to use from server actions, pages and client components alike.
 * The server is the source of truth: every mutating action calls `deny()`; hiding buttons in the UI is only a courtesy.
 */
export type TeamLevel = "OWNER" | "ADMIN" | "EDITOR" | "VIEWER";

export type Perm =
  | "events:write" // create, edit, duplicate, archive events; open/close registration
  | "attendance" // check-in scanner, marking attendance
  | "certificates" // issue certificates
  | "categories" // create / edit / archive categories
  | "college" // college profile + public page + organizer profile
  | "team" // invite / remove team members
  | "owner"; // owner-only: account deletion, notification preferences

const MATRIX: Record<Perm, TeamLevel[]> = {
  "events:write": ["OWNER", "ADMIN", "EDITOR"],
  attendance: ["OWNER", "ADMIN"],
  certificates: ["OWNER", "ADMIN"],
  categories: ["OWNER", "ADMIN"],
  college: ["OWNER", "ADMIN"],
  team: ["OWNER", "ADMIN"],
  owner: ["OWNER"],
};

export const TEAM_LEVELS: TeamLevel[] = ["OWNER", "ADMIN", "EDITOR", "VIEWER"];
export const INVITE_ROLES = ["ADMIN", "EDITOR", "VIEWER"] as const;
export type InviteRole = (typeof INVITE_ROLES)[number];

export const can = (level: TeamLevel, perm: Perm) => MATRIX[perm].includes(level);

export const NO_PERMISSION = "You don't have permission to do this. Ask your team's owner or an admin.";

/** For server actions: returns an `{ error }` result when the level lacks the permission, otherwise null. */
export const deny = (level: TeamLevel, perm: Perm) => (can(level, perm) ? null : { error: NO_PERMISSION });

export const ROLE_LABEL: Record<TeamLevel, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

/** Shown next to the role picker so the person inviting knows exactly what they are granting. */
export const ROLE_SUMMARY: Record<InviteRole, string> = {
  ADMIN: "Everything the owner can do (events, check-in, certificates, college page, team), except deleting the account.",
  EDITOR: "Create and edit events and open or close registration. Can view all reports. No check-in, certificates, college page or team.",
  VIEWER: "Can view events, participants, registrations and reports. Cannot change anything.",
};
