import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HomeScreen from "../screens/HomeScreen";
import ReportsScreen from "../screens/ReportsScreen";
import AddExpenseScreen from "../screens/AddExpenseScreen";
import BudgetScreen from "../screens/BudgetScreen";
import ProfileScreen from "../screens/ProfileScreen";
import { colors } from "../theme";

export type MainTabParamList = {
  Home: undefined;
  Reports: undefined;
  AddExpense: undefined;
  Budget: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS = {
  Home: ["home", "home-outline"],
  Reports: ["pie-chart", "pie-chart-outline"],
  AddExpense: ["add", "add"],
  Budget: ["wallet", "wallet-outline"],
  Profile: ["person", "person-outline"],
} as const;

export default function MainNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: 6,
          paddingBottom: 8 + insets.bottom,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarIcon: ({ focused, color }) => {
          const name = ICONS[route.name][focused ? 0 : 1];

          // raised action button in the middle of the bar
          if (route.name === "AddExpense") {
            return (
              <View style={styles.addButton}>
                <Ionicons name={name} size={30} color={colors.onPrimary} />
              </View>
            );
          }
          return <Ionicons name={name} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen
        name="AddExpense"
        component={AddExpenseScreen}
        options={{ tabBarLabel: "Add" }}
      />
      <Tab.Screen name="Budget" component={BudgetScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  addButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    marginTop: -26,
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.bg,
    justifyContent: "center",
    alignItems: "center",
  },
});
