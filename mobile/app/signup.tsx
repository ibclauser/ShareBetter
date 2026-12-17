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
import { colors } from "@/src/theme";

export default function SignupScreen() {
  const insets = useSafeAreaInsets();
  const { signUp } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      await signUp(email.trim(), password, name.trim());
      router.replace("/home");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create that account");
    } finally {
      setPending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}
    >
      <Text style={styles.title}>Create your account</Text>
      <Text style={styles.help}>Use the same email and password as the website, or start a new one here.</Text>
      <View style={styles.form}>
        <ErrorText>{error}</ErrorText>
        <TextInput
          autoComplete="name"
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={name}
        />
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
          onChangeText={setPassword}
          placeholder="Password, at least 8 characters"
          placeholderTextColor={colors.muted}
          secureTextEntry
          style={styles.input}
          textContentType="newPassword"
          value={password}
        />
        <PrimaryButton label="Create account" onPress={() => void submit()} pending={pending} />
      </View>
      <Link href="/login" asChild>
        <Pressable>
          <Text style={styles.link}>I already have an account</Text>
        </Pressable>
      </Link>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.foam, flex: 1, paddingHorizontal: 24 },
  title: { color: colors.ink, fontSize: 28, fontWeight: "800" },
  help: { color: colors.muted, fontSize: 15, marginTop: 8 },
  form: { gap: 12, marginTop: 24 },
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
