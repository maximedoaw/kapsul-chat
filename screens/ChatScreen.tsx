import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Share,
} from "react-native";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "../lib/AuthContext";
import { Colors, Spacing, FontSize, Radius, Shadow } from "../lib/theme";
import { Id } from "../../convex/_generated/dataModel";

type Screen = "home" | "create" | "join" | "chat";

interface Props {
  roomId: Id<"rooms">;
  onNavigate: (screen: Screen, params?: any) => void;
}

function useCountdown(expiresAt: number | undefined) {
  const [remaining, setRemaining] = useState<number>(0);

  useEffect(() => {
    if (!expiresAt) return;
    const update = () => {
      const diff = Math.max(0, expiresAt - Date.now());
      setRemaining(diff);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  return remaining;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00";
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}j ${h % 24}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  const ss = s % 60;
  return `${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export default function ChatScreen({ roomId, onNavigate }: Props) {
  const { user } = useAuth();
  const room = useQuery(api.rooms.getRoom, { roomId });
  const messages = useQuery(api.messages.getMessages, { roomId });
  const sendMessage = useMutation(api.messages.sendMessage);
  const destroyRoom = useMutation(api.rooms.destroyRoom);
  const leaveRoom = useMutation(api.rooms.leaveRoom);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  const remaining = useCountdown(room?.expiresAt);
  const isExpired = remaining === 0 || !room?.isActive;
  const isCreator = room?.creatorId === user?.userId;
  const isUrgent = remaining < 60000 && remaining > 0; // less than 1 min

  // Auto-scroll on new messages
  useEffect(() => {
    if (messages && messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages?.length]);

  // If room expired, go back home
  useEffect(() => {
    if (isExpired && room !== undefined) {
      Alert.alert("Room expirée", "Cette room a été automatiquement supprimée.", [
        { text: "OK", onPress: () => onNavigate("home") },
      ]);
    }
  }, [isExpired]);

  const handleSend = async () => {
    if (!text.trim() || !user || sending) return;
    setSending(true);
    try {
      await sendMessage({
        roomId,
        senderId: user.userId,
        senderName: user.username,
        content: text.trim(),
      });
      setText("");
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setSending(false);
    }
  };

  const handleShare = async () => {
    if (!room) return;
    await Share.share({
      message: `Rejoins ma room KAPSUL "${room.name}" avec le code : ${room.inviteCode}`,
    });
  };

  const handleDestroy = () => {
    Alert.alert(
      "Détruire la room ?",
      "Tous les messages seront perdus définitivement.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Détruire",
          style: "destructive",
          onPress: async () => {
            await destroyRoom({ roomId });
            onNavigate("home");
          },
        },
      ]
    );
  };

  const handleLeave = () => {
    Alert.alert("Quitter la room ?", "Tu pourras la rejoindre à nouveau avec le code.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Quitter",
        onPress: async () => {
          if (user) await leaveRoom({ roomId, userId: user.userId });
          onNavigate("home");
        },
      },
    ]);
  };

  if (!room) {
    return (
      <View style={styles.loading}>
        <Text style={{ color: Colors.textSecondary }}>Chargement…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: Colors.bg }}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => onNavigate("home")} style={styles.backBtn}>
          <Text style={{ fontSize: 20 }}>←</Text>
        </TouchableOpacity>

        <View style={styles.roomInfo}>
          <Text style={styles.roomName} numberOfLines={1}>
            {room.name}
          </Text>
          <Text style={styles.roomMeta}>
            {room.participantIds.length}/{room.maxParticipants} · #{room.inviteCode}
          </Text>
        </View>

        <View style={[styles.timer, isUrgent && styles.timerUrgent]}>
          <View style={[styles.timerDot, isUrgent && styles.timerDotUrgent]} />
          <Text style={[styles.timerText, isUrgent && styles.timerTextUrgent]}>
            {formatCountdown(remaining)}
          </Text>
        </View>

        <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
          <Text style={{ fontSize: 18 }}>🔗</Text>
        </TouchableOpacity>

        {isCreator && (
          <TouchableOpacity onPress={handleDestroy} style={styles.destroyBtn}>
            <Text style={{ fontSize: 16 }}>🗑</Text>
          </TouchableOpacity>
        )}
        {!isCreator && (
          <TouchableOpacity onPress={handleLeave} style={styles.destroyBtn}>
            <Text style={{ fontSize: 16 }}>🚪</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages ?? []}
        keyExtractor={(m) => m._id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={styles.emptyChatEmoji}>💬</Text>
            <Text style={styles.emptyChatText}>Aucun message. Sois le premier !</Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const isOwn = item.senderId === user?.userId;
          const prevMsg = messages?.[index - 1];
          const showSender = !prevMsg || prevMsg.senderId !== item.senderId;

          return (
            <View style={[styles.msgGroup, isOwn && styles.msgGroupOwn]}>
              {showSender && !isOwn && (
                <Text style={styles.msgSender}>{item.senderName}</Text>
              )}
              {showSender && isOwn && (
                <Text style={[styles.msgSender, styles.msgSenderOwn]}>Toi</Text>
              )}
              <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
                <Text style={[styles.bubbleText, isOwn && styles.bubbleTextOwn]}>
                  {item.content}
                </Text>
              </View>
            </View>
          );
        }}
      />

      {/* Input */}
      {!isExpired && (
        <View style={styles.inputArea}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message…"
            placeholderTextColor={Colors.textTertiary}
            style={styles.inputField}
            multiline
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={!text.trim() || sending}
            style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
          >
            <Text style={{ fontSize: 18, color: "#fff" }}>↑</Text>
          </TouchableOpacity>
        </View>
      )}

      {isExpired && (
        <View style={styles.expiredBanner}>
          <Text style={styles.expiredText}>⏰ Cette room a expiré</Text>
          <TouchableOpacity onPress={() => onNavigate("home")}>
            <Text style={styles.expiredAction}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingTop: 52,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadow.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
  },
  roomInfo: { flex: 1 },
  roomName: {
    fontSize: FontSize.md,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  roomMeta: { fontSize: 10, color: Colors.textTertiary, marginTop: 1 },
  timer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  timerUrgent: {
    backgroundColor: Colors.dangerLight,
    borderColor: "#FCCDD0",
  },
  timerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  timerDotUrgent: { backgroundColor: Colors.danger },
  timerText: { fontSize: 11, fontWeight: "600", color: Colors.textSecondary },
  timerTextUrgent: { color: Colors.danger },
  shareBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
    backgroundColor: Colors.accentLight,
  },
  destroyBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
    backgroundColor: Colors.surface2,
  },
  messagesList: {
    padding: Spacing.md,
    gap: 2,
    flexGrow: 1,
  },
  emptyChat: {
    flex: 1,
    alignItems: "center",
    paddingTop: 60,
    gap: 8,
  },
  emptyChatEmoji: { fontSize: 40 },
  emptyChatText: { fontSize: FontSize.sm, color: Colors.textTertiary },
  msgGroup: {
    marginBottom: 10,
    alignItems: "flex-start",
  },
  msgGroupOwn: { alignItems: "flex-end" },
  msgSender: {
    fontSize: FontSize.xs,
    fontWeight: "600",
    color: Colors.textTertiary,
    marginBottom: 4,
    paddingLeft: 4,
  },
  msgSenderOwn: {
    color: Colors.accentDark,
    paddingLeft: 0,
    paddingRight: 4,
  },
  bubble: {
    maxWidth: "80%",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  bubbleOther: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 6,
  },
  bubbleOwn: {
    backgroundColor: Colors.accent,
    borderBottomRightRadius: 6,
  },
  bubbleText: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  bubbleTextOwn: { color: "#fff" },
  inputArea: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  inputField: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 20,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    backgroundColor: Colors.bg,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.accent,
  },
  sendBtnDisabled: { opacity: 0.4 },
  expiredBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    backgroundColor: Colors.dangerLight,
    borderTopWidth: 1,
    borderTopColor: "#FCCDD0",
  },
  expiredText: { fontSize: FontSize.sm, color: Colors.danger, fontWeight: "600" },
  expiredAction: { fontSize: FontSize.sm, color: Colors.accent, fontWeight: "600" },
});
