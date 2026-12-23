import type { Json } from "@/integrations/supabase/types";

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
  is_outsourced?: boolean;
  outsourced_vendor?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  delivery_address?: string | null;
  order_mode?: string | null;
  earliest_date?: string | null; // the customer's "deliver no earlier than" (website)
  queue_position?: number | null; // place in the Pending column (Suggested order / drag)
  enquiry_details?: Json | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  title: string;
  category: "Gaming & Anime" | "Pop Culture & Sports" | "Desk & Functional" | "Sculptures & Decor" | "Custom Gifts & Wearables";
  image_url: string | null;
  base_price: number;
  dimensions: string | null;
  description: string | null;
  span_class: string;
  featured: boolean;
  sort_order: number;
  is_available: boolean;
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
