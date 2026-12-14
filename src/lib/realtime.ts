import { createRealtime, rawSql } from "@neon/realtime/server";

export type CheckInRow = { id: string; checkedIn: boolean; checkedInAt: Date | string | null };

let cachedRealtime: ReturnType<typeof createRealtime> | null = null;

/**
 * Lazily initialize Neon Realtime at request time so Preview builds without
 * NEON_REALTIME_SECRET do not crash while collecting Next.js page data.
 */
export function getRealtime() {
  if (cachedRealtime) return cachedRealtime;
  const secret = process.env.NEON_REALTIME_SECRET;
  const dbUrl = process.env.DATABASE_URL;
  if (!secret || !dbUrl) return null;
  const db = new URL(dbUrl).pathname.slice(1);
  cachedRealtime = createRealtime({ secret, db });
  return cachedRealtime;
}

/** Live check-in status of ONE ticket. The join on StudentProfile.userId means only the ticket's owner gets a row. */
export const ticketCheckInQuery = (ticketId: string, userId: string) =>
  rawSql<CheckInRow>(
    `SELECT r.id, r."checkedIn", r."checkedInAt" FROM "Registration" r
     INNER JOIN "Ticket" t ON t."registrationId" = r.id
     INNER JOIN "StudentProfile" s ON s.id = t."studentId"
     WHERE t.id = $1 AND s."userId" = $2`,
    [ticketId, userId]
  );
