import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { getCategories } from "../api/categoryApi";
import { createTransaction } from "../api/transactionApi";
import { Category } from "../types";
import Screen from "../components/Screen";
import Card from "../components/Card";
import CategoryIcon from "../components/CategoryIcon";
import Input from "../components/Input";
import Button from "../components/Button";
import { categoryColor, colors, radius } from "../theme";

export default function AddExpenseScreen() {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const data = await getCategories();
      setCategories(data);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const handleSave = async () => {
    if (!(Number(amount) > 0)) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }
    if (!selectedCategory) {
      Alert.alert("Error", "Please select a category");
      return;
    }

    try {
      setLoading(true);
      await createTransaction({
        categoryId: selectedCategory._id,
        amount: Number(amount),
        note,
        date: new Date().toISOString(),
      });
      Alert.alert("Success", "Expense saved!");
      setAmount("");
      setNote("");
      setSelectedCategory(null);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "long",
  });

  return (
    <Screen title="Add expense" subtitle={`Today, ${today}`}>
      {/* Amount */}
      <Card style={styles.amountCard}>
        <Text style={styles.amountLabel}>Amount</Text>
        <View style={styles.amountRow}>
          <Text style={styles.currency}>₹</Text>
          <TextInput
            style={[
              styles.amountInput,
              { width: Math.max(1, amount.length) * 31 + 12 },
            ]}
            placeholder="0"
            placeholderTextColor={colors.faint}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            maxLength={10}
          />
        </View>
      </Card>

      {/* Categories */}
      <Text style={styles.sectionLabel}>Category</Text>
      {categoriesLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.spinner} />
      ) : (
        <View style={styles.grid}>
          {categories.map((cat) => {
            const isSelected = selectedCategory?._id === cat._id;
            const color = categoryColor(cat.name);
            return (
              <View key={cat._id} style={styles.cell}>
                <TouchableOpacity
                  style={[
                    styles.tile,
                    isSelected && {
                      borderColor: color,
                      backgroundColor: color + "14",
                    },
                  ]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <CategoryIcon icon={cat.icon} color={color} size={40} />
                  <Text
                    style={[styles.tileText, isSelected && styles.tileActive]}
                    numberOfLines={1}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      <Input
        label="Note"
        icon="create-outline"
        placeholder="Add a description (optional)"
        value={note}
        onChangeText={setNote}
        multiline
      />

      <Button
        label="Save expense"
        icon="checkmark"
        onPress={handleSave}
        loading={loading}
        style={styles.save}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  amountCard: { alignItems: "center", paddingVertical: 24, marginBottom: 24 },
  amountLabel: { fontSize: 13, color: colors.muted },
  amountRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  currency: {
    fontSize: 30,
    fontWeight: "700",
    color: colors.primary,
    marginRight: 6,
  },
  amountInput: {
    fontSize: 52,
    fontWeight: "800",
    color: colors.text,
    padding: 0,
    textAlign: "center",
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: 10,
  },
  spinner: { marginVertical: 24 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
    marginBottom: 14,
  },
  cell: { width: "25%", paddingHorizontal: 5, marginBottom: 10 },
  tile: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 4,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  tileText: { fontSize: 11, color: colors.muted },
  tileActive: { color: colors.text, fontWeight: "700" },
  save: { marginTop: 6 },
});
