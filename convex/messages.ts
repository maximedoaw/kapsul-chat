import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const generateUploadUrl = mutation(async (ctx) => {
  return await ctx.storage.generateUploadUrl();
});

export const sendMessage = mutation({
  args: {
    roomId: v.id("rooms"),
    senderId: v.id("users"),
    senderName: v.string(),
    content: v.string(),
    storageId: v.optional(v.id("_storage")),
    fileType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room || !room.isActive || Date.now() > room.expiresAt) {
      throw new Error("Cette room a expiré");
    }

    await ctx.db.insert("messages", {
      roomId: args.roomId,
      senderId: args.senderId,
      senderName: args.senderName,
      content: args.content.trim(),
      storageId: args.storageId,
      fileType: args.fileType,
    });
  },
});

export const getMessages = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .order("asc")
      .collect();

    return Promise.all(
      messages.map(async (msg) => {
        return {
          ...msg,
          fileUrl: msg.storageId ? await ctx.storage.getUrl(msg.storageId) : null,
        };
      })
    );
  },
});
