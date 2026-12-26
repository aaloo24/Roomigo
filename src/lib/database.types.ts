export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      consents: {
        Row: {
          agreed_at: string
          document: string
          id: number
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          agreed_at?: string
          document: string
          id?: never
          user_id: string
          version: string
        }
        Update: {
          agreed_at?: string
          document?: string
          id?: never
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          match_id: string
          read_a: number | null
          read_b: number | null
        }
        ComputedFields: never
        Insert: {
          match_id: string
          read_a?: number | null
          read_b?: number | null
        }
        Update: {
          match_id?: string
          read_a?: number | null
          read_b?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'conversations_match_id_fkey'
            columns: ['match_id']
            isOneToOne: true
            referencedRelation: 'matches'
            referencedColumns: ['id']
          },
        ]
      }
      filters: {
        Row: {
          age_max: number
          age_min: number
          flat: string | null
          id: string
          nearby_only: boolean
          no_drinking: boolean
          no_smoking: boolean
          occupation: string | null
          updated_at: string
          veg_only: boolean
        }
        ComputedFields: never
        Insert: {
          age_max?: number
          age_min?: number
          flat?: string | null
          id: string
          nearby_only?: boolean
          no_drinking?: boolean
          no_smoking?: boolean
          occupation?: string | null
          updated_at?: string
          veg_only?: boolean
        }
        Update: {
          age_max?: number
          age_min?: number
          flat?: string | null
          id?: string
          nearby_only?: boolean
          no_drinking?: boolean
          no_smoking?: boolean
          occupation?: string | null
          updated_at?: string
          veg_only?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'filters_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      found_roommates: {
        Row: {
          found_at: string
          match_id: string | null
          through_app: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          found_at?: string
          match_id?: string | null
          through_app: boolean
          user_id: string
        }
        Update: {
          found_at?: string
          match_id?: string | null
          through_app?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'found_roommates_match_id_fkey'
            columns: ['match_id']
            isOneToOne: false
            referencedRelation: 'matches'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'found_roommates_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      lifestyle: {
        Row: {
          cleanliness: string
          drinking: string
          food: string
          guests: string
          id: string
          languages: string[]
          sleep: string
          smoking: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cleanliness: string
          drinking: string
          food: string
          guests: string
          id: string
          languages: string[]
          sleep: string
          smoking: string
          updated_at?: string
        }
        Update: {
          cleanliness?: string
          drinking?: string
          food?: string
          guests?: string
          id?: string
          languages?: string[]
          sleep?: string
          smoking?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'lifestyle_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      localities: {
        Row: {
          city: string
          id: number
          name: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          city: string
          id?: never
          name: string
          zone: string
        }
        Update: {
          city?: string
          id?: never
          name?: string
          zone?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          created_at: string
          id: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: 'matches_user_a_fkey'
            columns: ['user_a']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'matches_user_b_fkey'
            columns: ['user_b']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          match_id: string
          sender_id: string
          seq: number
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id: string
          match_id: string
          sender_id: string
          seq?: never
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          match_id?: string
          sender_id?: string
          seq?: never
        }
        Relationships: [
          {
            foreignKeyName: 'messages_match_id_fkey'
            columns: ['match_id']
            isOneToOne: false
            referencedRelation: 'conversations'
            referencedColumns: ['match_id']
          },
          {
            foreignKeyName: 'messages_sender_id_fkey'
            columns: ['sender_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      preferences: {
        Row: {
          area_ids: number[]
          budget_max: number
          budget_min: number
          city: string
          flat_status: string
          id: string
          move_in: string
          open_to: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_ids: number[]
          budget_max: number
          budget_min: number
          city: string
          flat_status: string
          id: string
          move_in: string
          open_to: string[]
          updated_at?: string
        }
        Update: {
          area_ids?: number[]
          budget_max?: number
          budget_min?: number
          city?: string
          flat_status?: string
          id?: string
          move_in?: string
          open_to?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'preferences_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profile_private: {
        Row: {
          date_of_birth: string
          id: string
          last_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          date_of_birth: string
          id: string
          last_name?: string | null
          updated_at?: string
        }
        Update: {
          date_of_birth?: string
          id?: string
          last_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          bio: string | null
          college: string | null
          company: string | null
          completed_at: string | null
          created_at: string
          first_name: string
          gender: string
          id: string
          is_demo: boolean
          job_title: string | null
          occupation: string | null
          photo_path: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          college?: string | null
          company?: string | null
          completed_at?: string | null
          created_at?: string
          first_name: string
          gender: string
          id: string
          is_demo?: boolean
          job_title?: string | null
          occupation?: string | null
          photo_path?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          college?: string | null
          company?: string | null
          completed_at?: string | null
          created_at?: string
          first_name?: string
          gender?: string
          id?: string
          is_demo?: boolean
          job_title?: string | null
          occupation?: string | null
          photo_path?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      swipes: {
        Row: {
          action: string
          created_at: string
          note: string | null
          swiper_id: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          note?: string | null
          swiper_id: string
          target_id: string
        }
        Update: {
          action?: string
          created_at?: string
          note?: string | null
          swiper_id?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'swipes_swiper_id_fkey'
            columns: ['swiper_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'swipes_target_id_fkey'
            columns: ['target_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      waitlist: {
        Row: {
          city: string
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          city?: string
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_profile: { Args: Record<PropertyKey, never>; Returns: undefined }
      count_sample_swipes: { Args: Record<PropertyKey, never>; Returns: number }
      discover: {
        Args: { p_limit?: number }
        Returns: {
          age: number
          area_ids: number[]
          bio: string
          budget_max: number
          budget_min: number
          budget_score: number
          cleanliness: string
          college: string
          company: string
          drinking: string
          first_name: string
          flat_status: string
          food: string
          food_score: number
          gender: string
          guests: string
          id: string
          is_demo: boolean
          job_title: string
          languages: string[]
          lifestyle_score: number
          location_score: number
          move_in: string
          occupation: string
          occupation_score: number
          photo_path: string
          score: number
          sent_super: boolean
          sleep: string
          smoking: string
          super_note: string
        }[]
      }
      found_roommate: { Args: { p_match?: string }; Returns: undefined }
      join_waitlist: { Args: { p_city: string; p_email: string }; Returns: undefined }
      look_again: { Args: Record<PropertyKey, never>; Returns: undefined }
      matched_person: {
        Args: { p_match: string }
        Returns: {
          age: number
          area_ids: number[]
          bio: string
          budget_max: number
          budget_min: number
          budget_score: number
          cleanliness: string
          college: string
          company: string
          drinking: string
          first_name: string
          flat_status: string
          food: string
          food_score: number
          gender: string
          guests: string
          id: string
          is_demo: boolean
          job_title: string
          languages: string[]
          lifestyle_score: number
          location_score: number
          move_in: string
          occupation: string
          occupation_score: number
          photo_path: string
          score: number
          sleep: string
          smoking: string
        }[]
      }
      my_matches: {
        Args: Record<PropertyKey, never>
        Returns: {
          age: number
          college: string
          company: string
          first_name: string
          has_found: boolean
          id: string
          is_demo: boolean
          is_new: boolean
          job_title: string
          last_at: string
          last_body: string
          last_is_mine: boolean
          match_id: string
          matched_at: string
          occupation: string
          photo_path: string
          score: number
          unread: number
        }[]
      }
      read_chat: { Args: { p_match: string }; Returns: undefined }
      restart_samples: { Args: Record<PropertyKey, never>; Returns: undefined }
      sample_reply: { Args: { p_match: string }; Returns: undefined }
      send_message: {
        Args: { p_body: string; p_id: string; p_match: string }
        Returns: {
          body: string
          created_at: string
          id: string
          match_id: string
          sender_id: string
          seq: number
        }
        SetofOptions: {
          from: '*'
          to: 'messages'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      swipe: { Args: { p_action: string; p_note?: string; p_target: string }; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
