import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Simple hash (pour un vrai projet, utilisez bcrypt via une action)
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

export const register = mutation({
  args: {
    username: v.string(),
    password: v.string(),
  },
  handler: async (ctx, { username, password }) => {
    const trimmed = username.trim().toLowerCase();
    if (trimmed.length < 3) throw new Error("Pseudo trop court (min. 3 caractères)");
    if (password.length < 6) throw new Error("Mot de passe trop court (min. 6 caractères)");

    const existing = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", trimmed))
      .first();

    if (existing) throw new Error("Ce pseudo est déjà pris");

    const userId = await ctx.db.insert("users", {
      username: trimmed,
      passwordHash: simpleHash(password),
    });

    return { userId, username: trimmed };
  },
});

export const login = mutation({
  args: {
    username: v.string(),
    password: v.string(),
  },
  handler: async (ctx, { username, password }) => {
    const trimmed = username.trim().toLowerCase();

    const user = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", trimmed))
      .first();

    if (!user) throw new Error("Utilisateur introuvable");
    if (user.passwordHash !== simpleHash(password)) throw new Error("Mot de passe incorrect");

    return { userId: user._id, username: user.username };
  },
});

export const getUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    return await ctx.db.get(userId);
  },
});
