import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Target, TrendingUp, TrendingDown, Wallet, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface Projecao {
  id: string;
  categoria_id: string;
  mes: number;
  ano: number;
  valor_projetado: number;
}

interface Categoria {
  id: string;
  nome: string;
  tipo: string;
}

interface Lancamento {
  categoria_id: string | null;
  valor: number;
  tipo: string;
}

interface OrcamentoItem {
  categoriaId: string;
  categoriaNome: string;
  tipo: string;
  orcado: number;
  gasto: number;
  diferenca: number;
  percentual: number;
}

const meses = [
  { value: 1, label: 'Janeiro' },
  { value: 2, label: 'Fevereiro' },
  { value: 3, label: 'Março' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Maio' },
  { value: 6, label: 'Junho' },
  { value: 7, label: 'Julho' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Setembro' },
  { value: 10, label: 'Outubro' },
  { value: 11, label: 'Novembro' },
  { value: 12, label: 'Dezembro' },
];

export default function Orcamento() {
  const { user } = useAuth();
  const currentDate = new Date();
  const [mes, setMes] = useState<number>(currentDate.getMonth() + 1);
  const [ano, setAno] = useState<number>(currentDate.getFullYear());
  const [projecoes, setProjecoes] = useState<Projecao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [loading, setLoading] = useState(true);

  const anos = Array.from({ length: 5 }, (_, i) => currentDate.getFullYear() - 2 + i);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, mes, ano]);

  const fetchData = async () => {
    setLoading(true);
    
    // Buscar projeções do mês/ano selecionado
    const [projecoesRes, categoriasRes, lancamentosRes] = await Promise.all([
      supabase
        .from('projecoes')
        .select('*')
        .eq('usuario_id', user?.id)
        .eq('mes', mes)
        .eq('ano', ano),
      supabase
        .from('categorias')
        .select('*')
        .eq('usuario_id', user?.id),
      supabase
        .from('lancamentos')
        .select('categoria_id, valor, tipo')
        .eq('usuario_id', user?.id)
        .gte('data', `${ano}-${String(mes).padStart(2, '0')}-01`)
        .lt('data', mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, '0')}-01`)
    ]);

    if (projecoesRes.data) setProjecoes(projecoesRes.data);
    if (categoriasRes.data) setCategorias(categoriasRes.data);
    if (lancamentosRes.data) setLancamentos(lancamentosRes.data);

    setLoading(false);
  };

  // Calcular dados do orçamento
  const orcamentoData = useMemo(() => {
    const items: OrcamentoItem[] = [];

    projecoes.forEach((proj) => {
      const categoria = categorias.find((c) => c.id === proj.categoria_id);
      if (!categoria) return;

      const gastosCategoria = lancamentos
        .filter((l) => l.categoria_id === proj.categoria_id)
        .reduce((sum, l) => sum + Number(l.valor), 0);

      const diferenca = proj.valor_projetado - gastosCategoria;
      const percentual = proj.valor_projetado > 0 
        ? (gastosCategoria / proj.valor_projetado) * 100 
        : 0;

      items.push({
        categoriaId: proj.categoria_id,
        categoriaNome: categoria.nome,
        tipo: categoria.tipo,
        orcado: proj.valor_projetado,
        gasto: gastosCategoria,
        diferenca,
        percentual,
      });
    });

    return items;
  }, [projecoes, categorias, lancamentos]);

  // Totais
  const totais = useMemo(() => {
    const totalOrcado = orcamentoData.reduce((sum, item) => sum + item.orcado, 0);
    const totalGasto = orcamentoData.reduce((sum, item) => sum + item.gasto, 0);
    const saldo = totalOrcado - totalGasto;
    const percentualGeral = totalOrcado > 0 ? (totalGasto / totalOrcado) * 100 : 0;

    return { totalOrcado, totalGasto, saldo, percentualGeral };
  }, [orcamentoData]);

  const getStatusColor = (percentual: number) => {
    if (percentual >= 100) return 'text-expense';
    if (percentual >= 80) return 'text-yellow-500';
    return 'text-income';
  };

  const getProgressColor = (percentual: number) => {
    if (percentual >= 100) return 'bg-expense';
    if (percentual >= 80) return 'bg-yellow-500';
    return 'bg-income';
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const despesasOrcamento = orcamentoData.filter((item) => item.tipo === 'despesa');
  const receitasOrcamento = orcamentoData.filter((item) => item.tipo === 'receita');

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Orçamento</h1>
            <p className="text-muted-foreground mt-1">
              Compare o planejado vs realizado por categoria
            </p>
          </div>
          <div className="flex gap-2">
            <Select value={mes.toString()} onValueChange={(v) => setMes(parseInt(v))}>
              <SelectTrigger className="w-[140px] bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {meses.map((m) => (
                  <SelectItem key={m.value} value={m.value.toString()}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={ano.toString()} onValueChange={(v) => setAno(parseInt(v))}>
              <SelectTrigger className="w-[100px] bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {anos.map((a) => (
                  <SelectItem key={a} value={a.toString()}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : orcamentoData.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Target className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                Nenhum orçamento definido
              </h3>
              <p className="text-muted-foreground text-center max-w-md">
                Vá em Categorias e defina orçamentos para cada categoria clicando no ícone de alvo.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Cards Resumo */}
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Orçado
                  </CardTitle>
                  <Target className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-foreground">
                    {formatCurrency(totais.totalOrcado)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Gasto
                  </CardTitle>
                  <TrendingDown className="h-4 w-4 text-expense" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-expense">
                    {formatCurrency(totais.totalGasto)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Saldo Disponível
                  </CardTitle>
                  <Wallet className="h-4 w-4 text-income" />
                </CardHeader>
                <CardContent>
                  <div className={cn('text-2xl font-bold', totais.saldo >= 0 ? 'text-income' : 'text-expense')}>
                    {formatCurrency(totais.saldo)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    % Utilizado
                  </CardTitle>
                  {totais.percentualGeral >= 100 ? (
                    <AlertTriangle className="h-4 w-4 text-expense" />
                  ) : (
                    <CheckCircle className={cn('h-4 w-4', getStatusColor(totais.percentualGeral))} />
                  )}
                </CardHeader>
                <CardContent>
                  <div className={cn('text-2xl font-bold', getStatusColor(totais.percentualGeral))}>
                    {totais.percentualGeral.toFixed(1)}%
                  </div>
                  <Progress 
                    value={Math.min(totais.percentualGeral, 100)} 
                    className="mt-2 h-2"
                  />
                </CardContent>
              </Card>
            </div>

            {/* Tabela de Despesas */}
            {despesasOrcamento.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2 text-expense">
                    <TrendingDown className="h-5 w-5" />
                    Orçamento de Despesas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {despesasOrcamento.map((item) => (
                      <div key={item.categoriaId} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">{item.categoriaNome}</span>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-muted-foreground">
                              {formatCurrency(item.gasto)} / {formatCurrency(item.orcado)}
                            </span>
                            <span className={cn('font-semibold min-w-[60px] text-right', getStatusColor(item.percentual))}>
                              {item.percentual.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              'h-full transition-all duration-500',
                              getProgressColor(item.percentual)
                            )}
                            style={{ width: `${Math.min(item.percentual, 100)}%` }}
                          />
                          {item.percentual > 100 && (
                            <div
                              className="absolute top-0 h-full bg-expense/50 animate-pulse"
                              style={{ 
                                left: '100%',
                                width: `${Math.min(item.percentual - 100, 50)}%`
                              }}
                            />
                          )}
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>
                            {item.diferenca >= 0 
                              ? `Sobra: ${formatCurrency(item.diferenca)}`
                              : `Estourou: ${formatCurrency(Math.abs(item.diferenca))}`
                            }
                          </span>
                          {item.percentual >= 100 && (
                            <span className="text-expense flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Orçamento estourado
                            </span>
                          )}
                          {item.percentual >= 80 && item.percentual < 100 && (
                            <span className="text-yellow-500 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Atenção
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Tabela de Receitas */}
            {receitasOrcamento.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2 text-income">
                    <TrendingUp className="h-5 w-5" />
                    Orçamento de Receitas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {receitasOrcamento.map((item) => (
                      <div key={item.categoriaId} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">{item.categoriaNome}</span>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-muted-foreground">
                              {formatCurrency(item.gasto)} / {formatCurrency(item.orcado)}
                            </span>
                            <span className={cn('font-semibold min-w-[60px] text-right', 
                              item.percentual >= 100 ? 'text-income' : 'text-yellow-500'
                            )}>
                              {item.percentual.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              'h-full transition-all duration-500',
                              item.percentual >= 100 ? 'bg-income' : 'bg-yellow-500'
                            )}
                            style={{ width: `${Math.min(item.percentual, 100)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>
                            {item.diferenca <= 0 
                              ? `Acima da meta: ${formatCurrency(Math.abs(item.diferenca))}`
                              : `Falta: ${formatCurrency(item.diferenca)}`
                            }
                          </span>
                          {item.percentual >= 100 && (
                            <span className="text-income flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Meta atingida
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
