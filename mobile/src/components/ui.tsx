import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/src/theme";

export function Screen({ children }: { children: ReactNode }) {
  return <View style={styles.screen}>{children}</View>;
}

export function FieldLabel({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function PrimaryButton({
  label,
  onPress,
  pending = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  pending?: boolean;
  disabled?: boolean;
}) {
  const off = pending || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={off}
      onPress={onPress}
      style={[styles.primary, off && styles.disabled]}
    >
      {pending ? (
        <ActivityIndicator color={colors.ink} />
      ) : (
        <Text style={styles.primaryText}>{label}</Text>
      )}
    </Pressable>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.foam },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  primary: {
    alignItems: "center",
    backgroundColor: colors.yellow,
    borderRadius: 14,
    height: 52,
    justifyContent: "center",
  },
  primaryText: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  disabled: { opacity: 0.55 },
  error: { color: colors.red, fontSize: 14, marginBottom: 8 },
});
