export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'blocks_blocked_id_fkey'
            columns: ['blocked_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'blocks_blocker_id_fkey'
            columns: ['blocker_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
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
      favorites: {
        Row: {
          created_at: string
          owner_id: string
          person_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          owner_id: string
          person_id: string
        }
        Update: {
          created_at?: string
          owner_id?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'favorites_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'favorites_person_id_fkey'
            columns: ['person_id']
            isOneToOne: false
            referencedRelation: 'profiles'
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
          lat: number
          lng: number
          name: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          city: string
          id?: never
          lat: number
          lng: number
          name: string
          zone: string
        }
        Update: {
          city?: string
          id?: never
          lat?: number
          lng?: number
          name?: string
          zone?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          created_at: string
          ended_at: string | null
          id: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          id?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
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
      places: {
        Row: {
          city: string
          id: number
          kind: string
          lat: number
          lng: number
          name: string
        }
        ComputedFields: never
        Insert: {
          city: string
          id?: never
          kind: string
          lat: number
          lng: number
          name: string
        }
        Update: {
          city?: string
          id?: never
          kind?: string
          lat?: number
          lng?: number
          name?: string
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
          place_id: number | null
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
          place_id?: number | null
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
          place_id?: number | null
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
          {
            foreignKeyName: 'preferences_place_id_fkey'
            columns: ['place_id']
            isOneToOne: false
            referencedRelation: 'places'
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
      quiz_answers: {
        Row: {
          bed: string
          bills: string
          cooking: string
          home_days: string
          id: string
          music: string
          noise: string
          pets: string
          updated_at: string
          wake: string
          weekends: string
        }
        ComputedFields: never
        Insert: {
          bed: string
          bills: string
          cooking: string
          home_days: string
          id: string
          music: string
          noise: string
          pets: string
          updated_at?: string
          wake: string
          weekends: string
        }
        Update: {
          bed?: string
          bills?: string
          cooking?: string
          home_days?: string
          id?: string
          music?: string
          noise?: string
          pets?: string
          updated_at?: string
          wake?: string
          weekends?: string
        }
        Relationships: [
          {
            foreignKeyName: 'quiz_answers_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      reports: {
        Row: {
          closed_at: string | null
          created_at: string
          details: string | null
          evidence: NonNullable<Json>
          id: string
          outcome: string | null
          reason: string
          reported_id: string | null
          reported_name: string
          reporter_id: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          details?: string | null
          evidence: NonNullable<Json>
          id?: string
          outcome?: string | null
          reason: string
          reported_id?: string | null
          reported_name: string
          reporter_id?: string | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          details?: string | null
          evidence?: NonNullable<Json>
          id?: string
          outcome?: string | null
          reason?: string
          reported_id?: string | null
          reported_name?: string
          reporter_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'reports_reported_id_fkey'
            columns: ['reported_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey'
            columns: ['reporter_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      room_amenities: {
        Row: {
          amenity: string
          room_id: string
        }
        ComputedFields: never
        Insert: {
          amenity: string
          room_id: string
        }
        Update: {
          amenity?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'room_amenities_room_id_fkey'
            columns: ['room_id']
            isOneToOne: false
            referencedRelation: 'room_listings'
            referencedColumns: ['id']
          },
        ]
      }
      room_images: {
        Row: {
          path: string
          position: number
          room_id: string
        }
        ComputedFields: never
        Insert: {
          path: string
          position: number
          room_id: string
        }
        Update: {
          path?: string
          position?: number
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'room_images_room_id_fkey'
            columns: ['room_id']
            isOneToOne: false
            referencedRelation: 'room_listings'
            referencedColumns: ['id']
          },
        ]
      }
      room_listings: {
        Row: {
          area_ids: number[]
          city: string
          created_at: string
          deposit: number | null
          description: string | null
          fresh_until: string
          id: string
          is_open: boolean
          kind: string
          lat: number | null
          lng: number | null
          move_in: string
          occupancy: number | null
          open_to: string[]
          owner_id: string
          rent: number
          room_type: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_ids: number[]
          city: string
          created_at?: string
          deposit?: number | null
          description?: string | null
          fresh_until: string
          id: string
          is_open?: boolean
          kind: string
          lat?: number | null
          lng?: number | null
          move_in: string
          occupancy?: number | null
          open_to: string[]
          owner_id: string
          rent: number
          room_type?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          area_ids?: number[]
          city?: string
          created_at?: string
          deposit?: number | null
          description?: string | null
          fresh_until?: string
          id?: string
          is_open?: boolean
          kind?: string
          lat?: number | null
          lng?: number | null
          move_in?: string
          occupancy?: number | null
          open_to?: string[]
          owner_id?: string
          rent?: number
          room_type?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'room_listings_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      room_requests: {
        Row: {
          answer: string | null
          created_at: string
          note: string | null
          room_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          created_at?: string
          note?: string | null
          room_id: string
          sender_id: string
        }
        Update: {
          answer?: string | null
          created_at?: string
          note?: string | null
          room_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'room_requests_room_id_fkey'
            columns: ['room_id']
            isOneToOne: false
            referencedRelation: 'room_listings'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'room_requests_sender_id_fkey'
            columns: ['sender_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      saved_rooms: {
        Row: {
          created_at: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          room_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'saved_rooms_room_id_fkey'
            columns: ['room_id']
            isOneToOne: false
            referencedRelation: 'room_listings'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'saved_rooms_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      suspensions: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'suspensions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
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
      verifications: {
        Row: {
          domain: string
          email: string
          kind: string
          user_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          domain: string
          email: string
          kind: string
          user_id: string
          verified_at?: string
        }
        Update: {
          domain?: string
          email?: string
          kind?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'verifications_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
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
          source: string | null
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          email: string
          id?: string
          source?: string | null
        }
        Update: {
          city?: string
          created_at?: string
          email?: string
          id?: string
          source?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      am_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      answer_room_request: { Args: { p_accept: boolean; p_room: string; p_sender: string }; Returns: string }
      ask_about_room: { Args: { p_note?: string; p_room: string }; Returns: string }
      block_person: { Args: { p_target: string }; Returns: undefined }
      close_report: { Args: { p_outcome: string; p_report: string }; Returns: undefined }
      complete_profile: { Args: Record<PropertyKey, never>; Returns: undefined }
      count_sample_swipes: { Args: Record<PropertyKey, never>; Returns: number }
      delete_account: { Args: Record<PropertyKey, never>; Returns: undefined }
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
          cleanliness_score: number
          college: string
          company: string
          drinking: string
          first_name: string
          flat_status: string
          food: string
          food_score: number
          gender: string
          guests: string
          has_quiz: boolean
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
          quiz: Json
          schedule_score: number
          score: number
          sent_super: boolean
          sleep: string
          smoking: string
          super_note: string
          verified_domain: string
          verified_kind: string
        }[]
      }
      end_match: { Args: { p_match: string }; Returns: undefined }
      find_rooms: {
        Args: {
          p_amenities?: string[]
          p_kind?: string
          p_limit?: number
          p_max_rent?: number
          p_nearby?: boolean
          p_offset?: number
          p_room_type?: string
          p_sort?: string
        }
        Returns: Database['public']['CompositeTypes']['room_card'][]
        SetofOptions: {
          from: '*'
          to: 'room_card'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      finish_email_check: { Args: { p_check: string }; Returns: string }
      found_roommate: { Args: { p_match?: string }; Returns: undefined }
      founder_stats: { Args: { p_days?: number; p_samples?: boolean }; Returns: Json }
      join_waitlist: { Args: { p_city: string; p_email: string }; Returns: undefined }
      lift_pause: { Args: { p_person: string }; Returns: undefined }
      list_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          details: string
          evidence: Json
          id: string
          is_demo: boolean
          is_paused: boolean
          outcome: string
          photo_path: string
          reason: string
          reported_id: string
          reported_name: string
          reports_about: number
        }[]
      }
      look_again: { Args: Record<PropertyKey, never>; Returns: undefined }
      mark_active: { Args: Record<PropertyKey, never>; Returns: undefined }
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
          cleanliness_score: number
          college: string
          company: string
          drinking: string
          first_name: string
          flat_status: string
          food: string
          food_score: number
          gender: string
          guests: string
          has_quiz: boolean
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
          quiz: Json
          schedule_score: number
          score: number
          sleep: string
          smoking: string
          verified_domain: string
          verified_kind: string
        }[]
      }
      my_blocks: {
        Args: Record<PropertyKey, never>
        Returns: {
          blocked_at: string
          first_name: string
          id: string
          is_demo: boolean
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
          verified_kind: string
        }[]
      }
      my_room_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          age: number
          asked_at: string
          college: string
          company: string
          first_name: string
          id: string
          is_demo: boolean
          job_title: string
          note: string
          occupation: string
          photo_path: string
          room_id: string
          room_title: string
          score: number
          verified_kind: string
        }[]
      }
      my_rooms: {
        Args: Record<PropertyKey, never>
        Returns: Database['public']['CompositeTypes']['room_card'][]
        SetofOptions: {
          from: '*'
          to: 'room_card'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      my_saved: {
        Args: Record<PropertyKey, never>
        Returns: {
          age: number
          area_ids: number[]
          bio: string
          budget_max: number
          budget_min: number
          budget_score: number
          cleanliness: string
          cleanliness_score: number
          college: string
          company: string
          drinking: string
          first_name: string
          flat_status: string
          food: string
          food_score: number
          gender: string
          guests: string
          has_quiz: boolean
          id: string
          is_demo: boolean
          is_match: boolean
          job_title: string
          languages: string[]
          lifestyle_score: number
          location_score: number
          move_in: string
          my_action: string
          occupation: string
          occupation_score: number
          photo_path: string
          quiz: Json
          schedule_score: number
          score: number
          sleep: string
          smoking: string
          verified_domain: string
          verified_kind: string
        }[]
      }
      my_saved_rooms: {
        Args: Record<PropertyKey, never>
        Returns: Database['public']['CompositeTypes']['room_card'][]
        SetofOptions: {
          from: '*'
          to: 'room_card'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      post_room: {
        Args: {
          p_amenities: string[]
          p_area_ids: number[]
          p_deposit: number
          p_description: string
          p_kind: string
          p_lat?: number
          p_lng?: number
          p_move_in: string
          p_occupancy: number
          p_open_to: string[]
          p_photos: string[]
          p_rent: number
          p_room: string
          p_room_type: string
          p_title: string
        }
        Returns: string
      }
      read_chat: { Args: { p_match: string }; Returns: undefined }
      report_person: {
        Args: { p_block?: boolean; p_details?: string; p_reason: string; p_target: string }
        Returns: string
      }
      restart_samples: { Args: Record<PropertyKey, never>; Returns: undefined }
      room: {
        Args: { p_room: string }
        Returns: Database['public']['CompositeTypes']['room_card'][]
        SetofOptions: {
          from: '*'
          to: 'room_card'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      room_person: {
        Args: { p_person: string }
        Returns: {
          age: number
          area_ids: number[]
          bio: string
          budget_max: number
          budget_min: number
          budget_score: number
          cleanliness: string
          cleanliness_score: number
          college: string
          company: string
          drinking: string
          first_name: string
          flat_status: string
          food: string
          food_score: number
          gender: string
          guests: string
          has_quiz: boolean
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
          quiz: Json
          schedule_score: number
          score: number
          sleep: string
          smoking: string
          verified_domain: string
          verified_kind: string
        }[]
      }
      sample_reply: { Args: { p_match: string }; Returns: undefined }
      save_person: { Args: { p_target: string }; Returns: string }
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
      set_alert_rule: { Args: { p_few: number; p_lowest: number; p_metric: string }; Returns: undefined }
      set_room_open: { Args: { p_open: boolean; p_room: string }; Returns: boolean }
      start_email_check: {
        Args: { p_email: string }
        Returns: {
          answer: string
          check_id: string
        }[]
      }
      swipe: { Args: { p_action: string; p_note?: string; p_target: string }; Returns: string }
      unblock_person: { Args: { p_target: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      room_card: {
        id: string | null
        kind: string | null
        title: string | null
        description: string | null
        rent: number | null
        deposit: number | null
        area_ids: number[] | null
        room_type: string | null
        occupancy: number | null
        open_to: string[] | null
        move_in: string | null
        created_at: string | null
        amenities: string[] | null
        photos: string[] | null
        owner_id: string | null
        owner_name: string | null
        owner_age: number | null
        owner_photo: string | null
        owner_verified: string | null
        is_demo: boolean | null
        score: number | null
        is_mine: boolean | null
        is_match: boolean | null
        is_saved: boolean | null
        my_request: string | null
        is_open: boolean | null
        is_stale: boolean | null
        waiting: number | null
        lat: number | null
        lng: number | null
        distance: number | null
      }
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
