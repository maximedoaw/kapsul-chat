import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  ScrollView,
} from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useAuth } from "../lib/AuthContext";
import { Button, Card } from "../components/UI";
import { Colors, Spacing, FontSize, Radius, Shadow } from "../lib/theme";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

export default function JoinRoomScreen() {
  const { user } = useAuth();
  const joinRoom = useMutation(api.rooms.joinRoom);
  const router = useRouter();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const isComplete = code.length === 6;

  const roomPreview = useQuery(
    api.rooms.getRoomByCode,
    isComplete ? { inviteCode: code } : "skip"
  );

  const handleCodeChange = (val: string) => {
    const cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setCode(cleaned);
  };

  const handleJoin = async () => {
    if (!isComplete || !user) return;
    setLoading(true);
    try {
      const result = await joinRoom({ inviteCode: code, userId: user.userId });
      router.replace({ pathname: "/chat", params: { roomId: result.roomId } });
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={styles.container}>
      {/* Back */}
      <TouchableOpacity onPress={() => router.back()} style={styles.back}>
        <Feather name="arrow-left" size={20} color={Colors.textSecondary} />
      </TouchableOpacity>

      <Text style={styles.eyebrow}>REJOINDRE</Text>
      <Text style={styles.title}>Entre le code d'invitation</Text>
      <Text style={styles.subtitle}>Demande le code à 6 caractères à l'hôte de la room.</Text>

      {/* PIN input */}
      <View style={{ marginBottom: Spacing.xl }}>
        <TextInput
          value={code}
          onChangeText={handleCodeChange}
          maxLength={6}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="Ex: A1B2C3"
          placeholderTextColor={Colors.textTertiary}
          style={styles.simpleInput}
        />
      </View>

      {/* Room preview */}
      {isComplete && roomPreview && (
        <Card style={styles.preview}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={styles.previewIcon}>
              <Feather name="hash" size={22} color={Colors.accentDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.previewName}>{roomPreview.name}</Text>
              <Text style={styles.previewMeta}>
                {roomPreview.participantIds.length}/{roomPreview.maxParticipants} participants
              </Text>
            </View>
            {roomPreview.isActive && roomPreview.expiresAt > Date.now() ? (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>Active</Text>
              </View>
            ) : (
              <View style={styles.expiredBadge}>
                <Text style={styles.expiredBadgeText}>Expirée</Text>
              </View>
            )}
          </View>
        </Card>
      )}

      {isComplete && !roomPreview && (
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Room introuvable avec ce code</Text>
        </View>
      )}

      {/* Security note */}
      <View style={styles.securityRow}>
        <Feather name="lock" size={16} color={Colors.success} style={{ marginRight: 6 }} />
        <Text style={styles.securityText}>Chiffrement de bout en bout · Aucune trace conservée</Text>
      </View>

      <Button
        label="Rejoindre la room"
        onPress={handleJoin}
        disabled={!isComplete || !roomPreview?.isActive}
        loading={loading}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg, paddingTop: 56, paddingBottom: 40 },
  back: { marginBottom: Spacing.lg },
  backText: { fontSize: FontSize.base, color: Colors.textSecondary },
  eyebrow: {
    fontSize: FontSize.xs,
    fontWeight: "600",
    letterSpacing: 2,
    color: Colors.accent,
    marginBottom: 6,
  },
  title: {
    fontSize: FontSize["2xl"],
    fontWeight: "800",
    letterSpacing: -0.5,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
    lineHeight: 21,
  },
  simpleInput: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    fontSize: FontSize["2xl"],
    fontWeight: "700",
    color: Colors.textPrimary,
    letterSpacing: 4,
    textAlign: "center",
  },
  preview: {
    marginBottom: Spacing.lg,
  },
  previewIcon: {
    width: 48,
    height: 48,
    backgroundColor: Colors.accentLight,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  previewName: {
    fontSize: FontSize.md,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: 3,
  },
  previewMeta: { fontSize: FontSize.xs, color: Colors.textTertiary },
  activeBadge: {
    backgroundColor: Colors.successLight,
    borderRadius: Radius.full,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  activeBadgeText: { fontSize: FontSize.xs, fontWeight: "600", color: Colors.success },
  expiredBadge: {
    backgroundColor: Colors.dangerLight,
    borderRadius: Radius.full,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  expiredBadgeText: { fontSize: FontSize.xs, fontWeight: "600", color: Colors.danger },
  notFound: {
    padding: Spacing.md,
    backgroundColor: Colors.dangerLight,
    borderRadius: Radius.md,
    marginBottom: Spacing.lg,
  },
  notFoundText: { fontSize: FontSize.sm, color: Colors.danger, textAlign: "center" },
  securityRow: {
    backgroundColor: Colors.successLight,
    borderWidth: 1,
    borderColor: "#A7D7C0",
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    alignItems: "center",
  },
  securityText: { fontSize: FontSize.sm, color: Colors.success, fontWeight: "500" },
});
