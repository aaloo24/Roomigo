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
          job_title?: string | null
          occupation?: string | null
          photo_path?: string | null
          updated_at?: string
        }
        Relationships: []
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
      join_waitlist: { Args: { p_city: string; p_email: string }; Returns: undefined }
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
