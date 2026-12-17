import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError, api, normalizeUrl } from "@/src/api";
import { useSession } from "@/src/auth";
import { ErrorText, PrimaryButton } from "@/src/components/ui";
import { colors, priorities, type Priority } from "@/src/theme";

export default function SendScreen() {
  const insets = useSafeAreaInsets();
  const { token, partner, categories, refresh } = useSession();
  const [url, setUrl] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [note, setNote] = useState("");
  const [forMe, setForMe] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const saveForMe = forMe || !partner;
  const actionLabel = saveForMe
    ? "Save for me"
    : `Send to ${partner?.display_name ?? "them"}`;

  async function addCategory() {
    if (!token || !newCategory.trim()) return;
    setError(null);
    try {
      const result = await api<{ category: { id: string } }>("/api/categories", {
        token,
        body: { name: newCategory },
      });
      await refresh();
      setCategoryId(result.category.id);
      setNewCategory("");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not add that category");
    }
  }

  async function send() {
    const normalized = normalizeUrl(url);
    if (!token || !normalized || !categoryId || !priority) {
      setError("Add a link, a category, and a priority.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await api("/api/items", {
        token,
        body: {
          url: normalized,
          categoryId,
          priority,
          note: note.trim(),
          mode: saveForMe ? "save" : "share",
          recipientId: saveForMe ? undefined : partner?.id,
        },
      });
      router.back();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Send failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.screen, { paddingTop: insets.top + 8 }]}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Share a link</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}>
        <ErrorText>{error}</ErrorText>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          onChangeText={setUrl}
          placeholder="Paste a link"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={url}
        />
        <Text style={styles.label}>
          {saveForMe ? "Saving for me" : `Sending to ${partner?.display_name ?? "them"}`}
        </Text>
        <View style={styles.row}>
          {partner ? (
            <Choice label={partner.display_name} on={!saveForMe} onPress={() => setForMe(false)} />
          ) : null}
          <Choice label="Saved for me" on={saveForMe} onPress={() => setForMe(true)} />
        </View>
        <Text style={styles.label}>Category</Text>
        <View style={styles.wrap}>
          {categories.map((category) => (
            <Choice
              key={category.id}
              label={category.name}
              on={categoryId === category.id}
              onPress={() => setCategoryId(category.id)}
            />
          ))}
        </View>
        <View style={styles.addRow}>
          <TextInput
            onChangeText={setNewCategory}
            placeholder="New category"
            placeholderTextColor={colors.muted}
            style={[styles.input, styles.addInput]}
            value={newCategory}
          />
          <Pressable onPress={() => void addCategory()} style={styles.add}>
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        </View>
        <Text style={styles.label}>Priority</Text>
        <View style={styles.wrap}>
          {priorities.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setPriority(item.id)}
              style={[
                styles.priority,
                { backgroundColor: item.color },
                priority === item.id && styles.priorityOn,
              ]}
            >
              <Text style={styles.priorityText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.label}>Note</Text>
        <TextInput
          onChangeText={(value) => setNote(value.slice(0, 280))}
          placeholder="Optional"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={note}
        />
        <View style={{ marginTop: 16 }}>
          <PrimaryButton
            label={pending ? (saveForMe ? "Saving…" : "Sending…") : actionLabel}
            onPress={() => void send()}
            pending={pending}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Choice({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, on && styles.choiceOn]}>
      <Text style={[styles.choiceText, on && styles.choiceTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.foam, flex: 1 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  title: { color: colors.ink, fontSize: 22, fontWeight: "800" },
  cancel: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  label: { color: colors.muted, fontSize: 13, fontWeight: "700", marginBottom: 8, marginTop: 16 },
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
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  choiceOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  choiceText: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  choiceTextOn: { color: colors.foam },
  addRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  addInput: { flex: 1 },
  add: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: 14,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  addText: { color: colors.foam, fontWeight: "700" },
  priority: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  priorityOn: { borderColor: colors.ink, borderWidth: 2 },
  priorityText: { color: colors.white, fontSize: 14, fontWeight: "700" },
});
