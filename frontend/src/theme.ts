export const colors = {
  bg: "#0B0D0C",
  surface: "#151816",
  surfaceAlt: "#1F2421",
  border: "#262C28",
  text: "#F4F7F5",
  muted: "#8B958F",
  faint: "#535C57",
  primary: "#39FF14",
  primarySoft: "#39FF1418",
  onPrimary: "#07120A",
  warning: "#FAC775",
  danger: "#FF5C5C",
  blue: "#85B7EB",
};

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const chartColors = [
  "#39FF14",
  "#85B7EB",
  "#F0997B",
  "#F4C0D1",
  "#B4A0F5",
  "#FAC775",
  "#8B958F",
];

const categoryColors: Record<string, string> = {
  Food: "#39FF14",
  Groceries: "#FAC775",
  "Tea/Coffee": "#F0997B",
  Travel: "#85B7EB",
  Petrol: "#F4C0D1",
  Recharges: "#B4A0F5",
  Wifi: "#B4A0F5",
  Electricity: "#FAC775",
  "Water Bill": "#85B7EB",
  EMI: "#F0997B",
  Home: "#85B7EB",
};

export const categoryColor = (name?: string) =>
  categoryColors[name ?? ""] ?? colors.muted;

export const usageColor = (percentage: number) => {
  if (percentage >= 100) return colors.danger;
  if (percentage >= 75) return colors.warning;
  return colors.primary;
};
