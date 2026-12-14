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
      admin_bootstrap_state: {
        Row: {
          attempt_id: string | null
          completed_at: string | null
          id: boolean
          locked_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempt_id?: string | null
          completed_at?: string | null
          id?: boolean
          locked_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_id?: string | null
          completed_at?: string | null
          id?: boolean
          locked_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      ambassador_module_settings: {
        Row: {
          button_label: string | null
          cover_image_url: string | null
          description: string | null
          external_url: string | null
          id: string
          status: string | null
          subtitle: string
          title: string
          updated_at: string | null
        }
        Insert: {
          button_label?: string | null
          cover_image_url?: string | null
          description?: string | null
          external_url?: string | null
          id?: string
          status?: string | null
          subtitle?: string
          title?: string
          updated_at?: string | null
        }
        Update: {
          button_label?: string | null
          cover_image_url?: string | null
          description?: string | null
          external_url?: string | null
          id?: string
          status?: string | null
          subtitle?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          created_at: string
          id: string
          image_url: string
          link_url: string | null
          placement: string
          position: number
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          image_url: string
          link_url?: string | null
          placement?: string
          position?: number
          title?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          image_url?: string
          link_url?: string | null
          placement?: string
          position?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      consultancy_access: {
        Row: {
          created_at: string | null
          granted: boolean | null
          group_id: string
          id: string
          member_id: string
        }
        Insert: {
          created_at?: string | null
          granted?: boolean | null
          group_id: string
          id?: string
          member_id: string
        }
        Update: {
          created_at?: string | null
          granted?: boolean | null
          group_id?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultancy_access_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "consultancy_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      consultancy_attachments: {
        Row: {
          allow_download: boolean | null
          content_id: string | null
          created_at: string | null
          download_url: string | null
          drive_file_id: string | null
          drive_url: string
          id: string
          kind: string | null
          position: number | null
          preview_url: string | null
          title: string
        }
        Insert: {
          allow_download?: boolean | null
          content_id?: string | null
          created_at?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url: string
          id?: string
          kind?: string | null
          position?: number | null
          preview_url?: string | null
          title: string
        }
        Update: {
          allow_download?: boolean | null
          content_id?: string | null
          created_at?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url?: string
          id?: string
          kind?: string | null
          position?: number | null
          preview_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultancy_attachments_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "consultancy_contents"
            referencedColumns: ["id"]
          },
        ]
      }
      consultancy_contents: {
        Row: {
          allow_download: boolean | null
          content_type: string | null
          created_at: string | null
          description: string | null
          download_url: string | null
          drive_file_id: string | null
          drive_url: string | null
          duration_text: string | null
          group_id: string | null
          id: string
          movie_note: string | null
          movie_title: string | null
          movie_url: string | null
          position: number | null
          preview_url: string | null
          status: string | null
          title: string
        }
        Insert: {
          allow_download?: boolean | null
          content_type?: string | null
          created_at?: string | null
          description?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url?: string | null
          duration_text?: string | null
          group_id?: string | null
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number | null
          preview_url?: string | null
          status?: string | null
          title: string
        }
        Update: {
          allow_download?: boolean | null
          content_type?: string | null
          created_at?: string | null
          description?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url?: string | null
          duration_text?: string | null
          group_id?: string | null
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number | null
          preview_url?: string | null
          status?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultancy_contents_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "consultancy_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      consultancy_groups: {
        Row: {
          cover_image_url: string | null
          created_at: string | null
          description: string | null
          duration: string | null
          id: string
          instructor: string | null
          position: number | null
          price: string | null
          status: string | null
          title: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          instructor?: string | null
          position?: number | null
          price?: string | null
          status?: string | null
          title: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          instructor?: string | null
          position?: number | null
          price?: string | null
          status?: string | null
          title?: string
        }
        Relationships: []
      }
      consultancy_progress: {
        Row: {
          completed_at: string | null
          content_id: string | null
          group_id: string | null
          id: string
          last_seen_at: string | null
          position_seconds: number | null
          status: string | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          content_id?: string | null
          group_id?: string | null
          id?: string
          last_seen_at?: string | null
          position_seconds?: number | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          content_id?: string | null
          group_id?: string | null
          id?: string
          last_seen_at?: string | null
          position_seconds?: number | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultancy_progress_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "consultancy_contents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultancy_progress_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "consultancy_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      content_attachments: {
        Row: {
          allow_download: boolean
          content_id: string
          created_at: string
          download_url: string
          drive_file_id: string
          drive_url: string
          id: string
          kind: string
          position: number
          preview_url: string
          title: string
          updated_at: string
        }
        Insert: {
          allow_download?: boolean
          content_id: string
          created_at?: string
          download_url: string
          drive_file_id: string
          drive_url: string
          id?: string
          kind?: string
          position?: number
          preview_url: string
          title: string
          updated_at?: string
        }
        Update: {
          allow_download?: boolean
          content_id?: string
          created_at?: string
          download_url?: string
          drive_file_id?: string
          drive_url?: string
          id?: string
          kind?: string
          position?: number
          preview_url?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_attachments_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "contents"
            referencedColumns: ["id"]
          },
        ]
      }
      content_progress: {
        Row: {
          completed_at: string | null
          content_id: string
          created_at: string
          id: string
          last_seen_at: string
          module_id: string
          position_seconds: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          content_id: string
          created_at?: string
          id?: string
          last_seen_at?: string
          module_id: string
          position_seconds?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          content_id?: string
          created_at?: string
          id?: string
          last_seen_at?: string
          module_id?: string
          position_seconds?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_progress_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "contents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_progress_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      contents: {
        Row: {
          allow_download: boolean
          content_type: Database["public"]["Enums"]["content_type"]
          created_at: string
          description: string
          download_url: string
          drive_file_id: string
          drive_url: string
          duration_text: string | null
          id: string
          module_id: string
          movie_note: string | null
          movie_title: string | null
          movie_url: string | null
          position: number
          preview_url: string
          status: Database["public"]["Enums"]["content_status"]
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          allow_download?: boolean
          content_type?: Database["public"]["Enums"]["content_type"]
          created_at?: string
          description?: string
          download_url: string
          drive_file_id: string
          drive_url: string
          duration_text?: string | null
          id?: string
          module_id: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number
          preview_url: string
          status?: Database["public"]["Enums"]["content_status"]
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          allow_download?: boolean
          content_type?: Database["public"]["Enums"]["content_type"]
          created_at?: string
          description?: string
          download_url?: string
          drive_file_id?: string
          drive_url?: string
          duration_text?: string | null
          id?: string
          module_id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number
          preview_url?: string
          status?: Database["public"]["Enums"]["content_status"]
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contents_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      directory_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          position: number
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          position?: number
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          position?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      directory_profiles: {
        Row: {
          audience: string
          category_id: string | null
          city: string
          company: string
          created_at: string
          differentials: string
          facebook: string
          featured: boolean
          full_name: string
          id: string
          instagram: string
          linkedin: string
          photo_url: string | null
          pitch: string
          position: number
          presentation: string
          problem_solved: string
          products: string[]
          profession: string
          service_format: string
          services: string[]
          state: string
          status: Database["public"]["Enums"]["directory_status"]
          tiktok: string
          updated_at: string
          user_id: string | null
          video_url: string
          website: string
          whatsapp: string
        }
        Insert: {
          audience?: string
          category_id?: string | null
          city?: string
          company?: string
          created_at?: string
          differentials?: string
          facebook?: string
          featured?: boolean
          full_name: string
          id?: string
          instagram?: string
          linkedin?: string
          photo_url?: string | null
          pitch?: string
          position?: number
          presentation?: string
          problem_solved?: string
          products?: string[]
          profession?: string
          service_format?: string
          services?: string[]
          state?: string
          status?: Database["public"]["Enums"]["directory_status"]
          tiktok?: string
          updated_at?: string
          user_id?: string | null
          video_url?: string
          website?: string
          whatsapp?: string
        }
        Update: {
          audience?: string
          category_id?: string | null
          city?: string
          company?: string
          created_at?: string
          differentials?: string
          facebook?: string
          featured?: boolean
          full_name?: string
          id?: string
          instagram?: string
          linkedin?: string
          photo_url?: string | null
          pitch?: string
          position?: number
          presentation?: string
          problem_solved?: string
          products?: string[]
          profession?: string
          service_format?: string
          services?: string[]
          state?: string
          status?: Database["public"]["Enums"]["directory_status"]
          tiktok?: string
          updated_at?: string
          user_id?: string | null
          video_url?: string
          website?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "directory_profiles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "directory_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      event_registrations: {
        Row: {
          cancellation_date: string | null
          created_at: string | null
          event_id: string
          id: string
          registration_date: string | null
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cancellation_date?: string | null
          created_at?: string | null
          event_id: string
          id?: string
          registration_date?: string | null
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancellation_date?: string | null
          created_at?: string | null
          event_id?: string
          id?: string
          registration_date?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "power_events"
            referencedColumns: ["id"]
          },
        ]
      }
      extra_session_access: {
        Row: {
          created_at: string | null
          granted: boolean | null
          id: string
          member_id: string
          session_id: string
        }
        Insert: {
          created_at?: string | null
          granted?: boolean | null
          id?: string
          member_id: string
          session_id: string
        }
        Update: {
          created_at?: string | null
          granted?: boolean | null
          id?: string
          member_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "extra_session_access_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "extra_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      extra_session_attachments: {
        Row: {
          allow_download: boolean | null
          content_id: string
          created_at: string | null
          download_url: string
          drive_file_id: string
          drive_url: string
          id: string
          kind: string
          position: number
          preview_url: string
          title: string
          updated_at: string | null
        }
        Insert: {
          allow_download?: boolean | null
          content_id: string
          created_at?: string | null
          download_url: string
          drive_file_id: string
          drive_url: string
          id?: string
          kind?: string
          position?: number
          preview_url: string
          title: string
          updated_at?: string | null
        }
        Update: {
          allow_download?: boolean | null
          content_id?: string
          created_at?: string | null
          download_url?: string
          drive_file_id?: string
          drive_url?: string
          id?: string
          kind?: string
          position?: number
          preview_url?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "extra_session_attachments_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "extra_session_contents"
            referencedColumns: ["id"]
          },
        ]
      }
      extra_session_contents: {
        Row: {
          allow_download: boolean | null
          content_type: string
          created_at: string | null
          description: string | null
          download_url: string
          drive_file_id: string
          drive_url: string
          duration_text: string | null
          id: string
          movie_note: string | null
          movie_title: string | null
          movie_url: string | null
          position: number
          preview_url: string
          session_id: string
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          allow_download?: boolean | null
          content_type: string
          created_at?: string | null
          description?: string | null
          download_url: string
          drive_file_id: string
          drive_url: string
          duration_text?: string | null
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number
          preview_url: string
          session_id: string
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          allow_download?: boolean | null
          content_type?: string
          created_at?: string | null
          description?: string | null
          download_url?: string
          drive_file_id?: string
          drive_url?: string
          duration_text?: string | null
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number
          preview_url?: string
          session_id?: string
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "extra_session_contents_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "extra_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      extra_session_progress: {
        Row: {
          completed_at: string | null
          content_id: string
          created_at: string
          id: string
          last_seen_at: string
          position_seconds: number
          session_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          content_id: string
          created_at?: string
          id?: string
          last_seen_at?: string
          position_seconds?: number
          session_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          content_id?: string
          created_at?: string
          id?: string
          last_seen_at?: string
          position_seconds?: number
          session_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "extra_session_progress_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "extra_session_contents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "extra_session_progress_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "extra_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      extra_sessions: {
        Row: {
          cover_image_url: string | null
          created_at: string | null
          description: string | null
          id: string
          position: number
          status: string
          title: string
          updated_at: string | null
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          position?: number
          status?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          position?: number
          status?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      member_module_access: {
        Row: {
          created_at: string
          granted: boolean
          id: string
          member_id: string
          module_id: string
        }
        Insert: {
          created_at?: string
          granted?: boolean
          id?: string
          member_id: string
          module_id: string
        }
        Update: {
          created_at?: string
          granted?: boolean
          id?: string
          member_id?: string
          module_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_module_access_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_access: {
        Row: {
          created_at: string | null
          granted: boolean | null
          group_id: string
          id: string
          member_id: string
        }
        Insert: {
          created_at?: string | null
          granted?: boolean | null
          group_id: string
          id?: string
          member_id: string
        }
        Update: {
          created_at?: string | null
          granted?: boolean | null
          group_id?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_access_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mentorship_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_attachments: {
        Row: {
          allow_download: boolean
          content_id: string
          created_at: string
          download_url: string | null
          drive_file_id: string | null
          drive_url: string
          id: string
          kind: string
          position: number
          preview_url: string | null
          title: string
        }
        Insert: {
          allow_download?: boolean
          content_id: string
          created_at?: string
          download_url?: string | null
          drive_file_id?: string | null
          drive_url: string
          id?: string
          kind: string
          position?: number
          preview_url?: string | null
          title: string
        }
        Update: {
          allow_download?: boolean
          content_id?: string
          created_at?: string
          download_url?: string | null
          drive_file_id?: string | null
          drive_url?: string
          id?: string
          kind?: string
          position?: number
          preview_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_attachments_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "mentorship_contents"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_contents: {
        Row: {
          allow_download: boolean
          content_type: string
          created_at: string
          description: string | null
          download_url: string | null
          drive_file_id: string | null
          drive_url: string
          duration_text: string | null
          group_id: string
          id: string
          movie_note: string | null
          movie_title: string | null
          movie_url: string | null
          position: number
          preview_url: string | null
          status: string
          title: string
        }
        Insert: {
          allow_download?: boolean
          content_type: string
          created_at?: string
          description?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url: string
          duration_text?: string | null
          group_id: string
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number
          preview_url?: string | null
          status?: string
          title: string
        }
        Update: {
          allow_download?: boolean
          content_type?: string
          created_at?: string
          description?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url?: string
          duration_text?: string | null
          group_id?: string
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number
          preview_url?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_contents_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mentorship_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_groups: {
        Row: {
          cover_image_url: string | null
          created_at: string
          description: string | null
          duration: string | null
          id: string
          position: number
          price: string | null
          status: string
          title: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          position?: number
          price?: string | null
          status?: string
          title: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          position?: number
          price?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      mentorship_individual_access: {
        Row: {
          created_at: string | null
          granted: boolean | null
          group_id: string
          id: string
          member_id: string
        }
        Insert: {
          created_at?: string | null
          granted?: boolean | null
          group_id: string
          id?: string
          member_id: string
        }
        Update: {
          created_at?: string | null
          granted?: boolean | null
          group_id?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_individual_access_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mentorship_individual_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_individual_attachments: {
        Row: {
          allow_download: boolean | null
          content_id: string | null
          created_at: string | null
          download_url: string | null
          drive_file_id: string | null
          drive_url: string
          id: string
          kind: string | null
          position: number | null
          preview_url: string | null
          title: string
        }
        Insert: {
          allow_download?: boolean | null
          content_id?: string | null
          created_at?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url: string
          id?: string
          kind?: string | null
          position?: number | null
          preview_url?: string | null
          title: string
        }
        Update: {
          allow_download?: boolean | null
          content_id?: string | null
          created_at?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url?: string
          id?: string
          kind?: string | null
          position?: number | null
          preview_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_individual_attachments_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "mentorship_individual_contents"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_individual_contents: {
        Row: {
          allow_download: boolean | null
          content_type: string
          created_at: string | null
          description: string | null
          download_url: string | null
          drive_file_id: string | null
          drive_url: string
          duration_text: string | null
          group_id: string | null
          id: string
          movie_note: string | null
          movie_title: string | null
          movie_url: string | null
          position: number | null
          preview_url: string | null
          status: string | null
          title: string
        }
        Insert: {
          allow_download?: boolean | null
          content_type: string
          created_at?: string | null
          description?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url: string
          duration_text?: string | null
          group_id?: string | null
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number | null
          preview_url?: string | null
          status?: string | null
          title: string
        }
        Update: {
          allow_download?: boolean | null
          content_type?: string
          created_at?: string | null
          description?: string | null
          download_url?: string | null
          drive_file_id?: string | null
          drive_url?: string
          duration_text?: string | null
          group_id?: string | null
          id?: string
          movie_note?: string | null
          movie_title?: string | null
          movie_url?: string | null
          position?: number | null
          preview_url?: string | null
          status?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_individual_contents_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mentorship_individual_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_individual_groups: {
        Row: {
          cover_image_url: string | null
          created_at: string | null
          description: string | null
          duration: string | null
          id: string
          instructor: string | null
          position: number | null
          price: string | null
          status: string | null
          title: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          instructor?: string | null
          position?: number | null
          price?: string | null
          status?: string | null
          title: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          instructor?: string | null
          position?: number | null
          price?: string | null
          status?: string | null
          title?: string
        }
        Relationships: []
      }
      mentorship_individual_progress: {
        Row: {
          content_id: string | null
          id: string
          last_watched_at: string | null
          member_id: string | null
          status: string | null
        }
        Insert: {
          content_id?: string | null
          id?: string
          last_watched_at?: string | null
          member_id?: string | null
          status?: string | null
        }
        Update: {
          content_id?: string | null
          id?: string
          last_watched_at?: string | null
          member_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_individual_progress_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "mentorship_individual_contents"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_progress: {
        Row: {
          completed_at: string | null
          content_id: string
          created_at: string | null
          group_id: string
          last_watched_at: string
          member_id: string
          position_seconds: number
          status: string
        }
        Insert: {
          completed_at?: string | null
          content_id: string
          created_at?: string | null
          group_id: string
          last_watched_at?: string
          member_id: string
          position_seconds?: number
          status?: string
        }
        Update: {
          completed_at?: string | null
          content_id?: string
          created_at?: string | null
          group_id?: string
          last_watched_at?: string
          member_id?: string
          position_seconds?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_progress_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "mentorship_contents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mentorship_progress_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mentorship_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          cover_image_url: string | null
          created_at: string
          description: string
          id: string
          position: number
          status: Database["public"]["Enums"]["module_status"]
          title: string
          updated_at: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          description?: string
          id?: string
          position?: number
          status?: Database["public"]["Enums"]["module_status"]
          title: string
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          description?: string
          id?: string
          position?: number
          status?: Database["public"]["Enums"]["module_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          accent_color: string
          background_color: string
          copyright_text: string
          created_at: string
          favicon_url: string | null
          id: boolean
          login_subtitle: string
          login_title: string
          logo_url: string | null
          muted_text_color: string
          platform_name: string
          platform_short_name: string
          primary_color: string
          secondary_color: string
          sidebar_name: string
          support_email: string | null
          surface_color: string
          text_color: string
          updated_at: string
          website_url: string | null
        }
        Insert: {
          accent_color?: string
          background_color?: string
          copyright_text?: string
          created_at?: string
          favicon_url?: string | null
          id?: boolean
          login_subtitle?: string
          login_title?: string
          logo_url?: string | null
          muted_text_color?: string
          platform_name?: string
          platform_short_name?: string
          primary_color?: string
          secondary_color?: string
          sidebar_name?: string
          support_email?: string | null
          surface_color?: string
          text_color?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          accent_color?: string
          background_color?: string
          copyright_text?: string
          created_at?: string
          favicon_url?: string | null
          id?: boolean
          login_subtitle?: string
          login_title?: string
          logo_url?: string | null
          muted_text_color?: string
          platform_name?: string
          platform_short_name?: string
          primary_color?: string
          secondary_color?: string
          sidebar_name?: string
          support_email?: string | null
          surface_color?: string
          text_color?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      power_events: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          event_date: string
          event_link: string | null
          event_time: string | null
          event_type: string
          full_description: string | null
          id: string
          image_url: string | null
          location: string | null
          participant_limit: number | null
          registration_end: string | null
          registration_start: string | null
          short_description: string | null
          status: string
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          event_date: string
          event_link?: string | null
          event_time?: string | null
          event_type?: string
          full_description?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          participant_limit?: number | null
          registration_end?: string | null
          registration_start?: string | null
          short_description?: string | null
          status?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          event_date?: string
          event_link?: string | null
          event_time?: string | null
          event_type?: string
          full_description?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          participant_limit?: number | null
          registration_end?: string | null
          registration_start?: string | null
          short_description?: string | null
          status?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          status: Database["public"]["Enums"]["user_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string
          id: string
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      cancel_power_event_registration: {
        Args: { p_event_id: string }
        Returns: undefined
      }
      claim_admin_bootstrap: {
        Args: { p_attempt_id: string }
        Returns: boolean
      }
      complete_admin_bootstrap: {
        Args: { p_attempt_id: string }
        Returns: boolean
      }
      get_daily_new_members_count: {
        Args: { days_limit?: number }
        Returns: {
          count: number
          day: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active: { Args: { _user_id: string }; Returns: boolean }
      register_for_power_event: {
        Args: { p_event_id: string }
        Returns: undefined
      }
      release_admin_bootstrap: {
        Args: { p_attempt_id: string; p_mark_failed?: boolean }
        Returns: undefined
      }
      reset_admin_bootstrap_state: { Args: never; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "member" | "developer"
      content_status: "published" | "hidden"
      content_type:
        | "lesson"
        | "support_video"
        | "pdf"
        | "presentation"
        | "document"
        | "image"
        | "complementary_material"
      directory_status: "pending" | "approved" | "blocked"
      module_status: "published" | "hidden"
      user_status: "active" | "blocked"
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
      app_role: ["admin", "member", "developer"],
      content_status: ["published", "hidden"],
      content_type: [
        "lesson",
        "support_video",
        "pdf",
        "presentation",
        "document",
        "image",
        "complementary_material",
      ],
      directory_status: ["pending", "approved", "blocked"],
      module_status: ["published", "hidden"],
      user_status: ["active", "blocked"],
    },
  },
} as const
