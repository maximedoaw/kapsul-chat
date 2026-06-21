import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "../lib/AuthContext";
import { LogoMark, Button } from "../components/UI";
import { Colors, Spacing, FontSize, Radius, Shadow } from "../lib/theme";
import { Id } from "../../convex/_generated/dataModel";

type Screen = "home" | "create" | "join" | "chat";

interface Props {
  onNavigate: (screen: Screen, params?: any) => void;
}

function formatExpiry(expiresAt: number): string {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return "Expirée";
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}j restant${days > 1 ? "s" : ""}`;
  if (hours > 0) return `${hours}h restante${hours > 1 ? "s" : ""}`;
  return `${mins}min`;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${minutes / 60}h`;
  return `${minutes / 1440}j`;
}

const EMOJI_LIST = ["🔥", "⚡", "🌊", "🌙", "🎯", "💫", "🎪", "🌈"];
function roomEmoji(name: string) {
  return EMOJI_LIST[name.charCodeAt(0) % EMOJI_LIST.length];
}

export default function HomeScreen({ onNavigate }: Props) {
  const { user, logout } = useAuth();
  const rooms = useQuery(api.rooms.getMyRooms, user ? { userId: user.userId } : "skip");

  const activeRooms = (rooms || []).filter((r) => r.isActive && r.expiresAt > Date.now());

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <LogoMark size={36} />
          <Text style={styles.brand}>KAPSUL</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.username}>@{user?.username}</Text>
          <Text style={styles.logoutText}>Quitter</Text>
        </TouchableOpacity>
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        <Button
          label="+ Créer une room"
          onPress={() => onNavigate("create")}
          style={styles.actionBtn}
        />
        <Button
          label="Rejoindre"
          onPress={() => onNavigate("join")}
          variant="secondary"
          style={styles.actionBtn}
        />
      </View>

      {/* Rooms list */}
      {activeRooms.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>⚡</Text>
          <Text style={styles.emptyTitle}>Aucune room active</Text>
          <Text style={styles.emptyDesc}>
            Crée une room éphémère ou rejoins-en une avec un code.
          </Text>
        </View>
      ) : (
        <FlatList
          data={activeRooms}
          keyExtractor={(r) => r._id}
          contentContainerStyle={{ padding: Spacing.lg, gap: 10 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.roomCard}
              onPress={() => onNavigate("chat", { roomId: item._id })}
              activeOpacity={0.8}
            >
              <View style={styles.roomIcon}>
                <Text style={{ fontSize: 22 }}>{roomEmoji(item.name)}</Text>
              </View>
              <View style={styles.roomInfo}>
                <Text style={styles.roomName}>{item.name}</Text>
                <Text style={styles.roomMeta}>
                  {item.participantIds.length}/{item.maxParticipants} participants · {formatDuration(item.durationMinutes)}
                </Text>
              </View>
              <View style={styles.roomRight}>
                <View style={styles.timerBadge}>
                  <View style={styles.timerDot} />
                  <Text style={styles.timerText}>{formatExpiry(item.expiresAt)}</Text>
                </View>
                <Text style={styles.codeText}>{item.inviteCode}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingTop: 56,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  brand: {
    fontSize: FontSize.xl,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: Colors.textPrimary,
  },
  logoutBtn: { alignItems: "flex-end" },
  username: { fontSize: FontSize.sm, fontWeight: "600", color: Colors.accent },
  logoutText: { fontSize: FontSize.xs, color: Colors.textTertiary, marginTop: 2 },

  actions: {
    flexDirection: "row",
    gap: 10,
    padding: Spacing.lg,
  },
  actionBtn: { flex: 1 },

  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  emptyEmoji: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },

  roomCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...Shadow.sm,
  },
  roomIcon: {
    width: 48,
    height: 48,
    backgroundColor: Colors.accentLight,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  roomInfo: { flex: 1 },
  roomName: {
    fontSize: FontSize.md,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  roomMeta: { fontSize: FontSize.xs, color: Colors.textTertiary },
  roomRight: { alignItems: "flex-end", gap: 6 },
  timerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  timerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  timerText: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  codeText: {
    fontSize: 10,
    color: Colors.textTertiary,
    fontFamily: "monospace",
  },
});
