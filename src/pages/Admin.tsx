import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Users, Receipt, TrendingUp, TrendingDown, Activity, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Stats {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalLancamentos: number;
  totalReceitas: number;
  totalDespesas: number;
}

interface UserActivity {
  nome: string;
  lancamentos: number;
}

export default function Admin() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    activeUsers: 0,
    blockedUsers: 0,
    totalLancamentos: 0,
    totalReceitas: 0,
    totalDespesas: 0,
  });
  const [userActivity, setUserActivity] = useState<UserActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);

    // Fetch user stats
    const { data: users, error: usersError } = await supabase
      .from('profiles')
      .select('id, nome, status');

    if (!usersError && users) {
      const activeUsers = users.filter((u) => u.status === 'ativo').length;
      const blockedUsers = users.filter((u) => u.status === 'bloqueado').length;

      setStats((prev) => ({
        ...prev,
        totalUsers: users.length,
        activeUsers,
        blockedUsers,
      }));

      // Fetch lancamentos per user
      const { data: lancamentos, error: lancError } = await supabase
        .from('lancamentos')
        .select('usuario_id, tipo, valor');

      if (!lancError && lancamentos) {
        const totalReceitas = lancamentos
          .filter((l) => l.tipo === 'receita')
          .reduce((acc, l) => acc + Number(l.valor), 0);
        const totalDespesas = lancamentos
          .filter((l) => l.tipo === 'despesa')
          .reduce((acc, l) => acc + Number(l.valor), 0);

        setStats((prev) => ({
          ...prev,
          totalLancamentos: lancamentos.length,
          totalReceitas,
          totalDespesas,
        }));

        // Calculate user activity
        const activityMap: Record<string, number> = {};
        lancamentos.forEach((l) => {
          activityMap[l.usuario_id] = (activityMap[l.usuario_id] || 0) + 1;
        });

        const activity = users
          .map((u) => ({
            nome: u.nome,
            lancamentos: activityMap[u.id] || 0,
          }))
          .sort((a, b) => b.lancamentos - a.lancamentos)
          .slice(0, 10);

        setUserActivity(activity);
      }
    }

    setLoading(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  if (loading) {
    return (
      <AppLayout requireAdmin>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Painel Administrativo</h1>
          <p className="text-muted-foreground mt-1">
            Visão geral do sistema
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Card className="stat-card animate-slide-up">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Usuários</p>
                  <p className="text-2xl font-bold">{stats.totalUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card animate-slide-up" style={{ animationDelay: '0.05s' }}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-income/10">
                  <Activity className="h-5 w-5 text-income" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Usuários Ativos</p>
                  <p className="text-2xl font-bold text-income">{stats.activeUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-expense/10">
                  <Users className="h-5 w-5 text-expense" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Bloqueados</p>
                  <p className="text-2xl font-bold text-expense">{stats.blockedUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card animate-slide-up" style={{ animationDelay: '0.15s' }}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Receipt className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Lançamentos</p>
                  <p className="text-2xl font-bold">{stats.totalLancamentos}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-income/10">
                  <TrendingUp className="h-5 w-5 text-income" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Receitas</p>
                  <p className="text-lg font-bold text-income">{formatCurrency(stats.totalReceitas)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card animate-slide-up" style={{ animationDelay: '0.25s' }}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-expense/10">
                  <TrendingDown className="h-5 w-5 text-expense" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Despesas</p>
                  <p className="text-lg font-bold text-expense">{formatCurrency(stats.totalDespesas)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* User Activity Chart */}
        <Card className="animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <CardHeader>
            <CardTitle className="font-display">Atividade por Usuário</CardTitle>
          </CardHeader>
          <CardContent>
            {userActivity.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={userActivity} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" className="text-xs fill-muted-foreground" />
                  <YAxis 
                    dataKey="nome" 
                    type="category" 
                    width={120} 
                    className="text-xs fill-muted-foreground"
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar 
                    dataKey="lancamentos" 
                    name="Lançamentos" 
                    fill="hsl(220, 70%, 50%)" 
                    radius={[0, 4, 4, 0]} 
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                Nenhuma atividade registrada
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
