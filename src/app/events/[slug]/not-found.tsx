import { getSimilarUpcomingEvents } from "@/actions/events";
import { ExpiredEventView } from "@/components/events/ExpiredEventView";

export default async function EventNotFound() {
  let similarEvents: Awaited<ReturnType<typeof getSimilarUpcomingEvents>> = [];
  try {
    similarEvents = await getSimilarUpcomingEvents(undefined, undefined, 6);
  } catch {
    similarEvents = [];
  }

  return <ExpiredEventView similarEvents={similarEvents} />;
}
