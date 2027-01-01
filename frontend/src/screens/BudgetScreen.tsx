import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import {
  getBudgets,
  createBudget,
  updateBudget,
  BudgetData,
} from "../api/budgetApi";
import Screen from "../components/Screen";
import Card from "../components/Card";
import ProgressBar from "../components/ProgressBar";
import CategoryIcon from "../components/CategoryIcon";
import BottomSheet from "../components/BottomSheet";
import Input from "../components/Input";
import Button from "../components/Button";
import { categoryColor, colors, radius, usageColor } from "../theme";
import { daysLeftInMonth, formatMoney } from "../utils/format";

const getStatus = (pct: number) => {
  if (pct >= 100) return "Exceeded";
  if (pct >= 90) return "Almost full";
  if (pct >= 75) return "High usage";
  return "On track";
};

export default function BudgetScreen() {
  const [budgets, setBudgets] = useState<BudgetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetData | null>(null);
  const [newLimit, setNewLimit] = useState("");
  const [saving, setSaving] = useState(false);

  const overallBudget = budgets.find((b) => !b.categoryId);
  const categoryBudgets = budgets.filter((b) => b.categoryId);

  const fetchBudgets = async () => {
    try {
      const data = await getBudgets();
      setBudgets(data);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBudgets();
    }, []),
  );

  const openEdit = (budget: BudgetData | null) => {
    setEditingBudget(budget);
    setNewLimit(budget ? String(budget.monthlyLimit) : "");
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!(Number(newLimit) > 0)) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    try {
      setSaving(true);
      if (editingBudget) {
        await updateBudget(editingBudget._id, {
          monthlyLimit: Number(newLimit),
        });
      } else {
        await createBudget({ monthlyLimit: Number(newLimit) });
      }
      await fetchBudgets();
      setModalVisible(false);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setSaving(false);
    }
  };

  const month = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <Screen
        title="Budget"
        subtitle={month}
        loading={loading}
        right={
          overallBudget && (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => openEdit(overallBudget)}
            >
              <Ionicons
                name="pencil-outline"
                size={14}
                color={colors.primary}
              />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          )
        }
      >
        {overallBudget ? (
          <Card style={styles.hero}>
            <Text
              style={[
                styles.percent,
                { color: usageColor(overallBudget.percentage) },
              ]}
            >
              {overallBudget.percentage}%
            </Text>
            <Text style={styles.percentLabel}>
              used · {getStatus(overallBudget.percentage)}
            </Text>
            <ProgressBar percentage={overallBudget.percentage} height={12} />

            <View style={styles.statRow}>
              {[
                ["Spent", formatMoney(overallBudget.spent)],
                ["Limit", formatMoney(overallBudget.monthlyLimit)],
                [
                  overallBudget.remaining < 0 ? "Over by" : "Left",
                  formatMoney(Math.abs(overallBudget.remaining)),
                ],
              ].map(([label, value]) => (
                <View key={label} style={styles.stat}>
                  <Text
                    style={styles.statValue}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {value}
                  </Text>
                  <Text style={styles.statLabel}>{label}</Text>
                </View>
              ))}
            </View>

            <View style={styles.thresholdRow}>
              <Text style={styles.statLabel}>Alert levels</Text>
              {overallBudget.thresholds.map((t) => {
                const reached = overallBudget.percentage >= t;
                return (
                  <View
                    key={t}
                    style={[styles.chip, reached && styles.chipReached]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        reached && styles.chipTextReached,
                      ]}
                    >
                      {t}%
                    </Text>
                  </View>
                );
              })}
              <Text style={styles.daysLeft}>{daysLeftInMonth()} days left</Text>
            </View>
          </Card>
        ) : (
          <Card style={styles.emptyCard}>
            <CategoryIcon
              icon="wallet-outline"
              color={colors.primary}
              size={64}
            />
            <Text style={styles.emptyTitle}>No budget for this month</Text>
            <Text style={styles.emptyText}>
              Set a limit to see how much you can still spend.
            </Text>
            <Button
              label="Set monthly limit"
              icon="add"
              onPress={() => openEdit(null)}
              style={styles.emptyButton}
            />
          </Card>
        )}

        {categoryBudgets.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Category limits</Text>
            {categoryBudgets.map((cat) => (
              <Card key={cat._id} style={styles.categoryCard}>
                <View style={styles.categoryTop}>
                  <CategoryIcon
                    icon={cat.categoryId?.icon}
                    color={categoryColor(cat.categoryId?.name)}
                    size={40}
                  />
                  <View style={styles.flex}>
                    <Text style={styles.categoryName}>
                      {cat.categoryId?.name}
                    </Text>
                    <Text
                      style={[
                        styles.categoryStatus,
                        { color: usageColor(cat.percentage) },
                      ]}
                    >
                      {getStatus(cat.percentage)} · {cat.percentage}%
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => openEdit(cat)} hitSlop={10}>
                    <Ionicons
                      name="pencil-outline"
                      size={18}
                      color={colors.muted}
                    />
                  </TouchableOpacity>
                </View>
                <ProgressBar percentage={cat.percentage} height={6} />
                <Text style={styles.categoryAmounts}>
                  {formatMoney(cat.spent)} of {formatMoney(cat.monthlyLimit)}
                </Text>
              </Card>
            ))}
          </>
        )}
      </Screen>

      <BottomSheet
        visible={modalVisible}
        title={editingBudget ? "Edit limit" : "Set monthly limit"}
        onClose={() => setModalVisible(false)}
      >
        <Input
          label="Monthly limit (₹)"
          icon="wallet-outline"
          placeholder="e.g. 10000"
          keyboardType="numeric"
          value={newLimit}
          onChangeText={setNewLimit}
          autoFocus
        />
        <Button label="Save limit" onPress={handleSave} loading={saving} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  editBtnText: { color: colors.primary, fontSize: 13, fontWeight: "600" },
  hero: { padding: 22, marginBottom: 26 },
  percent: { fontSize: 48, fontWeight: "800", textAlign: "center" },
  percentLabel: {
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    marginBottom: 18,
  },
  statRow: { flexDirection: "row", marginTop: 20 },
  stat: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 17, fontWeight: "700", color: colors.text },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  thresholdRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 18,
    paddingTop: 16,
  },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  chipReached: { backgroundColor: colors.warning },
  chipText: { fontSize: 11, fontWeight: "700", color: colors.muted },
  chipTextReached: { color: colors.onPrimary },
  daysLeft: { marginLeft: "auto", fontSize: 12, color: colors.muted },
  emptyCard: { alignItems: "center", paddingVertical: 32, marginBottom: 26 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 20,
  },
  emptyButton: { alignSelf: "stretch" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
  },
  categoryCard: { marginBottom: 12, padding: 16 },
  categoryTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  categoryName: { fontSize: 15, fontWeight: "600", color: colors.text },
  categoryStatus: { fontSize: 12, marginTop: 2 },
  categoryAmounts: { fontSize: 12, color: colors.muted, marginTop: 10 },
});
