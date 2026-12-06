import { fetchAllPages, localDate } from "@/lib/pagination";
import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight,
  Calendar,
  Repeat,
  Activity
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Metodo503020Card } from '@/components/Metodo503020Card';
import { OrcamentoCard } from '@/components/OrcamentoCard';
import { CartaoCreditoCard } from '@/components/CartaoCreditoCard';
import { parseLocalDate } from '@/lib/utils';

interface Lancamento {
  id: string;
  tipo: string;
  valor: number;
  data: string;
  descricao: string | null;
  categoria_id: string | null;
  categorias: { nome: string; natureza: string; grupo_50_30_20?: string | null } | null;
}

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

const COLORS = ['hsl(220, 70%, 50%)', 'hsl(145, 65%, 42%)', 'hsl(0, 75%, 55%)', 'hsl(38, 92%, 50%)', 'hsl(280, 65%, 60%)'];

export default function Dashboard() {
  const { user } = useAuth();
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1));
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchLancamentos();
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
      .select('*, categorias(nome, natureza, grupo_50_30_20)')
      .eq('usuario_id', user?.id)
      .gte('data', localDate(startDate))
      .lte('data', localDate(endDate))
      .order('data', { ascending: false }).order('id').range(from, to));

    if (!error && data) {
      setLancamentos(data as Lancamento[]);
    }
    setLoading(false);
  };

  const stats = useMemo(() => {
    const receitas = lancamentos
      .filter((l) => l.tipo === 'receita')
      .reduce((acc, l) => acc + Number(l.valor), 0);
    const despesas = lancamentos
      .filter((l) => l.tipo === 'despesa')
      .reduce((acc, l) => acc + Number(l.valor), 0);
    const saldo = receitas - despesas;

    // Despesas fixas vs variáveis
    const despesasFixas = lancamentos
      .filter((l) => l.tipo === 'despesa' && l.categorias?.natureza === 'fixa')
      .reduce((acc, l) => acc + Number(l.valor), 0);
    const despesasVariaveis = lancamentos
      .filter((l) => l.tipo === 'despesa' && l.categorias?.natureza !== 'fixa')
      .reduce((acc, l) => acc + Number(l.valor), 0);

    // Gastos de hoje para o cartão de crédito
    const hoje = localDate(new Date());
    const gastosHoje = lancamentos
      .filter((l) => l.tipo === 'despesa' && l.data === hoje)
      .reduce((acc, l) => acc + Number(l.valor), 0);

    return { receitas, despesas, saldo, despesasFixas, despesasVariaveis, gastosHoje };
  }, [lancamentos]);

  const chartData = useMemo(() => {
    const byCategory: Record<string, { receita: number; despesa: number }> = {};
    
    lancamentos.forEach((l) => {
      const catName = l.categorias?.nome || 'Sem categoria';
      if (!byCategory[catName]) {
        byCategory[catName] = { receita: 0, despesa: 0 };
      }
      if (l.tipo === 'receita') {
        byCategory[catName].receita += Number(l.valor);
      } else {
        byCategory[catName].despesa += Number(l.valor);
      }
    });

    return Object.entries(byCategory).map(([name, values]) => ({
      name,
      receita: values.receita,
      despesa: values.despesa,
    }));
  }, [lancamentos]);

  const pieData = useMemo(() => {
    const byType = [
      { name: 'Receitas', value: stats.receitas, color: 'hsl(145, 65%, 42%)' },
      { name: 'Despesas', value: stats.despesas, color: 'hsl(0, 75%, 55%)' },
    ].filter(d => d.value > 0);
    return byType;
  }, [stats]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Visão geral das suas finanças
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

        {/* Stats Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="stat-card stat-card-income animate-slide-up">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Receitas</p>
                  <p className="text-xl sm:text-2xl font-bold text-income mt-1">
                    {formatCurrency(stats.receitas)}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-income/10">
                  <TrendingUp className="h-6 w-6 text-income" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card stat-card-expense animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Despesas</p>
                  <p className="text-xl sm:text-2xl font-bold text-expense mt-1">
                    {formatCurrency(stats.despesas)}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-expense/10">
                  <TrendingDown className="h-6 w-6 text-expense" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Saldo</p>
                  <p className={`text-xl sm:text-2xl font-bold mt-1 ${stats.saldo >= 0 ? 'text-income' : 'text-expense'}`}>
                    {formatCurrency(stats.saldo)}
                  </p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-full ${stats.saldo >= 0 ? 'bg-income/10' : 'bg-expense/10'}`}>
                  <Wallet className={`h-6 w-6 ${stats.saldo >= 0 ? 'text-income' : 'text-expense'}`} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card Fixas vs Variáveis */}
          <Card className="stat-card animate-slide-up" style={{ animationDelay: '0.25s' }}>
            <CardContent className="p-6">
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Despesas por Natureza</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                      <Repeat className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-sm text-muted-foreground">Fixas</span>
                  </div>
                  <span className="font-semibold text-foreground">{formatCurrency(stats.despesasFixas)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                      <Activity className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <span className="text-sm text-muted-foreground">Variáveis</span>
                  </div>
                  <span className="font-semibold text-foreground">{formatCurrency(stats.despesasVariaveis)}</span>
                </div>
                {stats.despesas > 0 && (
                  <div className="pt-2 border-t border-border">
                    <div className="flex h-2 rounded-full overflow-hidden bg-muted">
                      <div 
                        className="bg-primary transition-all duration-500" 
                        style={{ width: `${(stats.despesasFixas / stats.despesas) * 100}%` }}
                      />
                      <div 
                        className="bg-muted-foreground/30 transition-all duration-500" 
                        style={{ width: `${(stats.despesasVariaveis / stats.despesas) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{((stats.despesasFixas / stats.despesas) * 100).toFixed(0)}% fixas</span>
                      <span>{((stats.despesasVariaveis / stats.despesas) * 100).toFixed(0)}% variáveis</span>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cards 50-30-20, Orçamento e Cartão de Crédito */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Metodo503020Card 
            month={selectedMonth} 
            year={selectedYear} 
            lancamentos={lancamentos}
          />
          <OrcamentoCard 
            month={selectedMonth} 
            year={selectedYear} 
            lancamentos={lancamentos}
          />
          <CartaoCreditoCard gastosHoje={stats.gastosHoje} />
        </div>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <CardHeader>
              <CardTitle className="font-display">Por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-xs fill-muted-foreground" />
                    <YAxis className="text-xs fill-muted-foreground" />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Bar dataKey="receita" name="Receita" fill="hsl(145, 65%, 42%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="despesa" name="Despesa" fill="hsl(0, 75%, 55%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                  Nenhum lançamento encontrado
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="animate-slide-up" style={{ animationDelay: '0.4s' }}>
            <CardHeader>
              <CardTitle className="font-display">Distribuição</CardTitle>
            </CardHeader>
            <CardContent>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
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
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                  Nenhum lançamento encontrado
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card className="animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <CardHeader>
            <CardTitle className="font-display">Últimos Lançamentos</CardTitle>
          </CardHeader>
          <CardContent>
            {lancamentos.length > 0 ? (
              <div className="space-y-4">
                {lancamentos.slice(0, 10).map((lancamento) => (
                  <div
                    key={lancamento.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                        lancamento.tipo === 'receita' ? 'bg-income/10' : 'bg-expense/10'
                      }`}>
                        {lancamento.tipo === 'receita' ? (
                          <ArrowUpRight className="h-5 w-5 text-income" />
                        ) : (
                          <ArrowDownRight className="h-5 w-5 text-expense" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">
                          {lancamento.categorias?.nome || 'Sem categoria'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {lancamento.descricao || format(parseLocalDate(lancamento.data), "dd 'de' MMMM", { locale: ptBR })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${
                        lancamento.tipo === 'receita' ? 'text-income' : 'text-expense'
                      }`}>
                        {lancamento.tipo === 'receita' ? '+' : '-'} {formatCurrency(Number(lancamento.valor))}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseLocalDate(lancamento.data), 'dd/MM/yyyy')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-32 items-center justify-center text-muted-foreground">
                Nenhum lançamento encontrado para este período
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
