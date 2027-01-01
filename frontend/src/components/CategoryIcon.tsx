import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export type IconName = keyof typeof Ionicons.glyphMap;

export default function CategoryIcon({
  icon,
  color,
  size = 44,
}: {
  icon?: string;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: color + "1F",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Ionicons
        name={(icon ?? "ellipsis-horizontal-outline") as IconName}
        size={size * 0.48}
        color={color}
      />
    </View>
  );
}
