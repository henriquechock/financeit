import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Sparkles, Loader2, TrendingDown, Lightbulb, Home, ShoppingBag, PiggyBank, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface GrupoGasto {
  nome: string;
  label: string;
  valor: number;
  percentual: number;
  ideal: number;
  categorias: Array<{ nome: string; valor: number }>;
}

interface Sugestao {
  titulo: string;
  categoria: string;
  grupo: 'necessidade' | 'desejo' | 'poupanca';
  economia_estimada: number;
  descricao: string;
  prioridade: 'alta' | 'media' | 'baixa';
}

interface SugestoesResult {
  resumo: string;
  sugestoes: Sugestao[];
  economia_total_potencial: number;
}

interface SugestoesCorteCardProps {
  grupos: GrupoGasto[];
  baseRenda: number;
}

const GRUPO_ICONS = {
  necessidade: <Home className="h-4 w-4" />,
  desejo: <ShoppingBag className="h-4 w-4" />,
  poupanca: <PiggyBank className="h-4 w-4" />,
};

const GRUPO_COLORS = {
  necessidade: 'text-blue-500',
  desejo: 'text-purple-500',
  poupanca: 'text-emerald-500',
};

const PRIORIDADE_COLORS = {
  alta: 'bg-red-500/10 text-red-600 border-red-500/30',
  media: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30',
  baixa: 'bg-green-500/10 text-green-600 border-green-500/30',
};

export function SugestoesCorteCard({ grupos, baseRenda }: SugestoesCorteCardProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SugestoesResult | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const handleGerarSugestoes = async () => {
    if (grupos.length === 0 || baseRenda <= 0) {
      toast.error('Cadastre receitas e despesas para gerar sugestões');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke('sugestoes-corte', {
        body: { grupos, baseRenda }
      });

      if (error) throw error;

      if (data.error) {
        toast.error(data.error);
        return;
      }

      setResult(data);
      toast.success('Sugestões geradas com sucesso!');
    } catch (error) {
      console.error('Error generating suggestions:', error);
      toast.error('Erro ao gerar sugestões. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const temDados = grupos.some(g => g.valor > 0) && baseRenda > 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="font-display flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Sugestões de Corte (IA)
          </CardTitle>
          {result && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleGerarSugestoes}
              disabled={loading}
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Análise inteligente baseada no método 50-30-20
        </p>
      </CardHeader>
      <CardContent>
        {!result && !loading && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Lightbulb className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground mb-4">
              {temDados 
                ? 'Clique no botão para receber sugestões personalizadas de onde cortar gastos'
                : 'Cadastre receitas e despesas para receber sugestões'
              }
            </p>
            <Button 
              onClick={handleGerarSugestoes} 
              disabled={loading || !temDados}
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Gerar Sugestões
            </Button>
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Analisando seus gastos...</p>
          </div>
        )}

        {result && (
          <div className="space-y-6">
            {/* Summary */}
            <div className="p-4 rounded-lg bg-muted/50 border">
              <p className="text-sm">{result.resumo}</p>
            </div>

            {/* Total potential savings */}
            {result.economia_total_potencial > 0 && (
              <div className="flex items-center justify-between p-4 rounded-lg bg-income/10 border border-income/30">
                <div className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-income" />
                  <span className="font-medium">Economia potencial mensal:</span>
                </div>
                <span className="text-xl font-bold text-income">
                  {formatCurrency(result.economia_total_potencial)}
                </span>
              </div>
            )}

            {/* Suggestions list */}
            {result.sugestoes.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium text-sm text-muted-foreground">
                  {result.sugestoes.length} sugestão(ões) encontrada(s):
                </h4>
                
                {result.sugestoes.map((sugestao, index) => (
                  <Collapsible 
                    key={index}
                    open={expandedIndex === index}
                    onOpenChange={(open) => setExpandedIndex(open ? index : null)}
                  >
                    <div className="border rounded-lg overflow-hidden">
                      <CollapsibleTrigger asChild>
                        <button className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors text-left">
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2 rounded-full bg-muted", GRUPO_COLORS[sugestao.grupo])}>
                              {GRUPO_ICONS[sugestao.grupo]}
                            </div>
                            <div>
                              <p className="font-medium">{sugestao.titulo}</p>
                              <p className="text-xs text-muted-foreground">{sugestao.categoria}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge 
                              variant="outline" 
                              className={cn("text-xs", PRIORIDADE_COLORS[sugestao.prioridade])}
                            >
                              {sugestao.prioridade}
                            </Badge>
                            <span className="text-sm font-semibold text-income">
                              -{formatCurrency(sugestao.economia_estimada)}
                            </span>
                            {expandedIndex === index ? (
                              <ChevronUp className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="px-4 pb-4 pt-0 border-t bg-muted/30">
                          <p className="text-sm text-muted-foreground pt-3">
                            {sugestao.descricao}
                          </p>
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                ))}
              </div>
            )}

            {result.sugestoes.length === 0 && (
              <div className="text-center py-4 text-muted-foreground">
                <p>Suas finanças parecem equilibradas! Continue assim. 🎉</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
