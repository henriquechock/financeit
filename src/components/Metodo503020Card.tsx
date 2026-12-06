import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Settings2, Home, ShoppingBag, PiggyBank, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';
import { ConfigRendaDialog } from './ConfigRendaDialog';

interface Metodo503020CardProps {
  month: string;
  year: string;
  lancamentos: Array<{
    tipo: string;
    valor: number;
    categoria_id?: string | null;
    categorias: { nome: string; grupo_50_30_20?: string | null } | null;
  }>;
}

interface Projecao {
  categoria_id: string;
  valor_projetado: number;
}

interface Categoria {
  id: string;
  grupo_50_30_20: string | null;
}

interface GrupoData {
  nome: string;
  label: string;
  idealPercent: number;
  idealValor: number;
  orcado: number;
  realizado: number;
  color: string;
  icon: React.ReactNode;
}

const GRUPO_CONFIG = {
  necessidade: {
    label: 'Necessidades',
    ideal: 50,
    color: 'hsl(220, 70%, 50%)',
    icon: <Home className="h-4 w-4" />,
  },
  desejo: {
    label: 'Desejos',
    ideal: 30,
    color: 'hsl(280, 65%, 60%)',
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  poupanca: {
    label: 'Poupança',
    ideal: 20,
    color: 'hsl(145, 65%, 42%)',
    icon: <PiggyBank className="h-4 w-4" />,
  },
};

export function Metodo503020Card({ month, year, lancamentos }: Metodo503020CardProps) {
  const { user } = useAuth();
  const [configOpen, setConfigOpen] = useState(false);
  const [config, setConfig] = useState<{ renda_mensal_fixa: number; usar_renda_fixa: boolean } | null>(null);
  const [projecoes, setProjecoes] = useState<Projecao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, refreshKey, month, year]);

  const fetchData = async () => {
    const [configRes, projecoesRes, categoriasRes] = await Promise.all([
      supabase
        .from('configuracoes_usuario')
        .select('renda_mensal_fixa, usar_renda_fixa')
        .eq('usuario_id', user?.id)
        .maybeSingle(),
      supabase
        .from('projecoes')
        .select('categoria_id, valor_projetado')
        .eq('usuario_id', user?.id)
        .eq('mes', parseInt(month))
        .eq('ano', parseInt(year)),
      supabase
        .from('categorias')
        .select('id, grupo_50_30_20')
        .eq('usuario_id', user?.id),
    ]);

    if (configRes.data) setConfig(configRes.data);
    setProjecoes(projecoesRes.data || []);
    setCategorias(categoriasRes.data || []);
  };

  const { grupos, baseRenda, temDados } = useMemo(() => {
    // Calculate base income
    const receitasMes = lancamentos
      .filter((l) => l.tipo === 'receita')
      .reduce((acc, l) => acc + Number(l.valor), 0);

    const baseRenda = config?.usar_renda_fixa && config.renda_mensal_fixa > 0
      ? config.renda_mensal_fixa
      : receitasMes;

    // Mapa de categoria -> grupo
    const categoriaGrupoMap = new Map(categorias.map((c) => [c.id, c.grupo_50_30_20 || 'sem_classificacao']));

    // Calcular orçado por grupo (projeções)
    const orcadoPorGrupo: Record<string, number> = { necessidade: 0, desejo: 0, poupanca: 0 };
    projecoes.forEach((p) => {
      const grupo = categoriaGrupoMap.get(p.categoria_id) || 'sem_classificacao';
      if (orcadoPorGrupo[grupo] !== undefined) {
        orcadoPorGrupo[grupo] += Number(p.valor_projetado);
      }
    });

    // Calculate spending by grupo (realizado)
    const gastosPorGrupo: Record<string, number> = { necessidade: 0, desejo: 0, poupanca: 0 };
    lancamentos.forEach((l) => {
      if (l.tipo === 'despesa') {
        const grupo = l.categorias?.grupo_50_30_20 || 'sem_classificacao';
        if (gastosPorGrupo[grupo] !== undefined) {
          gastosPorGrupo[grupo] += Number(l.valor);
        }
      }
    });

    // Build grupos data
    const grupos: GrupoData[] = Object.entries(GRUPO_CONFIG).map(([key, cfg]) => {
      const idealValor = (baseRenda * cfg.ideal) / 100;
      const orcado = orcadoPorGrupo[key] || 0;
      const realizado = gastosPorGrupo[key] || 0;
      return {
        nome: key,
        label: cfg.label,
        idealPercent: cfg.ideal,
        idealValor,
        orcado,
        realizado,
        color: cfg.color,
        icon: cfg.icon,
      };
    });

    const temDados = baseRenda > 0 || Object.values(orcadoPorGrupo).some(v => v > 0);

    return { grupos, baseRenda, temDados };
  }, [lancamentos, config, projecoes, categorias]);

  const semClassificacao = lancamentos.filter(l => l.tipo === 'despesa' && !l.categorias?.grupo_50_30_20).reduce((sum,l)=>sum+Number(l.valor),0);
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getStatusIcon = (orcado: number, ideal: number) => {
    if (ideal === 0) return null;
    const diff = ((orcado - ideal) / ideal) * 100;
    if (diff <= 0) {
      return <CheckCircle2 className="h-4 w-4 text-income" />;
    } else if (diff <= 20) {
      return <AlertTriangle className="h-4 w-4 text-amber-500" />;
    } else {
      return <TrendingUp className="h-4 w-4 text-expense" />;
    }
  };

  return (
    <>
      <Card className="animate-slide-up" style={{ animationDelay: '0.35s' }}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-lg flex items-center gap-2">
              📊 Método 50-30-20
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setConfigOpen(true)}>
              <Settings2 className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {semClassificacao > 0 && <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">Despesas sem classificação: {formatCurrency(semClassificacao)}. Classifique as categorias para completar a análise 50-30-20.</p>}
          {!temDados ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <p className="text-muted-foreground text-sm">
                Configure sua renda para ver a análise
              </p>
              <Button 
                variant="link" 
                size="sm" 
                onClick={() => setConfigOpen(true)}
                className="mt-2"
              >
                Configurar renda fixa
              </Button>
            </div>
          ) : (
            <>
              {/* Legenda */}
              <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground border-b border-border pb-2">
                <div className="flex items-center gap-1">
                  <div className="h-2 w-2 rounded-full bg-muted-foreground/30" />
                  <span>Ideal</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span>Orçado</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="h-2 w-2 rounded-full bg-foreground" />
                  <span>Gasto</span>
                </div>
              </div>

              {/* Grupos */}
              <div className="space-y-4">
                {grupos.map((grupo) => {
                  const orcadoPercent = grupo.idealValor > 0 ? (grupo.orcado / grupo.idealValor) * 100 : 0;
                  const realizadoPercent = grupo.idealValor > 0 ? (grupo.realizado / grupo.idealValor) * 100 : 0;
                  
                  return (
                    <div key={grupo.nome} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div 
                            className="flex h-6 w-6 items-center justify-center rounded-full"
                            style={{ backgroundColor: `${grupo.color}20` }}
                          >
                            <span style={{ color: grupo.color }}>{grupo.icon}</span>
                          </div>
                          <span className="font-medium">{grupo.label}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground text-xs">
                            {grupo.idealPercent}%
                          </span>
                          {getStatusIcon(grupo.orcado, grupo.idealValor)}
                        </div>
                      </div>
                      
                      {/* Valores */}
                      <div className="grid grid-cols-3 gap-1 text-xs">
                        <div className="text-center">
                          <div className="text-muted-foreground">Ideal</div>
                          <div className="font-medium text-foreground/70">{formatCurrency(grupo.idealValor)}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-muted-foreground">Orçado</div>
                          <div className={`font-medium ${grupo.orcado > grupo.idealValor ? 'text-expense' : 'text-primary'}`}>
                            {formatCurrency(grupo.orcado)}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-muted-foreground">Gasto</div>
                          <div className={`font-medium ${grupo.realizado > grupo.orcado ? 'text-expense' : 'text-income'}`}>
                            {formatCurrency(grupo.realizado)}
                          </div>
                        </div>
                      </div>

                      {/* Barra visual */}
                      <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                        {/* Orçado (fundo) */}
                        <div 
                          className="absolute h-full rounded-full bg-primary/40 transition-all duration-500"
                          style={{ width: `${Math.min(orcadoPercent, 100)}%` }}
                        />
                        {/* Realizado (frente) */}
                        <div 
                          className="absolute h-full rounded-full transition-all duration-500"
                          style={{ 
                            width: `${Math.min(realizadoPercent, 100)}%`,
                            backgroundColor: grupo.realizado > grupo.orcado ? 'hsl(0, 75%, 55%)' : grupo.color
                          }}
                        />
                        {/* Marcador 100% ideal */}
                        <div 
                          className="absolute top-0 bottom-0 w-0.5 bg-foreground/50 z-10"
                          style={{ left: '100%', transform: 'translateX(-2px)' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Base info */}
              <div className="pt-2 border-t border-border text-xs text-muted-foreground text-center">
                Base: {formatCurrency(baseRenda)} 
                {config?.usar_renda_fixa ? ' (renda fixa)' : ' (receitas do mês)'}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ConfigRendaDialog 
        open={configOpen} 
        onOpenChange={setConfigOpen}
        onSave={() => setRefreshKey(k => k + 1)}
      />
    </>
  );
}
