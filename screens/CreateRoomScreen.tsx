import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "../lib/AuthContext";
import { Button, Input, Card } from "../components/UI";
import { Colors, Spacing, FontSize, Radius, Shadow } from "../lib/theme";

type Screen = "home" | "create" | "join" | "chat";

interface Props {
  onNavigate: (screen: Screen, params?: any) => void;
}

const DURATIONS = [
  { label: "15 min", value: 15 },
  { label: "1 h", value: 60 },
  { label: "6 h", value: 360 },
  { label: "24 h", value: 1440 },
  { label: "3 j", value: 4320 },
  { label: "7 j", value: 10080 },
];

const PARTICIPANTS = [2, 3, 5, 10, 20, 50];

export default function CreateRoomScreen({ onNavigate }: Props) {
  const { user } = useAuth();
  const createRoom = useMutation(api.rooms.createRoom);

  const [name, setName] = useState("");
  const [selectedDuration, setSelectedDuration] = useState(60);
  const [selectedParticipants, setSelectedParticipants] = useState(5);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Nom requis", "Donne un nom à ta room.");
      return;
    }
    if (!user) return;
    setLoading(true);
    try {
      const result = await createRoom({
        name: name.trim(),
        creatorId: user.userId,
        creatorName: user.username,
        maxParticipants: selectedParticipants,
        durationMinutes: selectedDuration,
      });
      onNavigate("chat", { roomId: result.roomId });
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setLoading(false);
    }
  };

  const durationLabel = DURATIONS.find((d) => d.value === selectedDuration)?.label ?? "";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: Colors.bg }}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Back */}
        <TouchableOpacity onPress={() => onNavigate("home")} style={styles.back}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>

        {/* Title */}
        <Text style={styles.eyebrow}>NOUVELLE ROOM</Text>
        <Text style={styles.title}>Crée ton espace éphémère</Text>
        <Text style={styles.subtitle}>Elle disparaîtra automatiquement à l'expiration.</Text>

        {/* Name */}
        <Input
          label="Nom de la room"
          value={name}
          onChangeText={setName}
          placeholder="Ex. Planif soirée vendredi"
          maxLength={40}
        />

        {/* Duration */}
        <Text style={styles.sectionLabel}>Durée de vie</Text>
        <View style={styles.chipGrid}>
          {DURATIONS.map((d) => (
            <TouchableOpacity
              key={d.value}
              onPress={() => setSelectedDuration(d.value)}
              style={[
                styles.chip,
                selectedDuration === d.value && styles.chipSelected,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedDuration === d.value && styles.chipTextSelected,
                ]}
              >
                {d.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Participants */}
        <Text style={[styles.sectionLabel, { marginTop: Spacing.lg }]}>
          Participants max
        </Text>
        <View style={styles.chipGrid}>
          {PARTICIPANTS.map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setSelectedParticipants(p)}
              style={[
                styles.chip,
                selectedParticipants === p && styles.chipSelected,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedParticipants === p && styles.chipTextSelected,
                ]}
              >
                {p}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary */}
        <Card style={styles.summary}>
          <SummaryRow label="Durée" value={durationLabel} />
          <SummaryRow label="Participants max" value={`${selectedParticipants} personnes`} />
          <SummaryRow label="Suppression" value="Automatique" accent />
        </Card>

        <Button
          label="🚀  Créer la room"
          onPress={handleCreate}
          loading={loading}
          disabled={!name.trim()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SummaryRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }}>
      <Text style={{ fontSize: FontSize.sm, color: Colors.textSecondary }}>{label}</Text>
      <Text style={{ fontSize: FontSize.sm, fontWeight: "600", color: accent ? Colors.accent : Colors.textPrimary }}>
        {value}
      </Text>
    </View>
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
  sectionLabel: {
    fontSize: FontSize.sm,
    fontWeight: "500",
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: Spacing.sm,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentLight,
  },
  chipText: {
    fontSize: FontSize.sm,
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  chipTextSelected: {
    color: Colors.accentDark,
  },
  summary: {
    marginVertical: Spacing.xl,
    backgroundColor: "#FFF7F0",
    borderColor: "#FAD5B5",
  },
});
