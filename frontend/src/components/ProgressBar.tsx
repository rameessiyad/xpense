import React from "react";
import { View } from "react-native";
import { colors, radius, usageColor } from "../theme";

export default function ProgressBar({
  percentage,
  color,
  height = 8,
}: {
  percentage: number;
  color?: string;
  height?: number;
}) {
  const width = Math.max(0, Math.min(percentage, 100));
  return (
    <View
      style={{
        height,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceAlt,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: `${width}%`,
          height: "100%",
          borderRadius: radius.pill,
          backgroundColor: color ?? usageColor(percentage),
        }}
      />
    </View>
  );
}
