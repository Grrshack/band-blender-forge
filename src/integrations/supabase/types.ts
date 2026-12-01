export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      ai_errors: {
        Row: {
          created_at: string
          error_message: string
          id: string
          task: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message: string
          id?: string
          task: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string
          id?: string
          task?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          created_at: string
          id: string
          task: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          task: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          task?: string
          user_id?: string
        }
        Relationships: []
      }
      app_events: {
        Row: {
          created_at: string
          detail: string
          event: string
          id: number
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string
          event: string
          id?: never
          session_id: string
        }
        Update: {
          created_at?: string
          detail?: string
          event?: string
          id?: never
          session_id?: string
        }
        Relationships: []
      }
      custom_genre_cards: {
        Row: {
          bpm: string
          created_at: string
          emoji: string
          exclude: string
          family: string
          feel: string
          id: string
          instrumentation: string
          name: string
          notes: string
          style_template: string
          updated_at: string
          user_id: string
          vocals: string
        }
        ComputedFields: never
        Insert: {
          bpm?: string
          created_at?: string
          emoji?: string
          exclude?: string
          family?: string
          feel?: string
          id?: string
          instrumentation?: string
          name: string
          notes?: string
          style_template: string
          updated_at?: string
          user_id: string
          vocals?: string
        }
        Update: {
          bpm?: string
          created_at?: string
          emoji?: string
          exclude?: string
          family?: string
          feel?: string
          id?: string
          instrumentation?: string
          name?: string
          notes?: string
          style_template?: string
          updated_at?: string
          user_id?: string
          vocals?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          admin_note: string
          created_at: string
          device: string
          id: number
          kind: string
          message: string
          page: string
          rating: number | null
          status: string
          suggestion: string
          tester_name: string
          tool: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          created_at?: string
          device?: string
          id?: never
          kind: string
          message: string
          page?: string
          rating?: number | null
          status?: string
          suggestion?: string
          tester_name?: string
          tool?: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          admin_note?: string
          created_at?: string
          device?: string
          id?: never
          kind?: string
          message?: string
          page?: string
          rating?: number | null
          status?: string
          suggestion?: string
          tester_name?: string
          tool?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      feedback_admins: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      prompt_presets: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      prompt_upvotes: {
        Row: {
          created_at: string
          prompt_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          prompt_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          prompt_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompt_upvotes_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "public_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      public_blends: {
        Row: {
          artists: string[]
          blend_data: NonNullable<Json>
          created_at: string
          id: string
          slug: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          artists?: string[]
          blend_data: NonNullable<Json>
          created_at?: string
          id?: string
          slug: string
          user_id?: string | null
        }
        Update: {
          artists?: string[]
          blend_data?: NonNullable<Json>
          created_at?: string
          id?: string
          slug?: string
          user_id?: string | null
        }
        Relationships: []
      }
      public_prompts: {
        Row: {
          artists: string[] | null
          created_at: string
          drop_at: string | null
          exclude_styles: string | null
          genre_tags: string[] | null
          id: string
          lab_pick: boolean
          recipe_note: string | null
          style_tag: string
          suno_url: string | null
          title: string
          upvotes: number
          user_id: string | null
          vocal_prompt: Json | null
        }
        ComputedFields: never
        Insert: {
          artists?: string[] | null
          created_at?: string
          drop_at?: string | null
          exclude_styles?: string | null
          genre_tags?: string[] | null
          id?: string
          lab_pick?: boolean
          recipe_note?: string | null
          style_tag: string
          suno_url?: string | null
          title: string
          upvotes?: number
          user_id?: string | null
          vocal_prompt?: Json | null
        }
        Update: {
          artists?: string[] | null
          created_at?: string
          drop_at?: string | null
          exclude_styles?: string | null
          genre_tags?: string[] | null
          id?: string
          lab_pick?: boolean
          recipe_note?: string | null
          style_tag?: string
          suno_url?: string | null
          title?: string
          upvotes?: number
          user_id?: string | null
          vocal_prompt?: Json | null
        }
        Relationships: []
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          state: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string
          state?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          state?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      usage_by_day: {
        Row: {
          calls: number | null
          day: string | null
          task: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      usage_by_user: {
        Row: {
          calls_24h: number | null
          calls_7d: number | null
          last_call: string | null
          total_calls: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_usage_summary: { Args: { days?: number }; Returns: Json }
      is_feedback_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      purge_ai_usage: { Args: Record<PropertyKey, never>; Returns: undefined }
      purge_app_events: { Args: Record<PropertyKey, never>; Returns: undefined }
      weekly_top_prompts: {
        Args: { how_many?: number }
        Returns: {
          prompt_id: string
          votes: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
