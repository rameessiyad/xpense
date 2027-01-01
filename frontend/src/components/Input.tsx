import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme";
import { IconName } from "./CategoryIcon";

interface Props extends TextInputProps {
  label?: string;
  icon?: IconName;
  password?: boolean;
}

export default function Input({
  label,
  icon,
  password,
  multiline,
  ...props
}: Props) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.field,
          focused && styles.focused,
          multiline && styles.multilineField,
        ]}
      >
        {icon && (
          <Ionicons
            style={multiline && styles.multilineIcon}
            name={icon}
            size={18}
            color={focused ? colors.primary : colors.muted}
          />
        )}
        <TextInput
          {...props}
          multiline={multiline}
          style={[styles.input, multiline && styles.multilineInput]}
          placeholderTextColor={colors.faint}
          secureTextEntry={password && !visible}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {password && (
          <TouchableOpacity onPress={() => setVisible(!visible)} hitSlop={10}>
            <Ionicons
              name={visible ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={colors.muted}
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: 8,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  focused: { borderColor: colors.primary },
  multilineField: { alignItems: "flex-start" },
  multilineIcon: { marginTop: 14 },
  input: { flex: 1, paddingVertical: 14, fontSize: 15, color: colors.text },
  multilineInput: { minHeight: 72, textAlignVertical: "top" },
});
