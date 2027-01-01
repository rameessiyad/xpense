import React from "react";
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme";
import { IconName } from "./CategoryIcon";

interface Props {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: "primary" | "danger";
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}

export default function Button({
  label,
  onPress,
  loading,
  variant = "primary",
  icon,
  style,
}: Props) {
  const color = variant === "danger" ? colors.danger : colors.onPrimary;
  return (
    <TouchableOpacity
      style={[
        styles.button,
        variant === "danger" && styles.danger,
        loading && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={color} />}
          <Text style={[styles.label, { color }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    gap: 8,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  danger: {
    backgroundColor: colors.danger + "18",
    borderWidth: 1,
    borderColor: colors.danger + "44",
  },
  disabled: { opacity: 0.6 },
  label: { fontSize: 16, fontWeight: "700" },
});
