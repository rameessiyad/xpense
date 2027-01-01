import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../navigation/AuthNavigator";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import AuthLayout from "../../components/AuthLayout";
import Input from "../../components/Input";
import Button from "../../components/Button";
import { colors, radius } from "../../theme";

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, "Register">;
};

export default function RegisterScreen({ navigation }: Props) {
  const { login } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert("Error", "All fields are required");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/auth/register", {
        name,
        email,
        password,
        currency,
      });
      await login(res.data.token, res.data.user);
    } catch (error: any) {
      Alert.alert("Registration Failed", error.message);
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Start tracking your expenses"
      footerText="Already have an account?"
      footerLink="Log in"
      onFooterPress={() => navigation.navigate("Login")}
    >
      <Input
        label="Full name"
        icon="person-outline"
        placeholder="Jane Doe"
        value={name}
        onChangeText={setName}
      />
      <Input
        label="Email"
        icon="mail-outline"
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <Input
        label="Password"
        icon="lock-closed-outline"
        placeholder="Min. 6 characters"
        password
        autoCapitalize="none"
        value={password}
        onChangeText={setPassword}
      />

      <Text style={styles.label}>Currency</Text>
      <View style={styles.currencyRow}>
        {["INR", "USD", "EUR"].map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, currency === c && styles.chipActive]}
            onPress={() => setCurrency(c)}
          >
            <Text
              style={[styles.chipText, currency === c && styles.chipTextActive]}
            >
              {c}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Button label="Sign up" onPress={handleRegister} loading={loading} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: 8,
  },
  currencyRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  chip: {
    flex: 1,
    paddingVertical: 11,
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { color: colors.muted, fontWeight: "600", fontSize: 13 },
  chipTextActive: { color: colors.onPrimary },
});
