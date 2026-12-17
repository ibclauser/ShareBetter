import { Link, router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/src/api";
import { useSession } from "@/src/auth";
import { ErrorText, PrimaryButton } from "@/src/components/ui";
import { appName } from "@/src/config";
import { colors } from "@/src/theme";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      router.replace("/home");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not sign in");
    } finally {
      setPending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.screen, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}
    >
      <View style={styles.mark}>
        <Text style={styles.markText}>SB</Text>
      </View>
      <Text style={styles.title}>{appName}</Text>
      <Text style={styles.tagline}>share it like you love them</Text>
      <View style={styles.form}>
        <ErrorText>{error}</ErrorText>
        <TextInput
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={colors.muted}
          style={styles.input}
          textContentType="username"
          value={email}
        />
        <TextInput
          autoCapitalize="none"
          autoComplete="password"
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor={colors.muted}
          secureTextEntry
          style={styles.input}
          textContentType="password"
          value={password}
        />
        <PrimaryButton label="Sign in" onPress={() => void submit()} pending={pending} />
      </View>
      <Link href="/signup" asChild>
        <Pressable>
          <Text style={styles.link}>Create an account</Text>
        </Pressable>
      </Link>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.foam, flex: 1, paddingHorizontal: 24 },
  mark: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.yellow,
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  markText: { color: colors.red, fontSize: 20, fontWeight: "800" },
  title: { color: colors.ink, fontSize: 28, fontWeight: "800", marginTop: 16 },
  tagline: { color: colors.muted, fontSize: 15, marginTop: 4 },
  form: { gap: 12, marginTop: 28 },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    height: 52,
    paddingHorizontal: 14,
  },
  link: { color: colors.ink, fontSize: 15, fontWeight: "600", marginTop: 20, textAlign: "center" },
});
