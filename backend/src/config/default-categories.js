// categories seeded for every new user
module.exports = [
  { name: "Food", icon: "restaurant-outline", group: "Food" },
  { name: "Groceries", icon: "cart-outline", group: "Groceries" },
  { name: "Tea/Coffee", icon: "cafe-outline", group: "Food" },
  { name: "Travel", icon: "bus-outline", group: "Travel" },
  { name: "Petrol", icon: "car-outline", group: "Travel" },
  { name: "Recharges", icon: "phone-portrait-outline", group: "Recharges" },
  { name: "Wifi", icon: "wifi-outline", group: "Recharges" },
  { name: "Electricity", icon: "flash-outline", group: "Bills" },
  { name: "Water Bill", icon: "water-outline", group: "Bills" },
  { name: "EMI", icon: "card-outline", group: "EMI" },
  { name: "Home", icon: "home-outline", group: "Home" },
  { name: "Others", icon: "ellipsis-horizontal-outline", group: "Others" },
].map((category) => ({ ...category, isDefault: true }));
