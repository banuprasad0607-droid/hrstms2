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
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          performed_by: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          performed_by?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          performed_by?: string | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          id: string
          created_at: string
          name: string
          email: string | null
          address: string | null
          gstin: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          name: string
          email?: string | null
          address?: string | null
          gstin?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          name?: string
          email?: string | null
          address?: string | null
          gstin?: string | null
        }
        Relationships: []
      }
      departments: {
        Row: {
          code: string
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      document_folders: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          icon: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          created_at: string | null
          document_type: string
          employee_id: string
          file_name: string
          file_path: string
          file_size: number | null
          folder_id: string | null
          id: string
          verified: boolean | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string | null
          document_type: string
          employee_id: string
          file_name: string
          file_path: string
          file_size?: number | null
          folder_id?: string | null
          id?: string
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string | null
          document_type?: string
          employee_id?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          folder_id?: string | null
          id?: string
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "document_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_salaries: {
        Row: {
          allowances: Json | null
          basic: number
          created_at: string | null
          ctc: number
          deductions: Json | null
          hra: number
          id: string
          net_salary: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          allowances?: Json | null
          basic?: number
          created_at?: string | null
          ctc?: number
          deductions?: Json | null
          hra?: number
          id?: string
          net_salary?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          allowances?: Json | null
          basic?: number
          created_at?: string | null
          ctc?: number
          deductions?: Json | null
          hra?: number
          id?: string
          net_salary?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_salaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_balances: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          leave_type_id: string
          pending_days: number
          total_days: number
          updated_at: string
          used_days: number
          year: number
        }
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          leave_type_id: string
          pending_days?: number
          total_days?: number
          updated_at?: string
          used_days?: number
          year?: number
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          leave_type_id?: string
          pending_days?: number
          total_days?: number
          updated_at?: string
          used_days?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_balances_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attachment_path: string | null
          created_at: string
          employee_id: string
          from_date: string
          id: string
          leave_type_id: string
          reason: string
          rejection_reason: string | null
          status: string
          to_date: string
          total_days: number
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attachment_path?: string | null
          created_at?: string
          employee_id: string
          from_date: string
          id?: string
          leave_type_id: string
          reason: string
          rejection_reason?: string | null
          status?: string
          to_date: string
          total_days: number
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attachment_path?: string | null
          created_at?: string
          employee_id?: string
          from_date?: string
          id?: string
          leave_type_id?: string
          reason?: string
          rejection_reason?: string | null
          status?: string
          to_date?: string
          total_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          code: string
          color: string
          created_at: string
          default_days: number
          description: string | null
          icon: string
          id: string
          is_paid: boolean
          name: string
        }
        Insert: {
          code: string
          color?: string
          created_at?: string
          default_days?: number
          description?: string | null
          icon?: string
          id?: string
          is_paid?: boolean
          name: string
        }
        Update: {
          code?: string
          color?: string
          created_at?: string
          default_days?: number
          description?: string | null
          icon?: string
          id?: string
          is_paid?: boolean
          name?: string
        }
        Relationships: []
      }
      payslips: {
        Row: {
          employee_id: string
          generated_at: string | null
          id: string
          month: string
          net_amount: number
          salary_snapshot: Json
          status: string | null
          year: number
        }
        Insert: {
          employee_id: string
          generated_at?: string | null
          id?: string
          month: string
          net_amount: number
          salary_snapshot: Json
          status?: string | null
          year: number
        }
        Update: {
          employee_id?: string
          generated_at?: string | null
          id?: string
          month?: string
          net_amount?: number
          salary_snapshot?: Json
          status?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          department: string | null
          email: string
          full_name: string
          id: string
          phone: string | null
          status: Database["public"]["Enums"]["approval_status"] | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          department?: string | null
          email: string
          full_name: string
          id: string
          phone?: string | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          department?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      solvent_issues: {
        Row: {
          employee_id: string
          id: string
          issued_at: string | null
          issued_by: string
          quantity: number
          request_id: string
          solvent_id: string
        }
        Insert: {
          employee_id: string
          id?: string
          issued_at?: string | null
          issued_by: string
          quantity: number
          request_id: string
          solvent_id: string
        }
        Update: {
          employee_id?: string
          id?: string
          issued_at?: string | null
          issued_by?: string
          quantity?: number
          request_id?: string
          solvent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solvent_issues_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solvent_issues_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "solvent_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solvent_issues_solvent_id_fkey"
            columns: ["solvent_id"]
            isOneToOne: false
            referencedRelation: "solvents"
            referencedColumns: ["id"]
          }
        ]
      }
      solvent_inwards: {
        Row: {
          id: string
          created_at: string
          solvent_id: string
          quantity: number
          supplier_name: string
          invoice_number: string | null
          invoice_date: string
          notes: string | null
          added_by: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          solvent_id: string
          quantity: number
          supplier_name: string
          invoice_number?: string | null
          invoice_date?: string
          notes?: string | null
          added_by?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          solvent_id?: string
          quantity?: number
          supplier_name?: string
          invoice_number?: string | null
          invoice_date?: string
          notes?: string | null
          added_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solvent_inwards_solvent_id_fkey"
            columns: ["solvent_id"]
            isOneToOne: false
            referencedRelation: "solvents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solvent_inwards_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      solvent_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          employee_id: string
          id: string
          purpose: string
          rejection_reason: string | null
          requested_quantity: number
          solvent_id: string
          status: Database["public"]["Enums"]["approval_status"] | null
          updated_at: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          employee_id: string
          id?: string
          purpose: string
          rejection_reason?: string | null
          requested_quantity: number
          solvent_id: string
          status?: Database["public"]["Enums"]["approval_status"] | null
          updated_at?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          employee_id?: string
          id?: string
          purpose?: string
          rejection_reason?: string | null
          requested_quantity?: number
          solvent_id?: string
          status?: Database["public"]["Enums"]["approval_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solvent_requests_solvent_id_fkey"
            columns: ["solvent_id"]
            isOneToOne: false
            referencedRelation: "solvents"
            referencedColumns: ["id"]
          }
        ]
      }
      solvents: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
          low_stock_threshold: number | null
          name: string
          total_quantity: number
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          low_stock_threshold?: number | null
          name: string
          total_quantity?: number
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          low_stock_threshold?: number | null
          name?: string
          total_quantity?: number
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      stock_history: {
        Row: {
          change_type: string
          created_at: string
          id: string
          new_total: number
          notes: string | null
          performed_by: string | null
          quantity_change: number
          solvent_id: string
        }
        Insert: {
          change_type: string
          created_at?: string
          id?: string
          new_total: number
          notes?: string | null
          performed_by?: string | null
          quantity_change: number
          solvent_id: string
        }
        Update: {
          change_type?: string
          created_at?: string
          id?: string
          new_total?: number
          notes?: string | null
          performed_by?: string | null
          quantity_change?: number
          solvent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_history_solvent_id_fkey"
            columns: ["solvent_id"]
            isOneToOne: false
            referencedRelation: "solvents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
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
      get_available_stock: { Args: { solvent_uuid: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      initialize_leave_balances: {
        Args: { p_employee_id: string }
        Returns: undefined
      }
      is_admin_or_hr: { Args: { _user_id: string }; Returns: boolean }
      is_store_incharge: { Args: { _user_id: string }; Returns: boolean }
      log_audit_event: {
        Args: {
          p_action: string
          p_details?: Json
          p_entity_id?: string
          p_entity_type: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "hr_admin" | "store_incharge" | "employee"
      approval_status: "pending" | "approved" | "rejected"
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
      app_role: ["admin", "hr_admin", "store_incharge", "employee"],
      approval_status: ["pending", "approved", "rejected"],
    },
  },
} as const
