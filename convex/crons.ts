import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Vérifie les rooms expirées toutes les minutes
crons.interval(
  "destroy-expired-rooms",
  { minutes: 1 },
  internal.roomCleanup.destroyExpiredRooms
);

export default crons;
