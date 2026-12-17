import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ApiError, api } from "@/src/api";
import { useSession } from "@/src/auth";
import { colors } from "@/src/theme";

export function PairCard() {
  const { token, refresh } = useSession();
  const [code, setCode] = useState("");
  const [created, setCreated] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function createInvite() {
    if (!token) return;
    setPending(true);
    setError(null);
    try {
      const result = await api<{ code: string }>("/api/invites", { method: "POST", token });
      setCreated(result.code);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create an invite");
    } finally {
      setPending(false);
    }
  }

  async function accept() {
    if (!token) return;
    setPending(true);
    setError(null);
    try {
      await api("/api/invites/accept", { token, body: { code } });
      setCode("");
      await refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not accept that invite");
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Pair with your spouse</Text>
      <Text style={styles.body}>
        One of you creates a code. The other types it here. Then a share can go to them instead of Saved for me.
      </Text>
      {created ? (
        <Text style={styles.code}>{created}</Text>
      ) : (
        <Pressable disabled={pending} onPress={() => void createInvite()} style={styles.button}>
          <Text style={styles.buttonText}>{pending ? "Working…" : "Create a code"}</Text>
        </Pressable>
      )}
      <TextInput
        autoCapitalize="characters"
        autoCorrect={false}
        onChangeText={setCode}
        placeholder="Or enter their code"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={code}
      />
      <Pressable disabled={pending || code.trim().length < 4} onPress={() => void accept()} style={styles.button}>
        <Text style={styles.buttonText}>Accept code</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    marginBottom: 16,
    padding: 16,
  },
  title: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  body: { color: colors.muted, fontSize: 14, marginTop: 6 },
  code: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 4,
    marginTop: 14,
  },
  input: {
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    height: 48,
    marginTop: 12,
    paddingHorizontal: 12,
  },
  button: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: 12,
    height: 46,
    justifyContent: "center",
    marginTop: 12,
  },
  buttonText: { color: colors.foam, fontSize: 15, fontWeight: "700" },
  error: { color: colors.red, fontSize: 14, marginTop: 8 },
});
