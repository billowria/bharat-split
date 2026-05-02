export type SplitType = "equal" | "percentage" | "exact" | "shares";
export type GroupType = "trip" | "flat" | "office" | "event" | "other";
export type SettlementStatus = "pending" | "confirmed";
export type FriendshipStatus = "pending" | "accepted";

export interface UserProfile {
  id: string;
  display_name: string;
  username: string;
  upi_id?: string;
  upi_apps: string[];
  avatar_url?: string;
  trust_score: number;
  preferred_language: string;
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  emoji: string;
  type: GroupType;
  members: string[];
  admin_uid: string;
  budget?: number;
  currency: "INR";
  total_spent: number;
  is_archived: boolean;
  cover_color: string;
  created_at: string;
}

export interface GroupMember {
  uid: string;
  display_name: string;
  avatar_url?: string;
  upi_id?: string;
  net_balance: number;
}

export interface Expense {
  id: string;
  group_id: string;
  title: string;
  amount: number;
  category: string;
  paid_by: string;
  split_type: SplitType;
  splits: Record<string, number>;
  receipt_url?: string;
  note?: string;
  is_settled: boolean;
  created_at: string;
  created_by: string;
}

export interface Settlement {
  id: string;
  group_id: string;
  from_uid: string;
  to_uid: string;
  amount: number;
  upi_ref?: string;
  confirmed_by_creditor: boolean;
  created_at: string;
}

export interface Activity {
  id: string;
  group_id: string;
  type: string;
  actor_uid: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Friendship {
  id: string;
  uids: string[];
  status: FriendshipStatus;
  initiator_uid: string;
  created_at: string;
}

export interface SimplifiedDebt {
  from_uid: string;
  to_uid: string;
  amount: number;
  from_name: string;
  to_name: string;
  from_avatar?: string;
  to_avatar?: string;
}

export const CATEGORIES = [
  { id: "restaurant", label: "Restaurant", icon: "🍽️", group: "Food & Drinks" },
  { id: "chai_coffee", label: "Chai/Coffee", icon: "☕", group: "Food & Drinks" },
  { id: "groceries", label: "Groceries", icon: "🛒", group: "Food & Drinks" },
  { id: "alcohol", label: "Alcohol", icon: "🍺", group: "Food & Drinks" },
  { id: "food_delivery", label: "Food Delivery", icon: "🍕", group: "Food & Drinks" },
  { id: "flights", label: "Flights", icon: "✈️", group: "Travel" },
  { id: "train", label: "Train", icon: "🚂", group: "Travel" },
  { id: "bus", label: "Bus", icon: "🚌", group: "Travel" },
  { id: "cab", label: "Cab/Auto", icon: "🚕", group: "Travel" },
  { id: "petrol", label: "Petrol", icon: "⛽", group: "Travel" },
  { id: "hotel", label: "Hotel", icon: "🏨", group: "Stay" },
  { id: "airbnb", label: "Airbnb", icon: "🏠", group: "Stay" },
  { id: "entry_tickets", label: "Entry Tickets", icon: "🎟️", group: "Activities" },
  { id: "movie", label: "Movie", icon: "🎬", group: "Activities" },
  { id: "electricity", label: "Electricity", icon: "💡", group: "Utilities" },
  { id: "internet", label: "Internet", icon: "📡", group: "Utilities" },
  { id: "clothes", label: "Clothes", icon: "👕", group: "Shopping" },
  { id: "online_shopping", label: "Online Shopping", icon: "📦", group: "Shopping" },
  { id: "maid", label: "Maid", icon: "🧹", group: "Services" },
  { id: "gifts", label: "Gifts", icon: "🎁", group: "Other" },
  { id: "medical", label: "Medical", icon: "💊", group: "Other" },
  { id: "miscellaneous", label: "Miscellaneous", icon: "📋", group: "Other" },
];

export const GROUP_TEMPLATES: Record<GroupType, { categories: string[]; emoji: string; budget: boolean }> = {
  trip: { categories: ["hotel", "flights", "restaurant", "cab", "entry_tickets"], emoji: "🏔️", budget: true },
  flat: { categories: ["electricity", "internet", "groceries", "maid"], emoji: "🏠", budget: false },
  office: { categories: ["restaurant", "chai_coffee", "gifts"], emoji: "🏢", budget: false },
  event: { categories: ["restaurant", "alcohol", "gifts", "entry_tickets"], emoji: "🎉", budget: true },
  other: { categories: ["miscellaneous"], emoji: "📋", budget: false },
};

export const COVER_COLORS = [
  "#4F46E5", "#7C3AED", "#DB2777", "#DC2626",
  "#D97706", "#059669", "#0891B2", "#6366F1",
];

export const UPI_APPS = [
  { id: "gpay", label: "GPay", color: "#4285F4" },
  { id: "phonepe", label: "PhonePe", color: "#5F259F" },
  { id: "paytm", label: "Paytm", color: "#00BAF2" },
  { id: "bhim", label: "BHIM", color: "#FF6B35" },
  { id: "amazonpay", label: "Amazon Pay", color: "#FF9900" },
];
