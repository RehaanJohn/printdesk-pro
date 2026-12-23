export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      social_posts: {
        Row: {
          id: string;
          date: string;
          caption: string;
          description: string | null;
          image_url: string | null;
          linked_models: Json[] | null;
          status: string;
          created_at: string;
          format?: string;
          media?: Json[] | null;
          hashtags?: string | null;
          account_id?: string | null;
          scheduled_at?: string | null;
          tz?: string;
          rights_confirmed?: boolean;
          approval_digest?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          publish_state?: string;
          ig_container_id?: string | null;
          ig_media_id?: string | null;
          ig_permalink?: string | null;
          attempts?: number;
          last_error?: string | null;
          last_attempt_at?: string | null;
          published_at?: string | null;
        };
        Insert: {
          id?: string;
          date: string;
          caption: string;
          description?: string | null;
          image_url?: string | null;
          linked_models?: Json[] | null;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          caption?: string;
          description?: string | null;
          image_url?: string | null;
          linked_models?: Json[] | null;
          status?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      dreamforge_products: {
        Row: {
          base_price: number;
          category: string;
          created_at: string;
          description: string | null;
          dimensions: string | null;
          featured: boolean;
          id: string;
          image_url: string | null;
          is_available: boolean;
          sort_order: number;
          span_class: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          base_price?: number;
          category: string;
          created_at?: string;
          description?: string | null;
          dimensions?: string | null;
          featured?: boolean;
          id?: string;
          image_url?: string | null;
          is_available?: boolean;
          sort_order?: number;
          span_class?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          base_price?: number;
          category?: string;
          created_at?: string;
          description?: string | null;
          dimensions?: string | null;
          featured?: boolean;
          id?: string;
          image_url?: string | null;
          is_available?: boolean;
          sort_order?: number;
          span_class?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          earliest_date?: string | null;
          queue_position?: number | null;
          created_at: string;
          customer_name: string;
          due_date: string | null;
          failed_prints: any[];
          filament_grams: number;
          production_cost: number;
          quoted_price: number;
          id: string;
          is_outsourced?: boolean;
          outsourced_vendor?: string | null;
          customer_phone?: string | null;
          customer_email?: string | null;
          delivery_address?: string | null;
          order_mode?: string | null;
          enquiry_details?: Json | null;
          item_description: string;
          notes: string | null;
          print_hours: number;
          status: string;
          type: string;
          updated_at: string;
        };
        Insert: {
          earliest_date?: string | null;
          queue_position?: number | null;
          created_at?: string;
          customer_name: string;
          due_date?: string | null;
          failed_prints?: any[];
          filament_grams?: number;
          production_cost?: number;
          quoted_price?: number;
          id?: string;
          is_outsourced?: boolean;
          outsourced_vendor?: string | null;
          customer_phone?: string | null;
          customer_email?: string | null;
          delivery_address?: string | null;
          order_mode?: string | null;
          enquiry_details?: Json | null;
          item_description: string;
          notes?: string | null;
          print_hours?: number;
          status?: string;
          type?: string;
          updated_at?: string;
        };
        Update: {
          earliest_date?: string | null;
          queue_position?: number | null;
          created_at?: string;
          customer_name?: string;
          due_date?: string | null;
          failed_prints?: any[];
          filament_grams?: number;
          production_cost?: number;
          quoted_price?: number;
          id?: string;
          is_outsourced?: boolean;
          outsourced_vendor?: string | null;
          customer_phone?: string | null;
          customer_email?: string | null;
          delivery_address?: string | null;
          order_mode?: string | null;
          enquiry_details?: Json | null;
          item_description?: string;
          notes?: string | null;
          print_hours?: number;
          status?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pricing_rates: {
        Row: {
          design_pct: number;
          electricity_rate_per_hour: number;
          filament_cost_per_gram: number;
          id: string;
          labour_pct: number;
          machine_rate_per_hour: number;
          maintenance_pct: number;
          packaging_flat: number;
          profit_margin_pct: number;
          risk_pct: number;
          updated_at: string;
        };
        Insert: {
          design_pct?: number;
          electricity_rate_per_hour?: number;
          filament_cost_per_gram?: number;
          id?: string;
          labour_pct?: number;
          machine_rate_per_hour?: number;
          maintenance_pct?: number;
          packaging_flat?: number;
          profit_margin_pct?: number;
          risk_pct?: number;
          updated_at?: string;
        };
        Update: {
          design_pct?: number;
          electricity_rate_per_hour?: number;
          filament_cost_per_gram?: number;
          id?: string;
          labour_pct?: number;
          machine_rate_per_hour?: number;
          maintenance_pct?: number;
          packaging_flat?: number;
          profit_margin_pct?: number;
          risk_pct?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      teams: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          owner_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          owner_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      team_invitations: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string;
          role: string;
          team_id: string;
          token: string;
          updated_at: string;
        };
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email: string;
          expires_at: string;
          id?: string;
          invited_by: string;
          role?: string;
          team_id: string;
          token: string;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string;
          role?: string;
          team_id?: string;
          token?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      team_members: {
        Row: {
          id: string;
          joined_at: string;
          role: string;
          team_id: string;
          user_email: string;
          user_id: string;
        };
        Insert: {
          id?: string;
          joined_at?: string;
          role?: string;
          team_id: string;
          user_email?: string;
          user_id: string;
        };
        Update: {
          id?: string;
          joined_at?: string;
          role?: string;
          team_id?: string;
          user_email?: string;
          user_id?: string;
        };
        Relationships: [];
      };

      website_feedback: {
        Row: {
          created_at: string;
          email: string | null;
          id: string;
          may_publish: boolean;
          message: string;
          name: string;
          organisation: string | null;
          published: boolean;
          rating: number;
          service: string | null;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          id: string;
          may_publish?: boolean;
          message: string;
          name: string;
          organisation?: string | null;
          published?: boolean;
          rating: number;
          service?: string | null;
        };
        Update: { published?: boolean };
        Relationships: [];
      };
      trending_models: {
        Row: {
          creator: string | null;
          downloads_count: number | null;
          external_id: string;
          id: string;
          image_url: string | null;
          likes_count: number | null;
          model_url: string;
          platform: string;
          posted_to_ig: boolean | null;
          scraped_at: string;
          title: string;
          topic: string | null;
        };
        Insert: {
          creator?: string | null;
          downloads_count?: number | null;
          external_id: string;
          id?: string;
          image_url?: string | null;
          likes_count?: number | null;
          model_url: string;
          platform: string;
          posted_to_ig?: boolean | null;
          scraped_at?: string;
          title: string;
          topic?: string | null;
        };
        Update: {
          creator?: string | null;
          downloads_count?: number | null;
          external_id?: string;
          id?: string;
          image_url?: string | null;
          likes_count?: number | null;
          model_url?: string;
          platform?: string;
          posted_to_ig?: boolean | null;
          scraped_at?: string;
          title?: string;
          topic?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
