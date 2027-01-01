import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import {
  getMonthlyReport,
  getWeeklyReport,
  MonthlyReport,
} from "../api/reportApi";
import Screen from "../components/Screen";
import Card from "../components/Card";
import CategoryIcon from "../components/CategoryIcon";
import ProgressBar from "../components/ProgressBar";
import { chartColors, colors, radius } from "../theme";
import { formatMoney } from "../utils/format";

type Day = { _id: string; total: number };

// the API only returns days with spending; fill the gaps so 7 bars show
const lastSevenDays = (data: Day[]): Day[] => {
  const totals = new Map(data.map((d) => [d._id, d.total]));
  for (let i = 0; i < 7; i++) {
    const key = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    if (!totals.has(key)) totals.set(key, 0);
  }
  return [...totals]
    .map(([_id, total]) => ({ _id, total }))
    .sort((a, b) => a._id.localeCompare(b._id))
    .slice(-7);
};

const BarChart = ({ data }: { data: Day[] }) => {
  const max = Math.max(...data.map((d) => d.total), 1);
  return (
    <View style={styles.chart}>
      {data.map((item) => (
        <View key={item._id} style={styles.barColumn}>
          <Text style={styles.barValue} numberOfLines={1}>
            {item.total > 0 ? Math.round(item.total).toLocaleString("en-IN") : ""}
          </Text>
          <View
            style={[
              styles.bar,
              {
                height: Math.max(4, (item.total / max) * 120),
                backgroundColor:
                  item.total === max ? colors.primary : colors.surfaceAlt,
              },
            ]}
          />
          <Text style={styles.barLabel}>
            {new Date(item._id).toLocaleDateString("en-IN", {
              weekday: "short",
            })}
          </Text>
        </View>
      ))}
    </View>
  );
};

export default function ReportsScreen() {
  const now = new Date();
  const [monthIndex, setMonthIndex] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [activeTab, setActiveTab] = useState<"monthly" | "weekly">("monthly");
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [weeklyData, setWeeklyData] = useState<Day[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [monthly, weekly] = await Promise.all([
        getMonthlyReport(monthIndex + 1, year),
        getWeeklyReport(),
      ]);
      setReport(monthly);
      setWeeklyData(weekly.dailyBreakdown);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [monthIndex, year]),
  );

  const isCurrentMonth =
    monthIndex === now.getMonth() && year === now.getFullYear();

  const changeMonth = (step: number) => {
    const next = new Date(year, monthIndex + step, 1);
    setMonthIndex(next.getMonth());
    setYear(next.getFullYear());
  };

  const categories = report?.categoryBreakdown ?? [];
  const days = lastSevenDays(weeklyData);
  const weekTotal = days.reduce((sum, d) => sum + d.total, 0);

  return (
    <Screen title="Reports" loading={loading}>
      {/* Month selector and summary */}
      <Card style={styles.hero}>
        <View style={styles.monthRow}>
          <TouchableOpacity
            onPress={() => changeMonth(-1)}
            style={styles.monthBtn}
          >
            <Ionicons name="chevron-back" size={18} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.monthText}>
            {new Date(year, monthIndex, 1).toLocaleDateString("en-IN", {
              month: "long",
              year: "numeric",
            })}
          </Text>
          <TouchableOpacity
            onPress={() => changeMonth(1)}
            style={[styles.monthBtn, isCurrentMonth && styles.disabled]}
            disabled={isCurrentMonth}
          >
            <Ionicons name="chevron-forward" size={18} color={colors.text} />
          </TouchableOpacity>
        </View>

        <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(report?.totalExpense ?? 0)}
        </Text>
        <Text style={styles.totalLabel}>
          {report?.totalCount ?? 0} expenses ·{" "}
          {formatMoney(report?.avgPerDay ?? 0)} a day on average
        </Text>
      </Card>

      {/* Tab switcher */}
      <View style={styles.tabRow}>
        {(["monthly", "weekly"] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.tabTextActive,
              ]}
            >
              {tab === "monthly" ? "By category" : "Last 7 days"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === "monthly" ? (
        categories.length === 0 ? (
          <Card style={styles.empty}>
            <Ionicons name="pie-chart-outline" size={40} color={colors.faint} />
            <Text style={styles.emptyText}>No expenses for this month</Text>
          </Card>
        ) : (
          <Card>
            {/* share of each group in one bar */}
            <View style={styles.stack}>
              {categories.map((item, i) => (
                <View
                  key={item.group}
                  style={{
                    flex: item.amount,
                    backgroundColor: chartColors[i % chartColors.length],
                  }}
                />
              ))}
            </View>
            {categories.map((item, i) => {
              const color = chartColors[i % chartColors.length];
              return (
                <View key={item.group} style={styles.categoryRow}>
                  <CategoryIcon icon={item.icon} color={color} size={40} />
                  <View style={styles.flex}>
                    <View style={styles.between}>
                      <Text style={styles.categoryName}>{item.group}</Text>
                      <Text style={styles.categoryAmount}>
                        {formatMoney(item.amount)}
                      </Text>
                    </View>
                    <ProgressBar
                      percentage={item.percentage}
                      color={color}
                      height={5}
                    />
                    <Text style={styles.categoryMeta}>
                      {item.percentage}% · {item.count}{" "}
                      {item.count === 1 ? "expense" : "expenses"}
                    </Text>
                  </View>
                </View>
              );
            })}
          </Card>
        )
      ) : (
        <Card>
          <Text style={styles.weekLabel}>Total</Text>
          <Text style={styles.weekTotal}>{formatMoney(weekTotal)}</Text>
          <BarChart data={days} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { marginBottom: 16 },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  monthBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
  },
  disabled: { opacity: 0.3 },
  monthText: { fontSize: 15, fontWeight: "700", color: colors.text },
  total: {
    fontSize: 38,
    fontWeight: "800",
    color: colors.primary,
    textAlign: "center",
  },
  totalLabel: {
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    marginTop: 4,
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: radius.pill,
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 13, color: colors.muted, fontWeight: "600" },
  tabTextActive: { color: colors.onPrimary, fontWeight: "700" },
  stack: {
    flexDirection: "row",
    height: 12,
    gap: 2,
    borderRadius: radius.pill,
    overflow: "hidden",
    marginBottom: 20,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  categoryName: { fontSize: 14, color: colors.text, fontWeight: "600" },
  categoryAmount: { fontSize: 14, color: colors.text, fontWeight: "700" },
  categoryMeta: { fontSize: 11, color: colors.muted, marginTop: 5 },
  weekLabel: { fontSize: 12, color: colors.muted },
  weekTotal: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 18,
  },
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  barColumn: { flex: 1, alignItems: "center", gap: 6 },
  barValue: { fontSize: 10, color: colors.muted },
  bar: { width: "100%", borderRadius: 8 },
  barLabel: { fontSize: 11, color: colors.muted },
  empty: { alignItems: "center", paddingVertical: 40, gap: 10 },
  emptyText: { fontSize: 14, color: colors.muted },
});
