import React from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
  TextInput,
  TextInputProps,
  ViewStyle,
} from "react-native";
import { Colors, Radius, Spacing, FontSize, Shadow } from "../lib/theme";

// ── Button ──────────────────────────────────────────────────────────
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  loading,
  disabled,
  icon,
  style,
}: ButtonProps) {
  const styles = buttonStyles[variant];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.82}
      style={[
        baseBtn,
        styles.container,
        (disabled || loading) && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : Colors.accent} size="small" />
      ) : (
        <Text style={[baseBtnText, styles.text]}>
          {icon ? `${icon}  ` : ""}
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const baseBtn: ViewStyle = {
  paddingVertical: 15,
  paddingHorizontal: 20,
  borderRadius: Radius.full,
  alignItems: "center",
  justifyContent: "center",
  flexDirection: "row",
};

const baseBtnText = {
  fontSize: FontSize.md,
  fontWeight: "600" as const,
};

const buttonStyles = {
  primary: {
    container: { backgroundColor: Colors.accent, ...Shadow.accent } as ViewStyle,
    text: { color: "#fff" },
  },
  secondary: {
    container: {
      backgroundColor: Colors.surface,
      borderWidth: 1.5,
      borderColor: Colors.borderStrong,
    } as ViewStyle,
    text: { color: Colors.textPrimary },
  },
  ghost: {
    container: { backgroundColor: "transparent" } as ViewStyle,
    text: { color: Colors.textSecondary, fontSize: FontSize.base },
  },
  danger: {
    container: {
      backgroundColor: Colors.dangerLight,
      borderWidth: 1.5,
      borderColor: "#FCCDD0",
    } as ViewStyle,
    text: { color: Colors.danger },
  },
};

// ── Input ────────────────────────────────────────────────────────────
interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export function Input({ label, error, style, ...props }: InputProps) {
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={{ marginBottom: Spacing.md }}>
      {label && <Text style={inputLabel}>{label}</Text>}
      <TextInput
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[
          inputBase,
          focused && inputFocused,
          error ? inputError : {},
          style,
        ]}
        placeholderTextColor={Colors.textTertiary}
      />
      {error && <Text style={inputErrorText}>{error}</Text>}
    </View>
  );
}

const inputLabel = {
  fontSize: FontSize.sm,
  fontWeight: "500" as const,
  color: Colors.textSecondary,
  marginBottom: 6,
};

const inputBase = {
  width: "100%" as const,
  paddingVertical: 14,
  paddingHorizontal: 16,
  borderWidth: 1.5,
  borderColor: Colors.border,
  borderRadius: Radius.md,
  fontSize: FontSize.md,
  color: Colors.textPrimary,
  backgroundColor: Colors.surface,
};

const inputFocused = {
  borderColor: Colors.accent,
};

const inputError = {
  borderColor: Colors.danger,
};

const inputErrorText = {
  fontSize: FontSize.xs,
  color: Colors.danger,
  marginTop: 4,
};

// ── Badge ────────────────────────────────────────────────────────────
type BadgeVariant = "success" | "danger" | "warning" | "accent" | "neutral";

export function Badge({ label, variant = "neutral" }: { label: string; variant?: BadgeVariant }) {
  const v = badgeVariants[variant];
  return (
    <View style={[badgeBase, { backgroundColor: v.bg, borderColor: v.border, borderWidth: v.border ? 1 : 0 }]}>
      <Text style={[badgeText, { color: v.color }]}>{label}</Text>
    </View>
  );
}

const badgeBase = {
  paddingVertical: 3,
  paddingHorizontal: 10,
  borderRadius: Radius.full,
  alignSelf: "flex-start" as const,
};

const badgeText = {
  fontSize: FontSize.sm,
  fontWeight: "600" as const,
};

const badgeVariants = {
  success: { bg: Colors.successLight, color: Colors.success, border: "#A7D7C0" },
  danger: { bg: Colors.dangerLight, color: Colors.danger, border: "#FCCDD0" },
  warning: { bg: Colors.warningLight, color: Colors.warning, border: undefined },
  accent: { bg: Colors.accentLight, color: Colors.accentDark, border: undefined },
  neutral: { bg: Colors.surface2, color: Colors.textSecondary, border: Colors.border },
};

// ── Card ─────────────────────────────────────────────────────────────
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[cardBase, Shadow.sm, style]}>
      {children}
    </View>
  );
}

const cardBase: ViewStyle = {
  backgroundColor: Colors.surface,
  borderWidth: 1,
  borderColor: Colors.border,
  borderRadius: Radius.lg,
  padding: Spacing.lg,
};

// ── Divider ──────────────────────────────────────────────────────────
export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[{ height: 1, backgroundColor: Colors.border }, style]} />;
}

// ── Logo Mark ────────────────────────────────────────────────────────
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: Colors.accent,
        borderRadius: size * 0.32,
        alignItems: "center",
        justifyContent: "center",
        ...Shadow.accent,
      }}
    >
      <Text style={{ fontSize: size * 0.5 }}>⚡</Text>
    </View>
  );
}
