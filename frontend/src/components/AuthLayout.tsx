import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { colors } from "../theme";
import Card from "./Card";

export default function AuthLayout({
  title,
  subtitle,
  footerText,
  footerLink,
  onFooterPress,
  children,
}: {
  title: string;
  subtitle: string;
  footerText: string;
  footerLink: string;
  onFooterPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>₹</Text>
          </View>
          <Text style={styles.appName}>Xpense</Text>
          <Text style={styles.tagline}>Track every rupee</Text>
        </View>

        <Card style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {children}
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{footerText} </Text>
          <TouchableOpacity onPress={onFooterPress} hitSlop={10}>
            <Text style={styles.link}>{footerLink}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 22 },
  brand: { alignItems: "center", marginBottom: 28 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  logoText: { fontSize: 30, fontWeight: "800", color: colors.onPrimary },
  appName: { fontSize: 26, fontWeight: "800", color: colors.text },
  tagline: { fontSize: 13, color: colors.muted, marginTop: 2 },
  card: { padding: 22 },
  title: { fontSize: 21, fontWeight: "700", color: colors.text },
  subtitle: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
    marginBottom: 20,
  },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 22 },
  footerText: { color: colors.muted, fontSize: 14 },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" },
});
