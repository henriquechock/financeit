import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Home, ShoppingBag, PiggyBank, CheckCircle2, AlertTriangle, TrendingUp, Lightbulb } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface Lancamento {
  id: string;
  tipo: string;
  valor: number;
  data: string;
  descricao: string | null;
  categoria_id: string | null;
  categorias: { nome: string; grupo_50_30_20?: string | null } | null;
}

interface Metodo503020RelatorioProps {
  lancamentos: Lancamento[];
  totalReceitas: number;
  config?: { renda_mensal_fixa: number; usar_renda_fixa: boolean } | null;
}

const GRUPO_CONFIG = {
  necessidade: {
    label: 'Necessidades',
    ideal: 50,
    color: 'hsl(220, 70%, 50%)',
    icon: <Home className="h-5 w-5" />,
    description: 'Gastos essenciais para viver',
  },
  desejo: {
    label: 'Desejos',
    ideal: 30,
    color: 'hsl(280, 65%, 60%)',
    icon: <ShoppingBag className="h-5 w-5" />,
    description: 'Lazer e qualidade de vida',
  },
  poupanca: {
    label: 'Poupança',
    ideal: 20,
    color: 'hsl(145, 65%, 42%)',
    icon: <PiggyBank className="h-5 w-5" />,
    description: 'Investimentos e reservas',
  },
};

export function Metodo503020Relatorio({ lancamentos, totalReceitas, config }: Metodo503020RelatorioProps) {
  const { grupos, baseRenda, categoriasPorGrupo, sugestoes } = useMemo(() => {
    const baseRenda = config?.usar_renda_fixa && config.renda_mensal_fixa > 0
      ? config.renda_mensal_fixa
      : totalReceitas;

    // Group expenses by grupo
    const gastosPorGrupo: Record<string, number> = {
      necessidade: 0,
      desejo: 0,
      poupanca: 0,
    };

    const categoriasPorGrupo: Record<string, Array<{ nome: string; valor: number }>> = {
      necessidade: [],
      desejo: [],
      poupanca: [],
    };

    const categoriaTotals: Record<string, Record<string, number>> = {
      necessidade: {},
      desejo: {},
      poupanca: {},
    };

    lancamentos.forEach((l) => {
      if (l.tipo === 'despesa') {
        const grupo = l.categorias?.grupo_50_30_20 || 'sem_classificacao';
        const catNome = l.categorias?.nome || 'Sem categoria';
        const valor = Number(l.valor);
        
        if (gastosPorGrupo[grupo] !== undefined) {
          gastosPorGrupo[grupo] += valor;
          categoriaTotals[grupo][catNome] = (categoriaTotals[grupo][catNome] || 0) + valor;
        }
      }
    });

    // Convert to arrays
    Object.keys(categoriaTotals).forEach((grupo) => {
      categoriasPorGrupo[grupo] = Object.entries(categoriaTotals[grupo])
        .map(([nome, valor]) => ({ nome, valor }))
        .sort((a, b) => b.valor - a.valor);
    });

    // Build grupos data
    const grupos = Object.entries(GRUPO_CONFIG).map(([key, cfg]) => {
      const valor = gastosPorGrupo[key] || 0;
      const percentual = baseRenda > 0 ? (valor / baseRenda) * 100 : 0;
      const idealValor = (cfg.ideal / 100) * baseRenda;
      const diferenca = valor - idealValor;
      
      return {
        nome: key,
        label: cfg.label,
        valor,
        percentual,
        ideal: cfg.ideal,
        idealValor,
        diferenca,
        color: cfg.color,
        icon: cfg.icon,
        description: cfg.description,
      };
    });

    // Generate suggestions
    const sugestoes: string[] = [];
    
    grupos.forEach((g) => {
      if (g.nome === 'poupanca') {
        if (g.percentual < g.ideal) {
          sugestoes.push(`Aumente sua poupança! Você está destinando apenas ${g.percentual.toFixed(0)}% da renda. O ideal são ${g.ideal}%.`);
        } else {
          sugestoes.push(`Parabéns! Você está poupando ${g.percentual.toFixed(0)}% da renda, acima do ideal de ${g.ideal}%.`);
        }
      } else {
        if (g.percentual > g.ideal + 10) {
          sugestoes.push(`Atenção: ${g.label} está em ${g.percentual.toFixed(0)}%, bem acima do ideal de ${g.ideal}%. Revise suas categorias.`);
        } else if (g.percentual > g.ideal) {
          sugestoes.push(`${g.label} está ${(g.percentual - g.ideal).toFixed(0)}% acima do ideal. Pequenos ajustes podem ajudar.`);
        }
      }
    });

    return { grupos, baseRenda, categoriasPorGrupo, sugestoes };
  }, [lancamentos, totalReceitas, config]);

  const pieData = useMemo(() => {
    return grupos.filter(g => g.valor > 0).map(g => ({
      name: g.label,
      value: g.valor,
      color: g.color,
    }));
  }, [grupos]);

  const barData = useMemo(() => {
    return grupos.map(g => ({
      name: g.label,
      Real: g.percentual,
      Ideal: g.ideal,
      color: g.color,
    }));
  }, [grupos]);

  const semClassificacao = lancamentos.filter(l => l.tipo === 'despesa' && !l.categorias?.grupo_50_30_20).reduce((sum,l)=>sum+Number(l.valor),0);
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getStatus = (percentual: number, ideal: number, isPoupanca: boolean) => {
    if (isPoupanca) {
      if (percentual >= ideal) return { type: 'success', label: 'No alvo' };
      if (percentual >= ideal - 5) return { type: 'warning', label: 'Quase lá' };
      return { type: 'danger', label: 'Abaixo' };
    } else {
      if (percentual <= ideal) return { type: 'success', label: 'No alvo' };
      if (percentual <= ideal + 10) return { type: 'warning', label: 'Atenção' };
      return { type: 'danger', label: 'Acima' };
    }
  };

  if (baseRenda === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            📊 Análise 50-30-20
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            Cadastre receitas para ver a análise do método 50-30-20
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {semClassificacao > 0 && <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">Despesas sem classificação: {formatCurrency(semClassificacao)}. Classifique as categorias para completar a análise 50-30-20.</p>}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            📊 Análise 50-30-20
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Base de cálculo: {formatCurrency(baseRenda)} 
            {config?.usar_renda_fixa ? ' (renda fixa configurada)' : ' (receitas do mês)'}
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Pie Chart */}
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData.length > 0 ? pieData : [{ name: 'Sem dados', value: 1, color: 'hsl(var(--muted))' }]}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => pieData.length > 0 ? `${name} ${(percent * 100).toFixed(0)}%` : ''}
                  >
                    {(pieData.length > 0 ? pieData : [{ color: 'hsl(var(--muted))' }]).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Bar Chart - Real vs Ideal */}
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" domain={[0, 100]} unit="%" className="text-xs fill-muted-foreground" />
                  <YAxis type="category" dataKey="name" width={100} className="text-xs fill-muted-foreground" />
                  <Tooltip 
                    formatter={(value: number) => `${value.toFixed(1)}%`}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="Real" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="Ideal" fill="hsl(var(--muted-foreground))" opacity={0.4} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed breakdown by group */}
      <div className="grid gap-4 md:grid-cols-3">
        {grupos.map((grupo) => {
          const status = getStatus(grupo.percentual, grupo.ideal, grupo.nome === 'poupanca');
          return (
            <Card key={grupo.nome}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div 
                      className="flex h-8 w-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: `${grupo.color}20` }}
                    >
                      <span style={{ color: grupo.color }}>{grupo.icon}</span>
                    </div>
                    {grupo.label}
                  </CardTitle>
                  <Badge 
                    variant={status.type === 'success' ? 'default' : status.type === 'warning' ? 'secondary' : 'destructive'}
                    className="text-xs"
                  >
                    {status.label}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{grupo.description}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-2xl font-bold" style={{ color: grupo.color }}>
                      {grupo.percentual.toFixed(0)}%
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Ideal: {grupo.ideal}%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(grupo.valor)}</p>
                    <p className="text-xs text-muted-foreground">
                      {grupo.diferenca >= 0 ? '+' : ''}{formatCurrency(grupo.diferenca)}
                    </p>
                  </div>
                </div>

                {/* Categories in this group */}
                {categoriasPorGrupo[grupo.nome]?.length > 0 && (
                  <div className="pt-2 border-t border-border">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Por categoria:</p>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {categoriasPorGrupo[grupo.nome].slice(0, 5).map((cat, i) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-muted-foreground truncate flex-1">{cat.nome}</span>
                          <span className="font-medium ml-2">{formatCurrency(cat.valor)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Suggestions */}
      {sugestoes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-500" />
              Sugestões
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {sugestoes.map((sugestao, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-muted-foreground">•</span>
                  <span>{sugestao}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
