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
import { api } from "../../convex/_generated/api";
import { useAuth } from "../lib/AuthContext";
import { Button, Card } from "../components/UI";
import { Colors, Spacing, FontSize, Radius, Shadow } from "../lib/theme";

type Screen = "home" | "create" | "join" | "chat";

interface Props {
  onNavigate: (screen: Screen, params?: any) => void;
}

export default function JoinRoomScreen({ onNavigate }: Props) {
  const { user } = useAuth();
  const joinRoom = useMutation(api.rooms.joinRoom);

  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const inputs = useRef<(TextInput | null)[]>([]);

  const fullCode = code.join("").toUpperCase();
  const isComplete = fullCode.length === 6;

  const roomPreview = useQuery(
    api.rooms.getRoomByCode,
    isComplete ? { inviteCode: fullCode } : "skip"
  );

  const handleCodeChange = (val: string, index: number) => {
    const char = val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(-1);
    const newCode = [...code];
    newCode[index] = char;
    setCode(newCode);
    if (char && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !code[index] && index > 0) {
      const newCode = [...code];
      newCode[index - 1] = "";
      setCode(newCode);
      inputs.current[index - 1]?.focus();
    }
  };

  const handleJoin = async () => {
    if (!isComplete || !user) return;
    setLoading(true);
    try {
      const result = await joinRoom({ inviteCode: fullCode, userId: user.userId });
      onNavigate("chat", { roomId: result.roomId });
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={styles.container}>
      {/* Back */}
      <TouchableOpacity onPress={() => onNavigate("home")} style={styles.back}>
        <Text style={styles.backText}>← Retour</Text>
      </TouchableOpacity>

      <Text style={styles.eyebrow}>REJOINDRE</Text>
      <Text style={styles.title}>Entre le code d'invitation</Text>
      <Text style={styles.subtitle}>Demande le code à 6 caractères à l'hôte de la room.</Text>

      {/* PIN inputs */}
      <View style={styles.pinRow}>
        {code.map((char, i) => (
          <TextInput
            key={i}
            ref={(r) => (inputs.current[i] = r)}
            value={char}
            onChangeText={(v) => handleCodeChange(v, i)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, i)}
            maxLength={1}
            autoCapitalize="characters"
            autoCorrect={false}
            style={[styles.pinBox, char ? styles.pinBoxFilled : {}]}
            selectionColor={Colors.accent}
          />
        ))}
      </View>

      {/* Room preview */}
      {isComplete && roomPreview && (
        <Card style={styles.preview}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={styles.previewIcon}>
              <Text style={{ fontSize: 22 }}>🔥</Text>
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
        <Text style={styles.securityText}>🔒 Chiffrement de bout en bout · Aucune trace conservée</Text>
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
  pinRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: Spacing.xl,
  },
  pinBox: {
    width: 48,
    height: 60,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    color: Colors.textPrimary,
  },
  pinBoxFilled: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentLight,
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
