import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError, api } from "@/src/api";
import { useSession } from "@/src/auth";
import { PairCard } from "@/src/components/pair-card";
import { appName } from "@/src/config";
import { colors, priorityMeta } from "@/src/theme";
import type { Item } from "@/src/types";

type Lane = "share" | "save";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { token, profile, partner, signOut } = useSession();
  const [lane, setLane] = useState<Lane>("share");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [forwarding, setForwarding] = useState<string | null>(null);
  const [forwarded, setForwarded] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const result = await api<{ items: Item[] }>(
        `/api/items?mode=${lane}&status=pending`,
        { token },
      );
      setItems(result.items);
      setError(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load the list");
    }
  }, [lane, token]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function sendToPartner(item: Item) {
    if (!token || !partner || forwarding || forwarded === item.id) return;
    setForwarding(item.id);
    setError(null);
    try {
      await api(`/api/items/${item.id}/forward`, { method: "POST", token });
      setForwarded(item.id);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not send that");
    } finally {
      setForwarding(null);
    }
  }

  async function markWatched(item: Item) {
    if (!token) return;
    await api(`/api/items/${item.id}`, {
      method: "PATCH",
      token,
      body: { status: "done" },
    });
    setItems((current) => current.filter((row) => row.id !== item.id));
  }

  const title = lane === "share" ? (partner?.display_name ?? "From your spouse") : "Saved for me";
  const empty =
    lane === "share"
      ? partner
        ? `Nothing waiting from ${partner.display_name}.`
        : "Pair first, then shares from your spouse show up here."
      : "Links you save for yourself will show up here.";

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>{appName}</Text>
          <Text style={styles.who}>{profile?.display_name}</Text>
        </View>
        <Pressable onPress={() => void signOut().then(() => router.replace("/login"))}>
          <Text style={styles.signOut}>Sign out</Text>
        </Pressable>
      </View>
      <View style={styles.switcher}>
        <Pressable onPress={() => setLane("share")} style={[styles.switch, lane === "share" && styles.switchOn]}>
          <Text style={[styles.switchText, lane === "share" && styles.switchTextOn]}>
            {partner ? partner.display_name : "Spouse"}
          </Text>
        </Pressable>
        <Pressable onPress={() => setLane("save")} style={[styles.switch, lane === "save" && styles.switchOn]}>
          <Text style={[styles.switchText, lane === "save" && styles.switchTextOn]}>Saved for me</Text>
        </Pressable>
      </View>
      <FlatList
        contentContainerStyle={{ paddingBottom: insets.bottom + 88, paddingHorizontal: 16 }}
        data={items}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.empty}>{error ?? empty}</Text>}
        ListHeaderComponent={
          <View>
            {!partner ? <PairCard /> : null}
            <Text style={styles.section}>{title}</Text>
          </View>
        }
        refreshControl={
          <RefreshControl onRefresh={() => void refresh()} refreshing={refreshing} tintColor={colors.ink} />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => void Linking.openURL(item.url)} style={styles.row}>
            <View style={[styles.stripe, { backgroundColor: priorityMeta(item.priority).color }]} />
            <View style={styles.rowBody}>
              <Text numberOfLines={2} style={styles.rowTitle}>
                {item.title || item.url}
              </Text>
              <Text style={styles.meta}>
                {priorityMeta(item.priority).label}
                {item.category_name ? ` · ${item.category_name}` : ""}
                {item.sender_name ? ` · ${item.sender_name}` : ""}
              </Text>
              {item.note ? (
                <Text numberOfLines={2} style={styles.note}>
                  {item.note}
                </Text>
              ) : null}
              {lane === "save" && partner ? (
                <Pressable onPress={() => void sendToPartner(item)}>
                  <Text style={styles.watched}>
                    {forwarded === item.id
                      ? `Sent to ${partner.display_name}`
                      : forwarding === item.id
                        ? "Sending…"
                        : `Send to ${partner.display_name}`}
                  </Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => void markWatched(item)}>
                <Text style={styles.watched}>Mark watched</Text>
              </Pressable>
            </View>
          </Pressable>
        )}
      />
      <Pressable
        onPress={() => router.push("/send")}
        style={[styles.send, { bottom: insets.bottom + 16 }]}
      >
        <Text style={styles.sendText}>Share a link</Text>
      </Pressable>
    </View>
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
  brand: { color: colors.ink, fontSize: 22, fontWeight: "800" },
  who: { color: colors.muted, fontSize: 13, marginTop: 2 },
  signOut: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  switcher: {
    backgroundColor: colors.white,
    borderRadius: 14,
    flexDirection: "row",
    margin: 16,
    padding: 4,
  },
  switch: { borderRadius: 11, flex: 1, paddingVertical: 10 },
  switchOn: { backgroundColor: colors.ink },
  switchText: { color: colors.ink, fontSize: 14, fontWeight: "700", textAlign: "center" },
  switchTextOn: { color: colors.foam },
  section: { color: colors.ink, fontSize: 16, fontWeight: "700", marginBottom: 8 },
  empty: { color: colors.muted, fontSize: 15, paddingVertical: 24 },
  row: {
    backgroundColor: colors.white,
    borderRadius: 16,
    flexDirection: "row",
    marginBottom: 10,
    overflow: "hidden",
  },
  stripe: { width: 8 },
  rowBody: { flex: 1, padding: 12 },
  rowTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 13, marginTop: 4 },
  note: { color: colors.ink, fontSize: 14, marginTop: 6 },
  watched: { color: colors.ink, fontSize: 13, fontWeight: "700", marginTop: 8 },
  send: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.yellow,
    borderRadius: 16,
    bottom: 16,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 14,
    position: "absolute",
  },
  sendText: { color: colors.ink, fontSize: 16, fontWeight: "800" },
});
