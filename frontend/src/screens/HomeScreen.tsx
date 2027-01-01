import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useAuth } from "../context/AuthContext";
import { getTodayTransactions, getMonthToDate } from "../api/transactionApi";
import { getBudgets, BudgetData } from "../api/budgetApi";
import { MainTabParamList } from "../navigation/MainNavigator";
import { Transaction } from "../types";
import Screen from "../components/Screen";
import Card from "../components/Card";
import ProgressBar from "../components/ProgressBar";
import TransactionItem from "../components/TransactionItem";
import { colors, radius, usageColor } from "../theme";
import { daysLeftInMonth, formatMoney, getInitials } from "../utils/format";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export default function HomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();

  const [todayTotal, setTodayTotal] = useState(0);
  const [monthTotal, setMonthTotal] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [budget, setBudget] = useState<BudgetData | null>(null);

  const fetchData = async () => {
    try {
      const [todayRes, monthRes, budgets] = await Promise.all([
        getTodayTransactions(),
        getMonthToDate(),
        getBudgets(),
      ]);
      setBudget(budgets.find((b) => !b.categoryId) ?? null);
      setTodayTotal(todayRes.todayTotal);
      setTransactions(todayRes.data);
      setMonthTotal(monthRes.monthTotal);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // refetch every time screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, []),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const remaining = budget?.remaining ?? 0;
  const dailyAllowance = Math.max(0, Math.floor(remaining / daysLeftInMonth()));

  return (
    <Screen loading={loading} refreshing={refreshing} onRefresh={onRefresh}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.username} numberOfLines={1}>
            {user?.name ?? "User"}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.avatar}
          onPress={() => navigation.navigate("Profile")}
        >
          <Text style={styles.avatarText}>
            {getInitials(user?.name ?? "U")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Month summary */}
      <Card style={styles.hero}>
        <Text style={styles.heroLabel}>Spent this month</Text>
        <Text style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(monthTotal)}
        </Text>

        {budget ? (
          <>
            <ProgressBar percentage={budget.percentage} height={10} />
            <View style={styles.between}>
              <Text
                style={[
                  styles.heroNote,
                  { color: usageColor(budget.percentage) },
                ]}
              >
                {remaining >= 0
                  ? `${formatMoney(remaining)} left`
                  : `Over by ${formatMoney(-remaining)}`}
              </Text>
              <Text style={styles.heroNote}>
                of {formatMoney(budget.monthlyLimit)}
              </Text>
            </View>
          </>
        ) : (
          <TouchableOpacity
            style={styles.setBudget}
            onPress={() => navigation.navigate("Budget")}
          >
            <Ionicons name="add-circle" size={18} color={colors.primary} />
            <Text style={styles.setBudgetText}>Set a monthly budget</Text>
          </TouchableOpacity>
        )}
      </Card>

      {/* Quick stats */}
      <View style={styles.statRow}>
        <Card style={styles.stat}>
          <Ionicons name="today-outline" size={20} color={colors.blue} />
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(todayTotal)}
          </Text>
          <Text style={styles.statLabel}>Spent today</Text>
        </Card>
        <Card style={styles.stat}>
          <Ionicons
            name="speedometer-outline"
            size={20}
            color={colors.warning}
          />
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {budget ? formatMoney(dailyAllowance) : "—"}
          </Text>
          <Text style={styles.statLabel}>Safe to spend per day</Text>
        </Card>
      </View>

      {/* Today's transactions */}
      <Text style={styles.sectionTitle}>Today's expenses</Text>
      <Card style={styles.list}>
        {transactions.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={36} color={colors.faint} />
            <Text style={styles.emptyText}>No expenses today</Text>
            <Text style={styles.emptySubText}>
              Tap + to add your first one
            </Text>
          </View>
        ) : (
          transactions.map((t, i) => (
            <TransactionItem key={t._id} transaction={t} divider={i > 0} />
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 16,
    marginBottom: 20,
  },
  greeting: { fontSize: 13, color: colors.muted },
  username: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
    marginTop: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: colors.primary, fontWeight: "700", fontSize: 14 },
  hero: { padding: 22, marginBottom: 12, borderColor: colors.primary + "40" },
  heroLabel: { fontSize: 13, color: colors.muted },
  heroAmount: {
    fontSize: 42,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -1,
    marginTop: 4,
    marginBottom: 18,
  },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  heroNote: { fontSize: 13, fontWeight: "600", color: colors.muted },
  setBudget: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  setBudgetText: { color: colors.primary, fontWeight: "600", fontSize: 13 },
  statRow: { flexDirection: "row", gap: 12, marginBottom: 26 },
  stat: { flex: 1, padding: 16 },
  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    marginTop: 10,
  },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
  },
  list: { paddingVertical: 4, paddingHorizontal: 16 },
  empty: { alignItems: "center", paddingVertical: 32, gap: 6 },
  emptyText: { fontSize: 15, color: colors.muted, fontWeight: "600" },
  emptySubText: { fontSize: 13, color: colors.faint },
});
