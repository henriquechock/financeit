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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      cartoes_credito: {
        Row: {
          ativo: boolean
          cor: string | null
          criado_em: string
          dia_fechamento: number
          id: string
          limite_total: number
          nome: string
          updated_at: string
          usuario_id: string
          saldo_inicial: number | null
          valor_gasto_fatura: number
        }
        Insert: {
          ativo?: boolean
          cor?: string | null
          criado_em?: string
          dia_fechamento: number
          id?: string
          limite_total?: number
          nome: string
          updated_at?: string
          usuario_id: string
          saldo_inicial?: number | null
          valor_gasto_fatura?: number
        }
        Update: {
          ativo?: boolean
          cor?: string | null
          criado_em?: string
          dia_fechamento?: number
          id?: string
          limite_total?: number
          nome?: string
          updated_at?: string
          usuario_id?: string
          saldo_inicial?: number | null
          valor_gasto_fatura?: number
        }
        Relationships: []
      }
      categorias: {
        Row: {
          criado_em: string
          grupo_50_30_20: string | null
          id: string
          natureza: string
          nome: string
          tipo: string
          usuario_id: string
        }
        Insert: {
          criado_em?: string
          grupo_50_30_20?: string | null
          id?: string
          natureza?: string
          nome: string
          tipo: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          grupo_50_30_20?: string | null
          id?: string
          natureza?: string
          nome?: string
          tipo?: string
          usuario_id?: string
        }
        Relationships: []
      }
      configuracoes_usuario: {
        Row: {
          criado_em: string | null
          id: string
          renda_mensal_fixa: number | null
          updated_at: string | null
          usar_renda_fixa: boolean | null
          usuario_id: string
        }
        Insert: {
          criado_em?: string | null
          id?: string
          renda_mensal_fixa?: number | null
          updated_at?: string | null
          usar_renda_fixa?: boolean | null
          usuario_id: string
        }
        Update: {
          criado_em?: string | null
          id?: string
          renda_mensal_fixa?: number | null
          updated_at?: string | null
          usar_renda_fixa?: boolean | null
          usuario_id?: string
        }
        Relationships: []
      }
      lancamentos: {
        Row: {
          cartao_id: string | null
          categoria_id: string | null
          criado_em: string
          data: string
          descricao: string | null
          grupo_recorrente_id: string | null
          id: string
          metodo_pagamento: string | null
          tipo: string
          usuario_id: string
          valor: number
        }
        Insert: {
          cartao_id?: string | null
          categoria_id?: string | null
          criado_em?: string
          data: string
          descricao?: string | null
          grupo_recorrente_id?: string | null
          id?: string
          metodo_pagamento?: string | null
          tipo: string
          usuario_id: string
          valor: number
        }
        Update: {
          cartao_id?: string | null
          categoria_id?: string | null
          criado_em?: string
          data?: string
          descricao?: string | null
          grupo_recorrente_id?: string | null
          id?: string
          metodo_pagamento?: string | null
          tipo?: string
          usuario_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_cartao_id_fkey"
            columns: ["cartao_id"]
            isOneToOne: false
            referencedRelation: "cartoes_credito"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      log_acesso: {
        Row: {
          data_hora: string
          id: string
          usuario_id: string
        }
        Insert: {
          data_hora?: string
          id?: string
          usuario_id: string
        }
        Update: {
          data_hora?: string
          id?: string
          usuario_id?: string
        }
        Relationships: []
      }
      pagamentos_cartao: {
        Row: {
          cartao_id: string
          criado_em: string
          data: string
          descricao: string | null
          id: string
          usuario_id: string
          valor: number
        }
        Insert: {
          cartao_id: string
          criado_em?: string
          data?: string
          descricao?: string | null
          id?: string
          usuario_id: string
          valor: number
        }
        Update: {
          cartao_id?: string
          criado_em?: string
          data?: string
          descricao?: string | null
          id?: string
          usuario_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_cartao_cartao_id_fkey"
            columns: ["cartao_id"]
            isOneToOne: false
            referencedRelation: "cartoes_credito"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          criado_em: string
          data_vencimento: string | null
          email: string
          id: string
          nome: string
          status: string
          telefone: string | null
          tipo: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          criado_em?: string
          data_vencimento?: string | null
          email: string
          id: string
          nome: string
          status?: string
          telefone?: string | null
          tipo?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          criado_em?: string
          data_vencimento?: string | null
          email?: string
          id?: string
          nome?: string
          status?: string
          telefone?: string | null
          tipo?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      projecoes: {
        Row: {
          ano: number
          categoria_id: string
          criado_em: string
          id: string
          mes: number
          updated_at: string
          usuario_id: string
          valor_projetado: number
        }
        Insert: {
          ano: number
          categoria_id: string
          criado_em?: string
          id?: string
          mes: number
          updated_at?: string
          usuario_id: string
          valor_projetado?: number
        }
        Update: {
          ano?: number
          categoria_id?: string
          criado_em?: string
          id?: string
          mes?: number
          updated_at?: string
          usuario_id?: string
          valor_projetado?: number
        }
        Relationships: [
          {
            foreignKeyName: "projecoes_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      admin_update_profile:
        | {
            Args: {
              new_nome?: string
              new_status?: string
              new_tipo?: Database["public"]["Enums"]["app_role"]
              target_user_id: string
            }
            Returns: boolean
          }
        | {
            Args: {
              new_nome?: string
              new_status?: string
              new_tipo?: Database["public"]["Enums"]["app_role"]
              renovar_acesso?: boolean
              target_user_id: string
            }
            Returns: boolean
          }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
