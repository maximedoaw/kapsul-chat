import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const createRoom = mutation({
  args: {
    name: v.string(),
    creatorId: v.id("users"),
    creatorName: v.string(),
    maxParticipants: v.number(),
    durationMinutes: v.number(),
  },
  handler: async (ctx, args) => {
    const expiresAt = Date.now() + args.durationMinutes * 60 * 1000;
    let inviteCode = generateInviteCode();

    // S'assurer que le code est unique
    let existing = await ctx.db
      .query("rooms")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
      .first();
    while (existing) {
      inviteCode = generateInviteCode();
      existing = await ctx.db
        .query("rooms")
        .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
        .first();
    }

    const roomId = await ctx.db.insert("rooms", {
      name: args.name.trim(),
      creatorId: args.creatorId,
      creatorName: args.creatorName,
      maxParticipants: args.maxParticipants,
      durationMinutes: args.durationMinutes,
      expiresAt,
      isActive: true,
      inviteCode,
      participantIds: [args.creatorId],
    });

    return { roomId, inviteCode };
  },
});

export const joinRoom = mutation({
  args: {
    inviteCode: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, { inviteCode, userId }) => {
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode.toUpperCase()))
      .first();

    if (!room) throw new Error("Code invalide ou room introuvable");
    if (!room.isActive) throw new Error("Cette room a expiré");
    if (Date.now() > room.expiresAt) throw new Error("Cette room a expiré");
    if (room.participantIds.length >= room.maxParticipants && !room.participantIds.includes(userId)) {
      throw new Error("La room est pleine");
    }

    if (!room.participantIds.includes(userId)) {
      await ctx.db.patch(room._id, {
        participantIds: [...room.participantIds, userId],
      });
    }

    return { roomId: room._id };
  },
});

export const getMyRooms = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const allRooms = await ctx.db
      .query("rooms")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();

    return allRooms.filter((r) => r.participantIds.includes(userId));
  },
});

export const getRoom = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    return await ctx.db.get(roomId);
  },
});

export const getRoomByCode = query({
  args: { inviteCode: v.string() },
  handler: async (ctx, { inviteCode }) => {
    if (!inviteCode) return null;
    return await ctx.db
      .query("rooms")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode.toUpperCase()))
      .first();
  },
});

export const destroyRoom = mutation({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    await ctx.db.patch(roomId, { isActive: false });
  },
});

export const leaveRoom = mutation({
  args: {
    roomId: v.id("rooms"),
    userId: v.id("users"),
  },
  handler: async (ctx, { roomId, userId }) => {
    const room = await ctx.db.get(roomId);
    if (!room) return;
    const newParticipants = room.participantIds.filter((id) => id !== userId);
    await ctx.db.patch(roomId, { participantIds: newParticipants });
  },
});
