import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Settings2, Home, ShoppingBag, PiggyBank, TrendingUp, TrendingDown, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ConfigRendaDialog } from './ConfigRendaDialog';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface Metodo503020CardProps {
  month: string;
  year: string;
  lancamentos: Array<{
    tipo: string;
    valor: number;
    categorias: { nome: string; grupo_50_30_20?: string | null } | null;
  }>;
}

interface GrupoData {
  nome: string;
  label: string;
  valor: number;
  percentual: number;
  ideal: number;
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
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (user) {
      fetchConfig();
    }
  }, [user, refreshKey]);

  const fetchConfig = async () => {
    const { data } = await supabase
      .from('configuracoes_usuario')
      .select('renda_mensal_fixa, usar_renda_fixa')
      .eq('usuario_id', user?.id)
      .maybeSingle();
    
    if (data) {
      setConfig(data);
    }
  };

  const { grupos, baseRenda, temDados } = useMemo(() => {
    // Calculate base income
    const receitasMes = lancamentos
      .filter((l) => l.tipo === 'receita')
      .reduce((acc, l) => acc + Number(l.valor), 0);

    const baseRenda = config?.usar_renda_fixa && config.renda_mensal_fixa > 0
      ? config.renda_mensal_fixa
      : receitasMes;

    // Calculate spending by grupo
    const gastosPorGrupo: Record<string, number> = {
      necessidade: 0,
      desejo: 0,
      poupanca: 0,
    };

    lancamentos.forEach((l) => {
      if (l.tipo === 'despesa') {
        const grupo = l.categorias?.grupo_50_30_20 || 'desejo';
        if (gastosPorGrupo[grupo] !== undefined) {
          gastosPorGrupo[grupo] += Number(l.valor);
        }
      }
    });

    // Build grupos data
    const grupos: GrupoData[] = Object.entries(GRUPO_CONFIG).map(([key, cfg]) => {
      const valor = gastosPorGrupo[key] || 0;
      const percentual = baseRenda > 0 ? (valor / baseRenda) * 100 : 0;
      return {
        nome: key,
        label: cfg.label,
        valor,
        percentual,
        ideal: cfg.ideal,
        color: cfg.color,
        icon: cfg.icon,
      };
    });

    const temDados = baseRenda > 0 || Object.values(gastosPorGrupo).some(v => v > 0);

    return { grupos, baseRenda, temDados };
  }, [lancamentos, config]);

  const pieData = useMemo(() => {
    return grupos.filter(g => g.valor > 0).map(g => ({
      name: g.label,
      value: g.valor,
      color: g.color,
    }));
  }, [grupos]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getStatusIcon = (percentual: number, ideal: number) => {
    const diff = percentual - ideal;
    if (diff <= 0) {
      return <CheckCircle2 className="h-4 w-4 text-income" />;
    } else if (diff <= 10) {
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    } else {
      return <TrendingUp className="h-4 w-4 text-expense" />;
    }
  };

  const getBarColor = (percentual: number, ideal: number, baseColor: string) => {
    const diff = percentual - ideal;
    if (diff <= 0) return baseColor;
    if (diff <= 10) return 'hsl(45, 93%, 47%)';
    return 'hsl(0, 75%, 55%)';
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
          {!temDados ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <p className="text-muted-foreground text-sm">
                Cadastre receitas e despesas para ver a análise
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
              {/* Pie Chart */}
              {pieData.length > 0 && (
                <div className="h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={55}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Progress Bars */}
              <div className="space-y-3">
                {grupos.map((grupo) => (
                  <div key={grupo.nome} className="space-y-1">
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
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground text-xs">
                          {grupo.percentual.toFixed(0)}% / {grupo.ideal}%
                        </span>
                        {getStatusIcon(grupo.percentual, grupo.ideal)}
                      </div>
                    </div>
                    <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                      {/* Ideal marker */}
                      <div 
                        className="absolute top-0 bottom-0 w-0.5 bg-foreground/40 z-10"
                        style={{ left: `${Math.min(grupo.ideal, 100)}%` }}
                      />
                      {/* Actual bar */}
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${Math.min(grupo.percentual, 100)}%`,
                          backgroundColor: getBarColor(grupo.percentual, grupo.ideal, grupo.color)
                        }}
                      />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatCurrency(grupo.valor)}
                    </div>
                  </div>
                ))}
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
