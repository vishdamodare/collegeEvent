import { createRealtime, rawSql } from "@neon/realtime/server";

export type CheckInRow = { id: string; checkedIn: boolean; checkedInAt: Date | string | null };

// Database name comes from the connection string, same as the app's own pool
const db = new URL(process.env.DATABASE_URL!).pathname.slice(1);
export const realtime = createRealtime({ secret: process.env.NEON_REALTIME_SECRET!, db });

/** Live check-in status of ONE ticket. The join on StudentProfile.userId means only the ticket's owner gets a row. */
export const ticketCheckInQuery = (ticketId: string, userId: string) =>
  rawSql<CheckInRow>(
    `SELECT r.id, r."checkedIn", r."checkedInAt" FROM "Registration" r
     INNER JOIN "Ticket" t ON t."registrationId" = r.id
     INNER JOIN "StudentProfile" s ON s.id = t."studentId"
     WHERE t.id = $1 AND s."userId" = $2`,
    [ticketId, userId]
  );
