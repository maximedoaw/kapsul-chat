import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "../lib/AuthContext";
import { Button, Input, LogoMark } from "../components/UI";
import { Colors, Spacing, FontSize, Radius } from "../lib/theme";

type Mode = "login" | "register";

export default function AuthScreen() {
  const { setUser } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const loginMutation = useMutation(api.auth.login);
  const registerMutation = useMutation(api.auth.register);

  const handleSubmit = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert("Champs manquants", "Remplis tous les champs.");
      return;
    }
    setLoading(true);
    try {
      const result =
        mode === "login"
          ? await loginMutation({ username, password })
          : await registerMutation({ username, password });

      await setUser({ userId: result.userId, username: result.username });
    } catch (e: any) {
      Alert.alert("Erreur", e.message || "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <LogoMark size={52} />
          <Text style={styles.brand}>KAPSUL</Text>
          <Text style={styles.tagline}>Des conversations qui disparaissent.</Text>
        </View>

        {/* Toggle tabs */}
        <View style={styles.tabs}>
          {(["login", "register"] as Mode[]).map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMode(m)}
              style={[styles.tab, mode === m && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>
                {m === "login" ? "Connexion" : "Créer un compte"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Input
            label="Pseudo"
            value={username}
            onChangeText={setUsername}
            placeholder="ton_pseudo"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            label="Mot de passe"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />

          <Button
            label={mode === "login" ? "Se connecter" : "Créer mon compte"}
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: Spacing.sm }}
          />
        </View>

        {/* Footer note */}
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            🔒 Aucun email requis. Aucune vérification.{"\n"}Juste un pseudo et tu es dedans.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.bg },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: Spacing.xl,
    paddingTop: 60,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  brand: {
    fontSize: FontSize["3xl"],
    fontWeight: "800",
    letterSpacing: -0.5,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
  },
  tagline: {
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    padding: 4,
    marginBottom: Spacing.xl,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: Radius.full,
  },
  tabActive: {
    backgroundColor: Colors.accent,
  },
  tabText: {
    fontSize: FontSize.sm,
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: "#fff",
  },
  form: {
    marginBottom: Spacing.lg,
  },
  notice: {
    backgroundColor: Colors.surface2,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: "center",
  },
  noticeText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: "center",
    lineHeight: 18,
  },
});
