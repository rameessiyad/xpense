import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";
import {
  updateProfile,
  changePassword,
  deleteAccount,
  getStats,
} from "../api/profileApi";
import Screen from "../components/Screen";
import Card from "../components/Card";
import CategoryIcon, { IconName } from "../components/CategoryIcon";
import BottomSheet from "../components/BottomSheet";
import Input from "../components/Input";
import Button from "../components/Button";
import { colors, radius } from "../theme";
import { formatMoney, getInitials } from "../utils/format";

const SettingRow = ({
  icon,
  color,
  label,
  hint,
  onPress,
  divider,
}: {
  icon: IconName;
  color: string;
  label: string;
  hint: string;
  onPress?: () => void;
  divider?: boolean;
}) => (
  <TouchableOpacity
    style={[styles.settingRow, divider && styles.divider]}
    onPress={onPress}
    disabled={!onPress}
  >
    <CategoryIcon icon={icon} color={color} size={40} />
    <View style={styles.flex}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Text style={styles.settingHint}>{hint}</Text>
    </View>
    {onPress ? (
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    ) : (
      <Text style={styles.soon}>Soon</Text>
    )}
  </TouchableOpacity>
);

const currencies = ["INR", "USD", "EUR", "GBP", "AED"];

export default function ProfileScreen() {
  const { user, logout, updateUser } = useAuth();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(
    user?.currency ?? "INR",
  );
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({
    totalTransactions: 0,
    monthTotal: 0,
    totalCategories: 0,
  });

  // Edit profile state
  const [name, setName] = useState(user?.name ?? "");

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, []),
  );

  const fetchStats = async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (error) {
      // fail silently for stats
    }
  };

  const handleSaveProfile = async () => {
    if (!name) {
      Alert.alert("Error", "Name is required");
      return;
    }
    try {
      setSaving(true);
      const updatedUser = await updateProfile({
        name,
        currency: selectedCurrency,
      });
      // update auth context with new user data
      updateUser(updatedUser);
      Alert.alert("Success", "Profile updated successfully");
      setEditModalVisible(false);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Error", "All fields are required");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "New passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }
    try {
      setSaving(true);
      await changePassword({ currentPassword, newPassword });
      Alert.alert("Success", "Password changed successfully");
      setPasswordModalVisible(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete account",
      "This will permanently delete your account and all your data. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAccount();
              logout();
            } catch (error: any) {
              Alert.alert("Error", error.message);
            }
          },
        },
      ],
    );
  };

  const handleLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: logout },
    ]);
  };

  return (
    <>
      <Screen title="Profile">
        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {getInitials(user?.name ?? "U")}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => {
              setName(user?.name ?? "");
              setSelectedCurrency(user?.currency ?? "INR");
              setEditModalVisible(true);
            }}
          >
            <Ionicons name="pencil-outline" size={14} color={colors.primary} />
            <Text style={styles.editBtnText}>Edit profile</Text>
          </TouchableOpacity>

          <View style={styles.statsRow}>
            {[
              ["Expenses", String(stats.totalTransactions)],
              ["This month", formatMoney(stats.monthTotal)],
              ["Categories", String(stats.totalCategories)],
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
        </Card>

        <Text style={styles.sectionTitle}>Account</Text>
        <Card style={styles.settings}>
          <SettingRow
            icon="lock-closed-outline"
            color={colors.blue}
            label="Change password"
            hint="Update your password"
            onPress={() => setPasswordModalVisible(true)}
          />
        </Card>

        <Text style={styles.sectionTitle}>Preferences</Text>
        <Card style={styles.settings}>
          <SettingRow
            icon="notifications-outline"
            color={colors.primary}
            label="Notifications"
            hint="Budget alerts"
          />
          <SettingRow
            icon="pricetag-outline"
            color={colors.warning}
            label="Categories"
            hint="Manage your categories"
            divider
          />
          <SettingRow
            icon="download-outline"
            color="#F0997B"
            label="Export data"
            hint="Download as CSV"
            divider
          />
        </Card>

        <Button
          label="Log out"
          icon="log-out-outline"
          variant="danger"
          onPress={handleLogout}
        />
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDeleteAccount}
        >
          <Text style={styles.deleteText}>Delete account</Text>
        </TouchableOpacity>
      </Screen>

      <BottomSheet
        visible={editModalVisible}
        title="Edit profile"
        onClose={() => setEditModalVisible(false)}
      >
        <Input
          label="Full name"
          icon="person-outline"
          placeholder="Your name"
          value={name}
          onChangeText={setName}
        />
        <Text style={styles.fieldLabel}>Currency</Text>
        <View style={styles.currencyRow}>
          {currencies.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, selectedCurrency === c && styles.chipActive]}
              onPress={() => setSelectedCurrency(c)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCurrency === c && styles.chipTextActive,
                ]}
              >
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Button
          label="Save changes"
          onPress={handleSaveProfile}
          loading={saving}
        />
      </BottomSheet>

      <BottomSheet
        visible={passwordModalVisible}
        title="Change password"
        onClose={() => setPasswordModalVisible(false)}
      >
        <Input
          label="Current password"
          icon="lock-closed-outline"
          placeholder="••••••••"
          password
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <Input
          label="New password"
          icon="key-outline"
          placeholder="Min. 6 characters"
          password
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <Input
          label="Confirm new password"
          icon="key-outline"
          placeholder="••••••••"
          password
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <Button
          label="Update password"
          onPress={handleChangePassword}
          loading={saving}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  profileCard: { alignItems: "center", marginBottom: 24, paddingTop: 24 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: { fontSize: 26, fontWeight: "800", color: colors.onPrimary },
  userName: { fontSize: 20, fontWeight: "700", color: colors.text },
  userEmail: { fontSize: 13, color: colors.muted, marginTop: 3 },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    marginTop: 14,
  },
  editBtnText: { color: colors.primary, fontSize: 13, fontWeight: "600" },
  statsRow: {
    flexDirection: "row",
    alignSelf: "stretch",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 20,
    paddingTop: 16,
  },
  stat: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 18, fontWeight: "700", color: colors.text },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: 10,
  },
  settings: { paddingVertical: 4, paddingHorizontal: 14, marginBottom: 20 },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  settingLabel: { fontSize: 15, color: colors.text, fontWeight: "600" },
  settingHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
  soon: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.muted,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  deleteBtn: { alignItems: "center", padding: 16 },
  deleteText: {
    color: colors.faint,
    fontSize: 13,
    textDecorationLine: "underline",
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: 8,
  },
  currencyRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { fontSize: 13, color: colors.muted, fontWeight: "600" },
  chipTextActive: { color: colors.onPrimary, fontWeight: "700" },
});
