import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = req.headers.get("Authorization");
    const deny = (status: number, error: string) => new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (!auth?.startsWith("Bearer ")) return deny(401, "Autenticação obrigatória");
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: { user }, error: authError } = await client.auth.getUser(auth.slice(7));
    if (authError || !user) return deny(401, "Sessão inválida");
    const { data: profile, error: profileError } = await client.from("profiles").select("status,tipo,data_vencimento").eq("id", user.id).single();
    if (profileError || !profile || profile.status !== "ativo" || (profile.tipo !== "admin" && (!profile.data_vencimento || Date.parse(profile.data_vencimento) <= Date.now()))) return deny(403, "Acesso indisponível");
    const { nome } = await req.json();
    
    if (typeof nome !== 'string' || !nome.trim() || nome.length > 160) {
      return new Response(
        JSON.stringify({ error: "Nome da categoria é obrigatório" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `Você é um especialista em finanças pessoais no Brasil. Sua tarefa é classificar categorias de gastos/receitas no método 50-30-20:

- **necessidade (50%)**: Gastos essenciais para viver - moradia (aluguel, financiamento, condomínio), alimentação básica, transporte para trabalho, saúde (plano de saúde, medicamentos), educação básica, contas essenciais (água, luz, gás, internet), impostos obrigatórios.

- **desejo (30%)**: Gastos com qualidade de vida e lazer - restaurantes, delivery, streaming (Netflix, Spotify), academia, viagens, roupas não essenciais, hobbies, entretenimento, compras supérfluas, presentes, cuidados pessoais não essenciais.

- **poupanca (20%)**: Dinheiro guardado ou investido - investimentos, reserva de emergência, aposentadoria, poupança, aplicações financeiras, pagamento de dívidas, construção de patrimônio.

Responda APENAS com uma das três palavras: necessidade, desejo ou poupanca (sem acento).`
          },
          {
            role: "user",
            content: `Classifique a categoria "${nome}" no método 50-30-20. Responda apenas com: necessidade, desejo ou poupanca`
          }
        ],
        max_tokens: 20,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns segundos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos de IA insuficientes." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Erro ao consultar IA");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.toLowerCase().trim() || "";
    
    // Normalize and validate the response
    let grupo: string;
    if (content.includes("necessidade")) {
      grupo = "necessidade";
    } else if (content.includes("desejo")) {
      grupo = "desejo";
    } else if (content.includes("poupanca") || content.includes("poupança")) {
      grupo = "poupanca";
    } else {
      // Default to "desejo" if unclear
      grupo = "desejo";
    }

    return new Response(
      JSON.stringify({ grupo }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
