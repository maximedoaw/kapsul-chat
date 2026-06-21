import React, { useState, useRef, useEffect } from "react";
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
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { useAuth } from "../lib/AuthContext";
import { Colors, Spacing, FontSize, Radius, Shadow } from "../lib/theme";
import { Id } from "../convex/_generated/dataModel";
import { useLocalSearchParams, useRouter } from "expo-router";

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

export default function ChatScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const validRoomId = roomId as Id<"rooms">;

  const { user } = useAuth();
  const router = useRouter();

  const room = useQuery(api.rooms.getRoom, validRoomId ? { roomId: validRoomId } : "skip");
  const messages = useQuery(api.messages.getMessages, validRoomId ? { roomId: validRoomId } : "skip");
  const sendMessage = useMutation(api.messages.sendMessage);
  const generateUploadUrl = useMutation(api.messages.generateUploadUrl);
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
        { text: "OK", onPress: () => router.replace("/") },
      ]);
    }
  }, [isExpired]);

  const handleSend = async () => {
    if (!text.trim() || !user || sending || !validRoomId) return;
    setSending(true);
    try {
      await sendMessage({
        roomId: validRoomId,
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

  const handleAttach = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        await handleSendFile(file.uri, file.mimeType || "application/octet-stream");
      }
    } catch (e) {
      console.log("Upload cancelled or failed", e);
    }
  };

  const handleSendFile = async (uri: string, mimeType: string) => {
    if (!user || sending || !validRoomId) return;
    setSending(true);
    try {
      const postUrl = await generateUploadUrl();
      const response = await fetch(uri);
      const blob = await response.blob();
      const uploadResult = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": mimeType },
        body: blob,
      });
      const { storageId } = await uploadResult.json();

      await sendMessage({
        roomId: validRoomId,
        senderId: user.userId,
        senderName: user.username,
        content: "Fichier joint",
        storageId,
        fileType: mimeType,
      });
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setSending(false);
    }
  };

  const handleCopyPin = async () => {
    if (!room) return;
    await Clipboard.setStringAsync(room.inviteCode);
    Alert.alert("Copié !", "Le code PIN a été copié dans le presse-papiers.");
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
            if (validRoomId) await destroyRoom({ roomId: validRoomId });
            router.replace("/");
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
          if (user && validRoomId) await leaveRoom({ roomId: validRoomId, userId: user.userId });
          router.replace("/");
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color={Colors.textPrimary} />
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

        <TouchableOpacity onPress={handleCopyPin} style={styles.shareBtn}>
          <Feather name="copy" size={18} color={Colors.accent} />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
          <Feather name="share" size={18} color={Colors.accent} />
        </TouchableOpacity>

        {isCreator && (
          <TouchableOpacity onPress={handleDestroy} style={styles.destroyBtn}>
            <Feather name="trash-2" size={18} color={Colors.danger} />
          </TouchableOpacity>
        )}
        {!isCreator && (
          <TouchableOpacity onPress={handleLeave} style={styles.destroyBtn}>
            <Feather name="log-out" size={18} color={Colors.danger} />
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
            <Feather name="message-circle" size={40} color={Colors.textTertiary} />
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
                {item.fileUrl && item.fileType?.startsWith("image/") ? (
                  <Image source={{ uri: item.fileUrl }} style={{ width: 200, height: 200, borderRadius: 8, marginBottom: item.content !== "Fichier joint" ? 8 : 0 }} contentFit="cover" />
                ) : item.fileUrl ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: item.content !== "Fichier joint" ? 8 : 0, backgroundColor: "rgba(0,0,0,0.1)", padding: 8, borderRadius: 8 }}>
                    <Feather name="file" size={24} color={isOwn ? "#fff" : Colors.textPrimary} />
                    <Text style={[styles.bubbleText, isOwn && styles.bubbleTextOwn, { fontSize: 14, fontStyle: "italic" }]}>Fichier joint</Text>
                  </View>
                ) : null}
                {item.content !== "Fichier joint" && (
                  <Text style={[styles.bubbleText, isOwn && styles.bubbleTextOwn]}>
                    {item.content}
                  </Text>
                )}
              </View>
            </View>
          );
        }}
      />

      {/* Input */}
      {!isExpired && (
        <View style={styles.inputArea}>
          <TouchableOpacity onPress={handleAttach} style={styles.attachBtn} disabled={sending}>
            <Feather name="paperclip" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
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
            <Feather name="arrow-up" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {isExpired && (
        <View style={styles.expiredBanner}>
          <Text style={styles.expiredText}>⏰ Cette room a expiré</Text>
          <TouchableOpacity onPress={() => router.replace("/")}>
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
  attachBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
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
