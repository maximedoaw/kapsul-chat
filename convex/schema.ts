import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    username: v.string(),
    passwordHash: v.string(),
  }).index("by_username", ["username"]),

  rooms: defineTable({
    name: v.string(),
    creatorId: v.id("users"),
    creatorName: v.string(),
    maxParticipants: v.number(),
    durationMinutes: v.number(),
    expiresAt: v.number(), // timestamp ms
    isActive: v.boolean(),
    inviteCode: v.string(),
    participantIds: v.array(v.id("users")),
  })
    .index("by_invite_code", ["inviteCode"])
    .index("by_active", ["isActive"]),

  messages: defineTable({
    roomId: v.id("rooms"),
    senderId: v.id("users"),
    senderName: v.string(),
    content: v.string(),
    storageId: v.optional(v.id("_storage")),
    fileType: v.optional(v.string()),
  }).index("by_room", ["roomId"]),
});
