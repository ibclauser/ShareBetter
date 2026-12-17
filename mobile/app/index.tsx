import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useSession } from "@/src/auth";
import { colors } from "@/src/theme";

export default function Index() {
  const { ready, token } = useSession();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.foam }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }
  return <Redirect href={token ? "/home" : "/login"} />;
}
