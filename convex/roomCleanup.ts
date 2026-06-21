import { internalMutation } from "./_generated/server";

export const destroyExpiredRooms = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const activeRooms = await ctx.db
      .query("rooms")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();

    for (const room of activeRooms) {
      if (room.expiresAt <= now) {
        await ctx.db.patch(room._id, { isActive: false });
      }
    }
  },
});
