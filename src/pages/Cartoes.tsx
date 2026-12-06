import { fetchAllPages, localDate } from "@/lib/pagination";
import { closingDate, invoicePeriod, cardTotals } from "@/lib/cardFinance";
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { 
  CreditCard, 
  Plus, 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2,
  Calendar,
  Pencil,
  Trash2,
  MoreVertical,
  Wallet
} from 'lucide-react';
import { format, differenceInDays, addMonths, setDate } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CartaoCreditoDialog } from '@/components/CartaoCreditoDialog';
import { CartaoGastosDialog } from '@/components/CartaoGastosDialog';
import { PagarFaturaDialog } from '@/components/PagarFaturaDialog';

import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface CartaoCredito {
  id: string;
  nome: string;
  limite_total: number;
  dia_fechamento: number;
  valor_gasto_fatura: number;
  cor: string | null;
  ativo: boolean;
  criado_em: string;
  saldo_inicial?: number | null;
  limite_comprometido?: number;
  gastos_periodo?: number;
  pago_periodo?: number;
}

export default function Cartoes() {
  const { user } = useAuth();
  const [cartoes, setCartoes] = useState<CartaoCredito[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCartao, setSelectedCartao] = useState<CartaoCredito | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [cartaoToDelete, setCartaoToDelete] = useState<CartaoCredito | null>(null);
  const [gastosDialogOpen, setGastosDialogOpen] = useState(false);
  const [cartaoGastos, setCartaoGastos] = useState<CartaoCredito | null>(null);
  const [pagarDialogOpen, setPagarDialogOpen] = useState(false);
  const [cartaoPagar, setCartaoPagar] = useState<CartaoCredito | null>(null);

  const handleCardClick = (cartao: CartaoCredito) => {
    setCartaoGastos(cartao);
    setGastosDialogOpen(true);
  };

  const handlePagarClick = (cartao: CartaoCredito) => {
    setCartaoPagar(cartao);
    setPagarDialogOpen(true);
  };

  useEffect(() => {
    if (user) {
      fetchCartoes();
    }
  }, [user]);

  useEffect(() => {
    const refresh = () => { if (user) void fetchCartoes(); };
    window.addEventListener('financeit:refresh', refresh);
    return () => window.removeEventListener('financeit:refresh', refresh);
  }, [user]);

  const fetchCartoes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('cartoes_credito')
      .select('*')
      .eq('usuario_id', user?.id)
      .order('criado_em', { ascending: true });

    try {
      if (error) throw error;
      const corrigidos = await Promise.all((data || []).map(async (cartao) => {
        const hoje = localDate(new Date());
        const { inicio, fim } = invoicePeriod(new Date(), cartao.dia_fechamento);
        const [lancs, pagos] = await Promise.all([
          fetchAllPages((from,to) => supabase.from('lancamentos').select('id,valor,data,descricao,grupo_recorrente_id').eq('usuario_id',user?.id).eq('cartao_id',cartao.id).eq('tipo','despesa').eq('metodo_pagamento','credito').order('id').range(from,to)),
          fetchAllPages((from,to) => supabase.from('pagamentos_cartao').select('id,valor,data').eq('usuario_id',user?.id).eq('cartao_id',cartao.id).lte('data',hoje).order('id').range(from,to))
        ]);
        if (lancs.error || pagos.error) throw lancs.error || pagos.error;
        const totals = cardTotals(lancs.data || [], pagos.data || [], hoje, fim, Number(cartao.saldo_inicial ?? 0));
        const gastos = (lancs.data || []).filter(l=>l.data>=inicio && l.data<=fim).reduce((sum,l)=>sum+Number(l.valor),0);
        const pago = (pagos.data || []).filter(p=>p.data>=inicio).reduce((sum,p)=>sum+Number(p.valor),0);
        return {...cartao, valor_gasto_fatura: totals.open, limite_comprometido: totals.committed, gastos_periodo:gastos, pago_periodo:pago};
      }));
      setCartoes(corrigidos);
    } catch (error) {
      console.error(error);
      setCartoes([]);
      toast.error('Não foi possível calcular os cartões. Tente novamente.');
    } finally { setLoading(false); }
  };

  const calcularDataFechamento = (dia: number) => closingDate(new Date(), dia);

  const calcularDiasRestantes = (dataFechamento: Date): number => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const diffDays = differenceInDays(dataFechamento, hoje);
    return Math.max(diffDays, 1);
  };

  const calcularLimiteDisponivel = (limiteTotal: number, valorGasto: number): number => {
    const disponivel = limiteTotal - valorGasto;
    const disponivelPositivo = Math.max(disponivel, 0);
    return disponivelPositivo * 0.9;
  };

  const calcularGastoDiario = (limiteDisponivel: number, diasRestantes: number): number => {
    return limiteDisponivel / diasRestantes;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const handleEditCartao = (cartao: CartaoCredito) => {
    setSelectedCartao(cartao);
    setDialogOpen(true);
  };

  const handleNewCartao = () => {
    setSelectedCartao(null);
    setDialogOpen(true);
  };

  const handleDeleteClick = (cartao: CartaoCredito) => {
    setCartaoToDelete(cartao);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!cartaoToDelete) return;

    const { error } = await supabase
      .from('cartoes_credito')
      .delete()
      .eq('id', cartaoToDelete.id);

    if (error) {
      toast.error('Erro ao excluir cartão');
    } else {
      toast.success('Cartão excluído com sucesso');
      fetchCartoes();
    }
    setDeleteDialogOpen(false);
    setCartaoToDelete(null);
  };

  const getStatusColor = (percentual: number) => {
    if (percentual > 100) return 'text-expense';
    if (percentual > 80) return 'text-yellow-500';
    return 'text-income';
  };

  const getBarColor = (percentual: number, cor: string | null) => {
    if (percentual > 100) return 'hsl(0, 75%, 55%)';
    if (percentual > 80) return 'hsl(45, 93%, 47%)';
    return cor || 'hsl(var(--primary))';
  };

  // Estatísticas gerais
  const stats = {
    totalLimite: cartoes.filter(c => c.ativo).reduce((acc, c) => acc + Number(c.limite_total), 0),
    totalGasto: cartoes.filter(c => c.ativo).reduce((acc, c) => acc + Number(c.limite_comprometido ?? c.valor_gasto_fatura), 0),
    totalDisponivel: cartoes.filter(c => c.ativo).reduce((acc, c) => acc + Math.max(Number(c.limite_total) - Number(c.limite_comprometido ?? c.valor_gasto_fatura), 0), 0),
    cartoesAtivos: cartoes.filter(c => c.ativo).length,
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              Cartões de Crédito
            </h1>
            <p className="text-muted-foreground mt-1">
              Gerencie seus cartões e controle seus gastos diários
            </p>
          </div>
          <Button onClick={handleNewCartao}>
            <Plus className="mr-2 h-4 w-4" />
            Novo Cartão
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Limite Total</p>
                  <p className="text-2xl font-bold text-foreground">{formatCurrency(stats.totalLimite)}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <CreditCard className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Gasto</p>
                  <p className="text-2xl font-bold text-expense">{formatCurrency(stats.totalGasto)}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-expense/10">
                  <AlertTriangle className="h-5 w-5 text-expense" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Disponível</p>
                  <p className="text-2xl font-bold text-income">{formatCurrency(stats.totalDisponivel)}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-income/10">
                  <CheckCircle2 className="h-5 w-5 text-income" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Cartões Ativos</p>
                  <p className="text-2xl font-bold text-foreground">{stats.cartoesAtivos}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Cartões */}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-48 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : cartoes.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-12 flex flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
                <CreditCard className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Nenhum cartão cadastrado
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md">
                Cadastre seu primeiro cartão de crédito para começar a controlar quanto você pode gastar por dia até o fechamento da fatura.
              </p>
              <Button onClick={handleNewCartao}>
                <Plus className="mr-2 h-4 w-4" />
                Cadastrar Primeiro Cartão
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cartoes.map((cartao) => {
              const dataFechamento = calcularDataFechamento(cartao.dia_fechamento);
              const diasRestantes = calcularDiasRestantes(dataFechamento);
              const limiteDisponivel = calcularLimiteDisponivel(
                Number(cartao.limite_total),
                Number(cartao.limite_comprometido ?? cartao.valor_gasto_fatura)
              );
              const gastoDiarioPermitido = calcularGastoDiario(limiteDisponivel, diasRestantes);
              const percentualUsado = Number(cartao.limite_total) > 0 ? (Number(cartao.limite_comprometido ?? cartao.valor_gasto_fatura) / Number(cartao.limite_total)) * 100 : 0;

              return (
                <Card 
                  key={cartao.id} 
                  className={`overflow-hidden transition-opacity cursor-pointer hover:shadow-md transition-shadow ${!cartao.ativo ? 'opacity-50' : ''}`}
                  onClick={() => handleCardClick(cartao)}
                >
                  <div 
                    className="h-2"
                    style={{ backgroundColor: cartao.cor || 'hsl(var(--primary))' }}
                  />
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <CreditCard 
                          className="h-5 w-5" 
                          style={{ color: cartao.cor || 'hsl(var(--primary))' }} 
                        />
                        {cartao.nome}
                        {!cartao.ativo && (
                          <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                            Inativo
                          </span>
                        )}
                      </CardTitle>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handlePagarClick(cartao)}>
                            <Wallet className="mr-2 h-4 w-4" />
                            Pagar fatura
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEditCartao(cartao)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem 

                            onClick={() => handleDeleteClick(cartao)}
                            className="text-expense focus:text-expense"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {cartao.saldo_inicial == null && <p className="text-xs text-amber-600">Cartão antigo: confira o saldo inicial na edição antes de confiar no limite calculado.</p>}
                    {/* Limite e Uso */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Limite usado</span>
                        <span className={`font-medium ${getStatusColor(percentualUsado)}`}>
                          {percentualUsado.toFixed(0)}%
                        </span>
                      </div>
                      <Progress 
                        value={Math.min(percentualUsado, 100)} 
                        className="h-2"
                        style={{
                          '--progress-color': getBarColor(percentualUsado, cartao.cor)
                        } as React.CSSProperties}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{formatCurrency(Number(cartao.limite_comprometido ?? cartao.valor_gasto_fatura))}</span>
                        <span>{formatCurrency(Number(cartao.limite_total))}</span>
                      </div>
                    </div>

                    {/* Info da Fatura */}
                    <div className="space-y-3 pt-2 border-t border-border">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Fechamento
                        </span>
                        <span className="font-medium">
                          {format(dataFechamento, "dd/MM", { locale: ptBR })} ({diasRestantes} dias)
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Disponível</span>
                        <span className="font-medium text-income">
                          {formatCurrency(Math.max(Number(cartao.limite_total) - Number(cartao.limite_comprometido ?? cartao.valor_gasto_fatura), 0))}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm"><span className="text-muted-foreground">Em aberto até fechamento</span><span>{formatCurrency(cartao.valor_gasto_fatura)}</span></div>
                      {Number(cartao.pago_periodo || 0) > 0 && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Pago no ciclo</span>
                          <span className="font-medium text-income">
                            {formatCurrency(Number(cartao.pago_periodo))}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Gasto/dia permitido</span>
                        <span className="font-medium text-primary">
                          {formatCurrency(gastoDiarioPermitido)}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={(e) => { e.stopPropagation(); handlePagarClick(cartao); }}
                      >
                        <Wallet className="mr-2 h-4 w-4" />
                        Pagar fatura
                      </Button>
                    </div>

                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <CartaoCreditoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        cartao={selectedCartao}
        onSuccess={fetchCartoes}
      />

      <CartaoGastosDialog
        cartao={cartaoGastos}
        open={gastosDialogOpen}
        onOpenChange={setGastosDialogOpen}
        onChanged={fetchCartoes}
      />

      <PagarFaturaDialog
        cartao={cartaoPagar}
        valorEmAberto={Number(cartaoPagar?.valor_gasto_fatura || 0)}
        open={pagarDialogOpen}
        onOpenChange={setPagarDialogOpen}
        onSuccess={fetchCartoes}
      />


      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Cartão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o cartão "{cartaoToDelete?.nome}"? 
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-expense hover:bg-expense/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
