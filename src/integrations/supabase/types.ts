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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      accessibility_settings: {
        Row: {
          dyslexia_font: boolean | null
          font_scale: number | null
          high_contrast: boolean | null
          reduced_motion: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          dyslexia_font?: boolean | null
          font_scale?: number | null
          high_contrast?: boolean | null
          reduced_motion?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          dyslexia_font?: boolean | null
          font_scale?: number | null
          high_contrast?: boolean | null
          reduced_motion?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "accessibility_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action_type: string
          admin_id: string
          created_at: string | null
          details: string | null
          id: string
          ip_address: string | null
          new_value: Json | null
          old_value: Json | null
          target_id: string | null
          target_name: string | null
          target_type: string | null
        }
        Insert: {
          action_type: string
          admin_id: string
          created_at?: string | null
          details?: string | null
          id?: string
          ip_address?: string | null
          new_value?: Json | null
          old_value?: Json | null
          target_id?: string | null
          target_name?: string | null
          target_type?: string | null
        }
        Update: {
          action_type?: string
          admin_id?: string
          created_at?: string | null
          details?: string | null
          id?: string
          ip_address?: string | null
          new_value?: Json | null
          old_value?: Json | null
          target_id?: string | null
          target_name?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      availability_slots: {
        Row: {
          blocked_date: string | null
          buffer_minutes: number
          created_at: string | null
          day_of_week: number
          end_time: string
          id: string
          is_recurring: boolean
          mentor_id: string
          start_time: string
        }
        Insert: {
          blocked_date?: string | null
          buffer_minutes?: number
          created_at?: string | null
          day_of_week: number
          end_time: string
          id?: string
          is_recurring?: boolean
          mentor_id: string
          start_time: string
        }
        Update: {
          blocked_date?: string | null
          buffer_minutes?: number
          created_at?: string | null
          day_of_week?: number
          end_time?: string
          id?: string
          is_recurring?: boolean
          mentor_id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_slots_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      bookings: {
        Row: {
          async_feedback_at: string | null
          async_feedback_due_at: string | null
          async_feedback_url: string | null
          async_submission_at: string | null
          async_submission_url: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          created_at: string | null
          discount_amount_usd: number | null
          discount_code_id: string | null
          duration_minutes: number | null
          ics_uid: string | null
          id: string
          mentee_accessibility_notes: string | null
          mentee_id: string
          mentee_timezone: string | null
          mentor_id: string
          package_credit_id: string | null
          payment_status: string
          pre_booking_answers: Json | null
          scheduled_at: string | null
          service_id: string
          status: string
          video_room_url: string | null
        }
        Insert: {
          async_feedback_at?: string | null
          async_feedback_due_at?: string | null
          async_feedback_url?: string | null
          async_submission_at?: string | null
          async_submission_url?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          created_at?: string | null
          discount_amount_usd?: number | null
          discount_code_id?: string | null
          duration_minutes?: number | null
          ics_uid?: string | null
          id?: string
          mentee_accessibility_notes?: string | null
          mentee_id: string
          mentee_timezone?: string | null
          mentor_id: string
          package_credit_id?: string | null
          payment_status?: string
          pre_booking_answers?: Json | null
          scheduled_at?: string | null
          service_id: string
          status?: string
          video_room_url?: string | null
        }
        Update: {
          async_feedback_at?: string | null
          async_feedback_due_at?: string | null
          async_feedback_url?: string | null
          async_submission_at?: string | null
          async_submission_url?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          created_at?: string | null
          discount_amount_usd?: number | null
          discount_code_id?: string | null
          duration_minutes?: number | null
          ics_uid?: string | null
          id?: string
          mentee_accessibility_notes?: string | null
          mentee_id?: string
          mentee_timezone?: string | null
          mentor_id?: string
          package_credit_id?: string | null
          payment_status?: string
          pre_booking_answers?: Json | null
          scheduled_at?: string | null
          service_id?: string
          status?: string
          video_room_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "bookings_package_credit_id_fkey"
            columns: ["package_credit_id"]
            isOneToOne: false
            referencedRelation: "package_credits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          booking_id: string
          created_at: string | null
          id: string
          mentee_id: string
          mentor_id: string
        }
        Insert: {
          booking_id: string
          created_at?: string | null
          id?: string
          mentee_id: string
          mentor_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string | null
          id?: string
          mentee_id?: string
          mentor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_code_usage: {
        Row: {
          booking_id: string | null
          code_id: string
          discount_usd: number | null
          id: string
          mentee_id: string
          used_at: string | null
        }
        Insert: {
          booking_id?: string | null
          code_id: string
          discount_usd?: number | null
          id?: string
          mentee_id: string
          used_at?: string | null
        }
        Update: {
          booking_id?: string | null
          code_id?: string
          discount_usd?: number | null
          id?: string
          mentee_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discount_code_usage_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_code_usage_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_code_usage_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_codes: {
        Row: {
          code: string
          created_at: string | null
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: string
          is_active: boolean | null
          max_uses: number | null
          mentor_id: string
          per_mentee_limit: number | null
          service_id: string | null
          uses_count: number | null
        }
        Insert: {
          code: string
          created_at?: string | null
          discount_type: string
          discount_value: number
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          mentor_id: string
          per_mentee_limit?: number | null
          service_id?: string | null
          uses_count?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          mentor_id?: string
          per_mentee_limit?: number | null
          service_id?: string | null
          uses_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "discount_codes_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      external_profile_links: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          mentor_id: string
          platform: string
          url: string
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          mentor_id: string
          platform: string
          url: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          mentor_id?: string
          platform?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_profile_links_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      goal_checkins: {
        Row: {
          created_at: string
          id: string
          mentee_id: string
          status: string
          token: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          mentee_id: string
          status: string
          token?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          mentee_id?: string
          status?: string
          token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goal_checkins_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          is_shared_with_mentors: boolean
          mentee_id: string
          status: string
          target_date: string | null
          template_used: string | null
          title: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_shared_with_mentors?: boolean
          mentee_id: string
          status?: string
          target_date?: string | null
          template_used?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_shared_with_mentors?: boolean
          mentee_id?: string
          status?: string
          target_date?: string | null
          template_used?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mentor_profiles: {
        Row: {
          accessibility_offerings: string[] | null
          advance_notice: string | null
          avatar_url: string | null
          average_rating: number | null
          bio: string | null
          buffer_minutes: number | null
          community_statement: string | null
          completeness_score: number | null
          created_at: string | null
          headline: string | null
          languages: string[] | null
          linkedin_import_data: Json | null
          location: string | null
          max_weekly_bookings: number | null
          mentee_preference: string | null
          mentorship_style: string | null
          payout_schedule: string | null
          response_time: string | null
          review_count: number | null
          search_vector: unknown
          stripe_account_id: string | null
          stripe_onboarding_complete: boolean | null
          timezone: string | null
          total_sessions: number | null
          updated_at: string | null
          user_id: string
          username: string
          verified: boolean | null
          work_experience: Json | null
        }
        Insert: {
          accessibility_offerings?: string[] | null
          advance_notice?: string | null
          avatar_url?: string | null
          average_rating?: number | null
          bio?: string | null
          buffer_minutes?: number | null
          community_statement?: string | null
          completeness_score?: number | null
          created_at?: string | null
          headline?: string | null
          languages?: string[] | null
          linkedin_import_data?: Json | null
          location?: string | null
          max_weekly_bookings?: number | null
          mentee_preference?: string | null
          mentorship_style?: string | null
          payout_schedule?: string | null
          response_time?: string | null
          review_count?: number | null
          search_vector?: unknown
          stripe_account_id?: string | null
          stripe_onboarding_complete?: boolean | null
          timezone?: string | null
          total_sessions?: number | null
          updated_at?: string | null
          user_id: string
          username: string
          verified?: boolean | null
          work_experience?: Json | null
        }
        Update: {
          accessibility_offerings?: string[] | null
          advance_notice?: string | null
          avatar_url?: string | null
          average_rating?: number | null
          bio?: string | null
          buffer_minutes?: number | null
          community_statement?: string | null
          completeness_score?: number | null
          created_at?: string | null
          headline?: string | null
          languages?: string[] | null
          linkedin_import_data?: Json | null
          location?: string | null
          max_weekly_bookings?: number | null
          mentee_preference?: string | null
          mentorship_style?: string | null
          payout_schedule?: string | null
          response_time?: string | null
          review_count?: number | null
          search_vector?: unknown
          stripe_account_id?: string | null
          stripe_onboarding_complete?: boolean | null
          timezone?: string | null
          total_sessions?: number | null
          updated_at?: string | null
          user_id?: string
          username?: string
          verified?: boolean | null
          work_experience?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "mentor_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_name: string | null
          attachment_type: string | null
          attachment_url: string | null
          content: string | null
          conversation_id: string
          created_at: string | null
          id: string
          is_system: boolean | null
          read_at: string | null
          sender_id: string
        }
        Insert: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          content?: string | null
          conversation_id: string
          created_at?: string | null
          id?: string
          is_system?: boolean | null
          read_at?: string | null
          sender_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          content?: string | null
          conversation_id?: string
          created_at?: string | null
          id?: string
          is_system?: boolean | null
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          completed_at: string | null
          due_date: string | null
          goal_id: string
          id: string
          is_complete: boolean
          linked_service_type: string | null
          mentor_comment: string | null
          mentor_id: string | null
          sort_order: number
          title: string
        }
        Insert: {
          completed_at?: string | null
          due_date?: string | null
          goal_id: string
          id?: string
          is_complete?: boolean
          linked_service_type?: string | null
          mentor_comment?: string | null
          mentor_id?: string | null
          sort_order?: number
          title: string
        }
        Update: {
          completed_at?: string | null
          due_date?: string | null
          goal_id?: string
          id?: string
          is_complete?: boolean
          linked_service_type?: string | null
          mentor_comment?: string | null
          mentor_id?: string | null
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_reports: {
        Row: {
          assigned_to: string | null
          content_snapshot: Json | null
          conversation_id: string | null
          created_at: string | null
          id: string
          notes: string | null
          reason: string
          reported_user_id: string | null
          reporter_id: string
          resolution: string | null
          resolution_notes: string | null
          resolved_at: string | null
          review_id: string | null
          status: string | null
        }
        Insert: {
          assigned_to?: string | null
          content_snapshot?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          reason: string
          reported_user_id?: string | null
          reporter_id: string
          resolution?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          review_id?: string | null
          status?: string | null
        }
        Update: {
          assigned_to?: string | null
          content_snapshot?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string
          resolution?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          review_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "moderation_reports_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          link: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_responses: {
        Row: {
          created_at: string | null
          id: string
          response: Json | null
          step: number
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          response?: Json | null
          step: number
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          response?: Json | null
          step?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      package_credits: {
        Row: {
          created_at: string | null
          credits_remaining: number
          credits_total: number
          expires_at: string | null
          id: string
          is_expired: boolean | null
          mentee_id: string
          mentor_id: string
          package_id: string
          service_id: string
          transaction_id: string | null
        }
        Insert: {
          created_at?: string | null
          credits_remaining: number
          credits_total: number
          expires_at?: string | null
          id?: string
          is_expired?: boolean | null
          mentee_id: string
          mentor_id: string
          package_id: string
          service_id: string
          transaction_id?: string | null
        }
        Update: {
          created_at?: string | null
          credits_remaining?: number
          credits_total?: number
          expires_at?: string | null
          id?: string
          is_expired?: boolean | null
          mentee_id?: string
          mentor_id?: string
          package_id?: string
          service_id?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "package_credits_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_credits_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "package_credits_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "service_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_credits_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_credits_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string | null
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      profile_views: {
        Row: {
          id: string
          mentor_id: string
          viewed_at: string | null
          viewer_id: string | null
        }
        Insert: {
          id?: string
          mentor_id: string
          viewed_at?: string | null
          viewer_id?: string | null
        }
        Update: {
          id?: string
          mentor_id?: string
          viewed_at?: string | null
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_views_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profile_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          communication_prefs: string[] | null
          company: string | null
          created_at: string | null
          disability_connection: string | null
          disability_statement: string | null
          disability_types: string[] | null
          disability_visibility: string | null
          experience_level: string | null
          expertise_areas: string[] | null
          full_name: string | null
          goals: string[] | null
          id: string
          job_title: string | null
          last_active_at: string | null
          mentee_preference: string | null
          mentorship_style: string | null
          onboarding_complete: boolean | null
          professional_headline: string | null
          role: string
          status: string | null
          suspended_until: string | null
          suspension_reason: string | null
          updated_at: string | null
          years_experience: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          communication_prefs?: string[] | null
          company?: string | null
          created_at?: string | null
          disability_connection?: string | null
          disability_statement?: string | null
          disability_types?: string[] | null
          disability_visibility?: string | null
          experience_level?: string | null
          expertise_areas?: string[] | null
          full_name?: string | null
          goals?: string[] | null
          id: string
          job_title?: string | null
          last_active_at?: string | null
          mentee_preference?: string | null
          mentorship_style?: string | null
          onboarding_complete?: boolean | null
          professional_headline?: string | null
          role?: string
          status?: string | null
          suspended_until?: string | null
          suspension_reason?: string | null
          updated_at?: string | null
          years_experience?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          communication_prefs?: string[] | null
          company?: string | null
          created_at?: string | null
          disability_connection?: string | null
          disability_statement?: string | null
          disability_types?: string[] | null
          disability_visibility?: string | null
          experience_level?: string | null
          expertise_areas?: string[] | null
          full_name?: string | null
          goals?: string[] | null
          id?: string
          job_title?: string | null
          last_active_at?: string | null
          mentee_preference?: string | null
          mentorship_style?: string | null
          onboarding_complete?: boolean | null
          professional_headline?: string | null
          role?: string
          status?: string | null
          suspended_until?: string | null
          suspension_reason?: string | null
          updated_at?: string | null
          years_experience?: string | null
        }
        Relationships: []
      }
      refund_requests: {
        Row: {
          admin_id: string | null
          admin_notes: string | null
          booking_id: string | null
          created_at: string | null
          id: string
          mentee_id: string
          notes: string | null
          reason: string
          resolved_at: string | null
          status: string | null
          stripe_refund_id: string | null
          transaction_id: string | null
        }
        Insert: {
          admin_id?: string | null
          admin_notes?: string | null
          booking_id?: string | null
          created_at?: string | null
          id?: string
          mentee_id: string
          notes?: string | null
          reason: string
          resolved_at?: string | null
          status?: string | null
          stripe_refund_id?: string | null
          transaction_id?: string | null
        }
        Update: {
          admin_id?: string | null
          admin_notes?: string | null
          booking_id?: string | null
          created_at?: string | null
          id?: string
          mentee_id?: string
          notes?: string | null
          reason?: string
          resolved_at?: string | null
          status?: string | null
          stripe_refund_id?: string | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refund_requests_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          created_at: string | null
          flag_reason: string | null
          id: string
          is_flagged: boolean | null
          is_visible: boolean | null
          mentee_id: string
          mentor_id: string
          mentor_reply: string | null
          mentor_reply_at: string | null
          quick_tags: string[] | null
          rating: number
          review_text: string | null
        }
        Insert: {
          booking_id: string
          created_at?: string | null
          flag_reason?: string | null
          id?: string
          is_flagged?: boolean | null
          is_visible?: boolean | null
          mentee_id: string
          mentor_id: string
          mentor_reply?: string | null
          mentor_reply_at?: string | null
          quick_tags?: string[] | null
          rating: number
          review_text?: string | null
        }
        Update: {
          booking_id?: string
          created_at?: string | null
          flag_reason?: string | null
          id?: string
          is_flagged?: boolean | null
          is_visible?: boolean | null
          mentee_id?: string
          mentor_id?: string
          mentor_reply?: string | null
          mentor_reply_at?: string | null
          quick_tags?: string[] | null
          rating?: number
          review_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      saved_mentors: {
        Row: {
          id: string
          mentee_id: string
          mentor_id: string
          saved_at: string | null
        }
        Insert: {
          id?: string
          mentee_id: string
          mentor_id: string
          saved_at?: string | null
        }
        Update: {
          id?: string
          mentee_id?: string
          mentor_id?: string
          saved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_mentors_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_mentors_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      service_packages: {
        Row: {
          booking_count: number | null
          created_at: string | null
          description: string | null
          expiry_months: number | null
          id: string
          is_active: boolean | null
          mentor_id: string
          package_price_usd: number
          service_id: string
          session_count: number
          title: string
        }
        Insert: {
          booking_count?: number | null
          created_at?: string | null
          description?: string | null
          expiry_months?: number | null
          id?: string
          is_active?: boolean | null
          mentor_id: string
          package_price_usd: number
          service_id: string
          session_count: number
          title: string
        }
        Update: {
          booking_count?: number | null
          created_at?: string | null
          description?: string | null
          expiry_months?: number | null
          id?: string
          is_active?: boolean | null
          mentor_id?: string
          package_price_usd?: number
          service_id?: string
          session_count?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_packages_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "service_packages_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          async_turnaround_days: number | null
          booking_count: number | null
          cancellation_policy: string
          created_at: string | null
          custom_video_link: string | null
          delivery_format: string
          description: string
          duration_minutes: number | null
          id: string
          is_active: boolean | null
          is_draft: boolean | null
          is_free: boolean
          max_weekly_bookings: number | null
          mentor_id: string
          pre_booking_questions: Json | null
          price_usd: number | null
          title: string
          type: string
          updated_at: string | null
          video_setup: string | null
        }
        Insert: {
          async_turnaround_days?: number | null
          booking_count?: number | null
          cancellation_policy?: string
          created_at?: string | null
          custom_video_link?: string | null
          delivery_format: string
          description: string
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          is_draft?: boolean | null
          is_free?: boolean
          max_weekly_bookings?: number | null
          mentor_id: string
          pre_booking_questions?: Json | null
          price_usd?: number | null
          title: string
          type: string
          updated_at?: string | null
          video_setup?: string | null
        }
        Update: {
          async_turnaround_days?: number | null
          booking_count?: number | null
          cancellation_policy?: string
          created_at?: string | null
          custom_video_link?: string | null
          delivery_format?: string
          description?: string
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          is_draft?: boolean | null
          is_free?: boolean
          max_weekly_bookings?: number | null
          mentor_id?: string
          pre_booking_questions?: Json | null
          price_usd?: number | null
          title?: string
          type?: string
          updated_at?: string | null
          video_setup?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "services_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "mentor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      session_notes: {
        Row: {
          action_items: Json | null
          booking_id: string
          id: string
          last_edited_at: string | null
          last_edited_by: string | null
          locked: boolean
          mentor_private_notes: string | null
          mentor_private_rating: number | null
          notes_content: Json | null
        }
        Insert: {
          action_items?: Json | null
          booking_id: string
          id?: string
          last_edited_at?: string | null
          last_edited_by?: string | null
          locked?: boolean
          mentor_private_notes?: string | null
          mentor_private_rating?: number | null
          notes_content?: Json | null
        }
        Update: {
          action_items?: Json | null
          booking_id?: string
          id?: string
          last_edited_at?: string | null
          last_edited_by?: string | null
          locked?: boolean
          mentor_private_notes?: string | null
          mentor_private_rating?: number | null
          notes_content?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "session_notes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_notes_last_edited_by_fkey"
            columns: ["last_edited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount_usd: number | null
          booking_id: string | null
          created_at: string | null
          discount_code_id: string | null
          id: string
          mentor_payout_released_at: string | null
          mentor_payout_usd: number | null
          payout_status: string | null
          platform_fee_usd: number | null
          status: string | null
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          stripe_transfer_id: string | null
        }
        Insert: {
          amount_usd?: number | null
          booking_id?: string | null
          created_at?: string | null
          discount_code_id?: string | null
          id?: string
          mentor_payout_released_at?: string | null
          mentor_payout_usd?: number | null
          payout_status?: string | null
          platform_fee_usd?: number | null
          status?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_transfer_id?: string | null
        }
        Update: {
          amount_usd?: number | null
          booking_id?: string | null
          created_at?: string | null
          discount_code_id?: string | null
          id?: string
          mentor_payout_released_at?: string | null
          mentor_payout_usd?: number | null
          payout_status?: string | null
          platform_fee_usd?: number | null
          status?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_transfer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          granted_at: string | null
          granted_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      search_mentors: {
        Args: {
          page_limit?: number
          page_offset?: number
          search_query?: string
          sort_by?: string
        }
        Returns: {
          accessibility_offerings: string[]
          avatar_url: string
          average_rating: number
          bio: string
          community_statement: string
          completeness_score: number
          created_at: string
          disability_types: string[]
          disability_visibility: string
          expertise_areas: string[]
          full_name: string
          headline: string
          languages: string[]
          location: string
          response_time: string
          review_count: number
          timezone: string
          total_sessions: number
          user_id: string
          username: string
          verified: boolean
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
