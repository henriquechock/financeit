import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GrupoGasto {
  nome: string;
  label: string;
  valor: number;
  percentual: number;
  ideal: number;
  categorias: Array<{ nome: string; valor: number }>;
}

interface RequestBody {
  grupos: GrupoGasto[];
  baseRenda: number;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { grupos, baseRenda }: RequestBody = await req.json();

    if (!grupos || grupos.length === 0 || baseRenda <= 0) {
      return new Response(
        JSON.stringify({ error: "Dados insuficientes para análise" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Format data for AI analysis
    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(value);
    };

    const dadosAnalise = grupos.map(g => {
      const categoriasStr = g.categorias
        .slice(0, 10)
        .map(c => `  - ${c.nome}: ${formatCurrency(c.valor)}`)
        .join('\n');
      
      return `
**${g.label}** (${g.nome}):
- Gasto atual: ${formatCurrency(g.valor)} (${g.percentual.toFixed(1)}% da renda)
- Meta ideal: ${g.ideal}% (${formatCurrency((g.ideal / 100) * baseRenda)})
- Diferença: ${g.percentual > g.ideal ? 'ACIMA' : 'DENTRO'} do limite
- Categorias:
${categoriasStr || '  - Nenhuma categoria registrada'}
`;
    }).join('\n');

    const prompt = `Você é um consultor financeiro brasileiro especializado em finanças pessoais e no método 50-30-20.

Analise os gastos mensais do usuário e forneça sugestões ESPECÍFICAS e PRÁTICAS de onde cortar gastos para atingir o equilíbrio ideal do método 50-30-20.

**Renda base mensal:** ${formatCurrency(baseRenda)}

**Distribuição atual dos gastos:**
${dadosAnalise}

**Método 50-30-20:**
- Necessidades (50%): Moradia, alimentação, saúde, transporte essencial, contas básicas
- Desejos (30%): Lazer, entretenimento, compras não essenciais, restaurantes
- Poupança (20%): Investimentos, reserva de emergência, aposentadoria

Forneça de 3 a 5 sugestões ESPECÍFICAS e ACIONÁVEIS baseadas nos dados. Para cada sugestão:
1. Identifique a categoria específica onde cortar
2. Sugira uma meta de redução realista (valor ou percentual)
3. Dê uma dica prática de como fazer esse corte

Foque nas categorias com maior potencial de economia. Seja direto e objetivo. Use linguagem simples e amigável.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "Você é um consultor financeiro brasileiro amigável e prático. Responda sempre em português brasileiro." },
          { role: "user", content: prompt }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "sugestoes_corte",
              description: "Retorna sugestões de corte de gastos estruturadas",
              parameters: {
                type: "object",
                properties: {
                  resumo: {
                    type: "string",
                    description: "Resumo geral da situação financeira em 1-2 frases"
                  },
                  sugestoes: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        titulo: { 
                          type: "string",
                          description: "Título curto e impactante da sugestão"
                        },
                        categoria: { 
                          type: "string",
                          description: "Nome da categoria afetada"
                        },
                        grupo: { 
                          type: "string", 
                          enum: ["necessidade", "desejo", "poupanca"],
                          description: "Grupo do método 50-30-20"
                        },
                        economia_estimada: { 
                          type: "number",
                          description: "Valor estimado de economia mensal em reais"
                        },
                        descricao: { 
                          type: "string",
                          description: "Explicação detalhada com dica prática de implementação"
                        },
                        prioridade: { 
                          type: "string", 
                          enum: ["alta", "media", "baixa"],
                          description: "Prioridade da sugestão baseada no impacto"
                        }
                      },
                      required: ["titulo", "categoria", "grupo", "economia_estimada", "descricao", "prioridade"],
                      additionalProperties: false
                    }
                  },
                  economia_total_potencial: {
                    type: "number",
                    description: "Soma total de economia potencial mensal em reais"
                  }
                },
                required: ["resumo", "sugestoes", "economia_total_potencial"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "sugestoes_corte" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns minutos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos de IA esgotados. Entre em contato com o suporte." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    
    // Extract tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(
        JSON.stringify(result),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fallback to content if no tool call
    const content = data.choices?.[0]?.message?.content;
    return new Response(
      JSON.stringify({ resumo: content, sugestoes: [], economia_total_potencial: 0 }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in sugestoes-corte:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro ao gerar sugestões" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
