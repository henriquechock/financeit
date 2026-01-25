import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Settings2, CheckCircle2, AlertTriangle, TrendingUp, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface OrcamentoCardProps {
  month: string;
  year: string;
  lancamentos: Array<{
    tipo: string;
    valor: number;
    categoria_id: string | null;
    categorias: { nome: string } | null;
  }>;
}

interface Projecao {
  id: string;
  categoria_id: string;
  valor_projetado: number;
}

interface Categoria {
  id: string;
  nome: string;
  tipo: string;
}

interface OrcamentoItem {
  categoria: string;
  orcado: number;
  realizado: number;
  percentual: number;
}

export function OrcamentoCard({ month, year, lancamentos }: OrcamentoCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projecoes, setProjecoes] = useState<Projecao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, month, year]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [projecoesRes, categoriasRes] = await Promise.all([
        supabase
          .from('projecoes')
          .select('id, categoria_id, valor_projetado')
          .eq('usuario_id', user?.id)
          .eq('mes', parseInt(month))
          .eq('ano', parseInt(year)),
        supabase
          .from('categorias')
          .select('id, nome, tipo')
          .eq('usuario_id', user?.id)
          .eq('tipo', 'despesa'),
      ]);

      setProjecoes(projecoesRes.data || []);
      setCategorias(categoriasRes.data || []);
    } catch (error) {
      console.error('Error fetching budget data:', error);
    } finally {
      setLoading(false);
    }
  };

  const { orcamentoItems, totais, temDados } = useMemo(() => {
    // Calcular gastos por categoria
    const gastosPorCategoria: Record<string, number> = {};
    lancamentos.forEach((l) => {
      if (l.tipo === 'despesa' && l.categoria_id) {
        gastosPorCategoria[l.categoria_id] = (gastosPorCategoria[l.categoria_id] || 0) + Number(l.valor);
      }
    });

    // Criar mapa de categorias
    const categoriasMap = new Map(categorias.map((c) => [c.id, c.nome]));

    // Criar items de orçamento
    const items: OrcamentoItem[] = projecoes
      .filter((p) => p.valor_projetado > 0)
      .map((p) => {
        const orcado = Number(p.valor_projetado);
        const realizado = gastosPorCategoria[p.categoria_id] || 0;
        const percentual = orcado > 0 ? (realizado / orcado) * 100 : 0;
        return {
          categoria: categoriasMap.get(p.categoria_id) || 'Sem nome',
          orcado,
          realizado,
          percentual,
        };
      })
      .sort((a, b) => b.percentual - a.percentual)
      .slice(0, 4); // Top 4 categorias

    const totalOrcado = projecoes.reduce((acc, p) => acc + Number(p.valor_projetado), 0);
    const totalRealizado = Object.values(gastosPorCategoria).reduce((acc, v) => acc + v, 0);
    const percentualTotal = totalOrcado > 0 ? (totalRealizado / totalOrcado) * 100 : 0;

    return {
      orcamentoItems: items,
      totais: { orcado: totalOrcado, realizado: totalRealizado, percentual: percentualTotal },
      temDados: projecoes.length > 0,
    };
  }, [lancamentos, projecoes, categorias]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getStatusIcon = (percentual: number) => {
    if (percentual > 100) {
      return <TrendingUp className="h-4 w-4 text-expense" />;
    } else if (percentual === 100) {
      return <CheckCircle2 className="h-4 w-4 text-primary" />;
    } else if (percentual >= 80) {
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    } else {
      return <CheckCircle2 className="h-4 w-4 text-income" />;
    }
  };

  const getBarColor = (percentual: number) => {
    if (percentual > 100) return 'hsl(0, 75%, 55%)';
    if (percentual === 100) return 'hsl(var(--primary))';
    if (percentual >= 80) return 'hsl(45, 93%, 47%)';
    return 'hsl(145, 65%, 42%)';
  };

  if (loading) {
    return (
      <Card className="animate-slide-up" style={{ animationDelay: '0.4s' }}>
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg flex items-center gap-2">
            🎯 Orçamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-6">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="animate-slide-up" style={{ animationDelay: '0.4s' }}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="font-display text-lg flex items-center gap-2">
            🎯 Orçamento
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={() => navigate('/orcamento')}>
            <Settings2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!temDados ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <Target className="h-10 w-10 text-muted-foreground/50 mb-2" />
            <p className="text-muted-foreground text-sm">
              Nenhum orçamento definido
            </p>
            <Button
              variant="link"
              size="sm"
              onClick={() => navigate('/orcamento')}
              className="mt-2"
            >
              Definir orçamento
            </Button>
          </div>
        ) : (
          <>
            {/* Lista de categorias */}
            <div className="space-y-3">
              {orcamentoItems.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium truncate max-w-[140px]">{item.categoria}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground text-xs">
                        {item.percentual.toFixed(0)}%
                      </span>
                      {getStatusIcon(item.percentual)}
                    </div>
                  </div>
                  <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                    {/* Marcador 100% */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-foreground/40 z-10"
                      style={{ left: `${Math.min(100, 100)}%` }}
                    />
                    {/* Barra de progresso */}
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(item.percentual, 100)}%`,
                        backgroundColor: getBarColor(item.percentual),
                      }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatCurrency(item.realizado)} / {formatCurrency(item.orcado)}
                  </div>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="pt-3 border-t border-border">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-semibold">Total</span>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground text-xs">
                    {totais.percentual.toFixed(0)}% / 100%
                  </span>
                  {getStatusIcon(totais.percentual)}
                </div>
              </div>
              <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-foreground/40 z-10"
                  style={{ left: '100%' }}
                />
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(totais.percentual, 100)}%`,
                    backgroundColor: getBarColor(totais.percentual),
                  }}
                />
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {formatCurrency(totais.realizado)} / {formatCurrency(totais.orcado)}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
