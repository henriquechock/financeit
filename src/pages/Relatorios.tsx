import { fetchAllPages, localDate } from "@/lib/pagination";
import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Repeat, ArrowLeftRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet,
  Calendar,
  Loader2,
  FileText
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Metodo503020Relatorio } from '@/components/Metodo503020Relatorio';


interface Lancamento {
  id: string;
  tipo: string;
  valor: number;
  data: string;
  descricao: string | null;
  categoria_id: string | null;
  metodo_pagamento: string | null;
  grupo_recorrente_id: string | null;
  categorias: { nome: string; grupo_50_30_20?: string | null } | null;
  cartoes_credito: { nome: string; cor: string | null } | null;
}

const METODO_LABELS: Record<string, string> = {
  pix: 'PIX',
  debito: 'Débito',
  credito: 'Crédito',
  dinheiro: 'Dinheiro',
};

const MONTHS = [
  { value: '1', label: 'Janeiro' },
  { value: '2', label: 'Fevereiro' },
  { value: '3', label: 'Março' },
  { value: '4', label: 'Abril' },
  { value: '5', label: 'Maio' },
  { value: '6', label: 'Junho' },
  { value: '7', label: 'Julho' },
  { value: '8', label: 'Agosto' },
  { value: '9', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => ({
  value: String(currentYear - i),
  label: String(currentYear - i),
}));

export default function Relatorios() {
  const { user } = useAuth();
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1));
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<{ renda_mensal_fixa: number; usar_renda_fixa: boolean } | null>(null);
  const [detalhe, setDetalhe] = useState<{ nome: string; tipo: string } | null>(null);

  useEffect(() => {
    if (user) {
      fetchLancamentos();
      fetchConfig();
    }
  }, [user, selectedMonth, selectedYear]);

  useEffect(() => {
    const refresh = () => { if (user) void fetchLancamentos(); };
    window.addEventListener('financeit:refresh', refresh);
    return () => window.removeEventListener('financeit:refresh', refresh);
  }, [user, selectedMonth, selectedYear]);

  const fetchLancamentos = async () => {
    setLoading(true);
    const startDate = new Date(parseInt(selectedYear), parseInt(selectedMonth) - 1, 1);
    const endDate = new Date(parseInt(selectedYear), parseInt(selectedMonth), 0);

    const { data, error } = await fetchAllPages((from, to) => supabase
      .from('lancamentos')
      .select('*, categorias(nome, grupo_50_30_20), cartoes_credito(nome, cor)')
      .eq('usuario_id', user?.id)
      .gte('data', localDate(startDate))
      .lte('data', localDate(endDate))
      .order('data', { ascending: false }).order('id').range(from, to));

    if (!error && data) {
      setLancamentos(data as Lancamento[]);
    }
    setLoading(false);
  };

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

  const dreData = useMemo(() => {
    // Agrupar receitas por categoria
    const receitasPorCategoria: Record<string, number> = {};
    const despesasPorCategoria: Record<string, number> = {};
    let totalReceitas = 0;
    let totalDespesas = 0;

    lancamentos.forEach((l) => {
      const catName = l.categorias?.nome || 'Sem categoria';
      const valor = Number(l.valor);
      
      if (l.tipo === 'receita') {
        receitasPorCategoria[catName] = (receitasPorCategoria[catName] || 0) + valor;
        totalReceitas += valor;
      } else {
        despesasPorCategoria[catName] = (despesasPorCategoria[catName] || 0) + valor;
        totalDespesas += valor;
      }
    });

    const resultado = totalReceitas - totalDespesas;

    return {
      receitas: Object.entries(receitasPorCategoria).map(([nome, valor]) => ({ nome, valor })),
      despesas: Object.entries(despesasPorCategoria).map(([nome, valor]) => ({ nome, valor })),
      totalReceitas,
      totalDespesas,
      resultado,
    };
  }, [lancamentos]);


  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const selectedMonthLabel = MONTHS.find((m) => m.value === selectedMonth)?.label;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              DRE - Demonstrativo de Resultados
            </h1>
            <p className="text-muted-foreground mt-1">
              Análise detalhada de receitas e despesas
            </p>
          </div>
          <div className="flex gap-3">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-36 bg-card">
                <Calendar className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {MONTHS.map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-28 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {YEARS.map((year) => (
                  <SelectItem key={year.value} value={year.value}>
                    {year.label}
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
        ) : (
          <>
            {/* DRE Report Card */}
            <Card className="overflow-hidden">
              <CardHeader className="bg-muted/50 border-b">
                <CardTitle className="font-display flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  DRE - {selectedMonthLabel} de {selectedYear}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {/* Receitas Section */}
                <div className="border-b">
                  <div className="bg-income/5 px-4 sm:px-6 py-3 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-income" />
                    <span className="font-semibold text-income">RECEITAS</span>
                  </div>
                  {dreData.receitas.length > 0 ? (
                    <div className="divide-y divide-border/50">
                      {dreData.receitas.map((item, index) => (
                        <div
                          key={index}
                          className="px-4 sm:px-6 py-3 flex justify-between items-center hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => setDetalhe({ nome: item.nome, tipo: 'receita' })}
                        >
                          <span className="text-foreground pl-4">{item.nome}</span>
                          <span className="font-medium text-income">{formatCurrency(item.valor)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="px-6 py-4 text-muted-foreground text-center">
                      Nenhuma receita no período
                    </div>
                  )}
                  <div className="bg-income/10 px-4 sm:px-6 py-3 flex justify-between items-center font-semibold">
                    <span className="text-income">TOTAL RECEITAS</span>
                    <span className="text-income text-lg">{formatCurrency(dreData.totalReceitas)}</span>
                  </div>
                </div>

                {/* Despesas Section */}
                <div className="border-b">
                  <div className="bg-expense/5 px-4 sm:px-6 py-3 flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-expense" />
                    <span className="font-semibold text-expense">DESPESAS</span>
                  </div>
                  {dreData.despesas.length > 0 ? (
                    <div className="divide-y divide-border/50">
                      {dreData.despesas.map((item, index) => (
                        <div
                          key={index}
                          className="px-4 sm:px-6 py-3 flex justify-between items-center hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => setDetalhe({ nome: item.nome, tipo: 'despesa' })}
                        >
                          <span className="text-foreground pl-4">{item.nome}</span>
                          <span className="font-medium text-expense">({formatCurrency(item.valor)})</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="px-6 py-4 text-muted-foreground text-center">
                      Nenhuma despesa no período
                    </div>
                  )}
                  <div className="bg-expense/10 px-4 sm:px-6 py-3 flex justify-between items-center font-semibold">
                    <span className="text-expense">TOTAL DESPESAS</span>
                    <span className="text-expense text-lg">({formatCurrency(dreData.totalDespesas)})</span>
                  </div>
                </div>

                {/* Resultado Final */}
                <div className={`px-4 sm:px-6 py-5 flex justify-between items-center ${
                  dreData.resultado >= 0 ? 'bg-income/20' : 'bg-expense/20'
                }`}>
                  <div className="flex items-center gap-2">
                    <Wallet className={`h-6 w-6 ${dreData.resultado >= 0 ? 'text-income' : 'text-expense'}`} />
                    <span className="font-bold text-lg">RESULTADO DO PERÍODO</span>
                  </div>
                  <span className={`font-bold text-xl sm:text-2xl ${
                    dreData.resultado >= 0 ? 'text-income' : 'text-expense'
                  }`}>
                    {formatCurrency(dreData.resultado)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="stat-card stat-card-income">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Receitas</p>
                      <p className="text-xl sm:text-2xl font-bold text-income mt-1">
                        {formatCurrency(dreData.totalReceitas)}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-income/10">
                      <TrendingUp className="h-5 w-5 text-income" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="stat-card stat-card-expense">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Despesas</p>
                      <p className="text-xl sm:text-2xl font-bold text-expense mt-1">
                        {formatCurrency(dreData.totalDespesas)}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-expense/10">
                      <TrendingDown className="h-5 w-5 text-expense" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="stat-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Resultado</p>
                      <p className={`text-xl sm:text-2xl font-bold mt-1 ${
                        dreData.resultado >= 0 ? 'text-income' : 'text-expense'
                      }`}>
                        {formatCurrency(dreData.resultado)}
                      </p>
                    </div>
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      dreData.resultado >= 0 ? 'bg-income/10' : 'bg-expense/10'
                    }`}>
                      <Wallet className={`h-5 w-5 ${dreData.resultado >= 0 ? 'text-income' : 'text-expense'}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Seção 50-30-20 */}
            <div className="mt-8">
              <Metodo503020Relatorio 
                lancamentos={lancamentos}
                totalReceitas={dreData.totalReceitas}
                config={config}
              />
            </div>
          </>
        )}

        {/* Detalhe da categoria */}
        <Dialog open={!!detalhe} onOpenChange={(open) => !open && setDetalhe(null)}>
          <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ArrowLeftRight className={`h-5 w-5 ${detalhe?.tipo === 'receita' ? 'text-income' : 'text-expense'}`} />
                {detalhe?.tipo === 'receita' ? 'Receitas' : 'Despesas'} — {detalhe?.nome}
              </DialogTitle>
            </DialogHeader>
            <div className="text-xs text-muted-foreground">
              Origem dos lançamentos em {selectedMonthLabel} de {selectedYear}
            </div>
            <div className="flex-1 overflow-y-auto -mx-6 px-6">
              {(() => {
                const itens = lancamentos.filter((l) =>
                  (l.categorias?.nome || 'Sem categoria') === detalhe?.nome &&
                  (detalhe.tipo === 'receita' ? l.tipo === 'receita' : l.tipo !== 'receita')
                );
                if (itens.length === 0) {
                  return (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      Nenhum lançamento encontrado.
                    </p>
                  );
                }
                const total = itens.reduce((sum, l) => sum + Number(l.valor), 0);
                return (
                  <div className="divide-y divide-border">
                    {itens.map((l) => {
                      const metodo = l.metodo_pagamento ? METODO_LABELS[l.metodo_pagamento] || l.metodo_pagamento : null;
                      return (
                        <div key={l.id} className="py-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">
                                {l.descricao || l.categorias?.nome || 'Sem descrição'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(`${l.data}T12:00:00`), "dd/MM/yyyy", { locale: ptBR })}
                              </p>
                            </div>
                            <span className={`text-sm font-semibold shrink-0 ${detalhe.tipo === 'receita' ? 'text-income' : 'text-expense'}`}>
                              {formatCurrency(Number(l.valor))}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            {metodo && (
                              <Badge variant="secondary" className="text-xs gap-1">
                                {l.metodo_pagamento === 'credito' && l.cartoes_credito ? (
                                  <>
                                    <CreditCard className="h-3 w-3" style={{ color: l.cartoes_credito.cor || undefined }} />
                                    {l.cartoes_credito.nome}
                                  </>
                                ) : (
                                  metodo
                                )}
                              </Badge>
                            )}
                            {l.metodo_pagamento === 'credito' && l.cartoes_credito && (
                              <Badge variant="outline" className="text-xs">Crédito</Badge>
                            )}
                            {l.grupo_recorrente_id && (
                              <Badge variant="outline" className="text-xs gap-1">
                                <Repeat className="h-3 w-3" />
                                Recorrente
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div className="py-3 flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Total</span>
                      <span className={`text-lg font-bold ${detalhe.tipo === 'receita' ? 'text-income' : 'text-expense'}`}>
                        {detalhe.tipo === 'receita' ? '' : '('}{formatCurrency(total)}{detalhe.tipo === 'receita' ? '' : ')'}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
