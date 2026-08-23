export type OrderStatus = "pending" | "printing" | "ready_for_delivery" | "delivered" | "cancelled";

export interface Order {
  id: string;
  customer_name: string;
  item_description: string;
  type: string;
  due_date: string | null;
  notes: string | null;
  filament_grams: number;
  print_hours: number;
  status: OrderStatus;
  production_cost: number;
  quoted_price: number;
  failed_prints: { date: string; filament_wasted: number; hours_wasted: number; cost: number }[];
  created_at: string;
  updated_at: string;
}

export interface MockUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

// Mocked current user (replace once auth is added)
export const CURRENT_USER: MockUser = {
  id: "mock-user-1",
  name: "Studio Operator",
  email: "operator@dreamforge.local",
  role: "owner",
};
