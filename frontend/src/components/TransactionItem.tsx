import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Transaction } from "../types";
import { categoryColor, colors } from "../theme";
import { formatMoney } from "../utils/format";
import CategoryIcon from "./CategoryIcon";

export default function TransactionItem({
  transaction,
  divider,
}: {
  transaction: Transaction;
  divider?: boolean;
}) {
  const category = transaction.categoryId;
  const time = new Date(transaction.date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View style={[styles.row, divider && styles.divider]}>
      <CategoryIcon
        icon={category?.icon}
        color={categoryColor(category?.name)}
      />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {category?.name ?? "Unknown"}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {transaction.note || category?.group} · {time}
        </Text>
      </View>
      <Text style={styles.amount}>-{formatMoney(transaction.amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  info: { flex: 1 },
  title: { fontSize: 15, fontWeight: "600", color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 3 },
  amount: { fontSize: 15, fontWeight: "700", color: colors.text },
});
