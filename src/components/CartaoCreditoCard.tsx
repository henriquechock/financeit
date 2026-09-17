import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { 
  CreditCard, 
  Plus, 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2,
  Calendar,
  Settings,
  ChevronRight,
  Wallet
} from 'lucide-react';
import { format, differenceInDays, addMonths, setDate } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CartaoCreditoDialog } from './CartaoCreditoDialog';
import { PagarFaturaDialog } from './PagarFaturaDialog';
import { useNavigate } from 'react-router-dom';


interface CartaoCredito {
  id: string;
  nome: string;
  limite_total: number;
  dia_fechamento: number;
  valor_gasto_fatura: number;
  cor: string | null;
  ativo: boolean;
}

interface CartaoCreditoCardProps {
  gastosHoje?: number;
}

export function CartaoCreditoCard({ gastosHoje = 0 }: CartaoCreditoCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cartoes, setCartoes] = useState<CartaoCredito[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCartao, setSelectedCartao] = useState<CartaoCredito | null>(null);
  const [gastosHojeCartao, setGastosHojeCartao] = useState(0);
  const [pagarDialogOpen, setPagarDialogOpen] = useState(false);


  useEffect(() => {
    if (user) {
      fetchCartoes();
    }
  }, [user]);

  const fetchCartoes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('cartoes_credito')
      .select('*')
      .eq('usuario_id', user?.id)
      .eq('ativo', true)
      .order('criado_em', { ascending: true });

    if (!error && data) {
      // Recalcula o gasto da fatura: despesas no crédito do período menos
      // os pagamentos de fatura já registrados no mesmo período.
      const corrigidos = await Promise.all(data.map(async (cartao) => {
        const { inicio, fim } = periodoFaturaAtual(cartao.dia_fechamento);
        const [{ data: lancs }, { data: pagos }] = await Promise.all([
          supabase
            .from('lancamentos')
            .select('valor')
            .eq('usuario_id', user?.id)
            .eq('cartao_id', cartao.id)
            .eq('tipo', 'despesa')
            .eq('metodo_pagamento', 'credito')
            .gte('data', inicio)
            .lte('data', fim),
          supabase
            .from('pagamentos_cartao')
            .select('valor')
            .eq('usuario_id', user?.id)
            .eq('cartao_id', cartao.id)
            .gte('data', inicio)
            .lte('data', fim),
        ]);

        const gastos = (lancs || []).reduce((sum, l) => sum + Number(l.valor), 0);
        const pago = (pagos || []).reduce((sum, p) => sum + Number(p.valor), 0);
        const gastoReal = Math.max(gastos - pago, 0);
        if (Math.abs(gastoReal - Number(cartao.valor_gasto_fatura)) > 0.009) {
          await supabase
            .from('cartoes_credito')
            .update({ valor_gasto_fatura: gastoReal })
            .eq('id', cartao.id);
        }
        return { ...cartao, valor_gasto_fatura: gastoReal };
      }));
      setCartoes(corrigidos);

      // Se houver cartões, buscar gastos de hoje do primeiro cartão
      if (data.length > 0) {
        fetchGastosHojeCartao(data[0].id);
      }
    }
    setLoading(false);
  };

  const fetchGastosHojeCartao = async (cartaoId: string) => {
    const hoje = format(new Date(), 'yyyy-MM-dd');
    const { data, error } = await supabase
      .from('lancamentos')
      .select('valor')
      .eq('usuario_id', user?.id)
      .eq('cartao_id', cartaoId)
      .eq('data', hoje);

    if (!error && data) {
      const total = data.reduce((sum, l) => sum + Number(l.valor), 0);
      setGastosHojeCartao(total);
    }
  };

  // Período da fatura atual: do dia após o último fechamento até o próximo fechamento
  function periodoFaturaAtual(diaFechamento: number): { inicio: string; fim: string } {
    const hoje = new Date();
    const diaAtual = hoje.getDate();
    let inicioDate: Date;
    let fimDate: Date;
    if (diaAtual > diaFechamento) {
      inicioDate = setDate(hoje, diaFechamento + 1);
      fimDate = setDate(addMonths(hoje, 1), diaFechamento);
    } else {
      inicioDate = setDate(addMonths(hoje, -1), diaFechamento + 1);
      fimDate = setDate(hoje, diaFechamento);
    }
    return { inicio: format(inicioDate, 'yyyy-MM-dd'), fim: format(fimDate, 'yyyy-MM-dd') };
  }

  const calcularDataFechamento = (diaFechamento: number): Date => {
    const hoje = new Date();
    const diaAtual = hoje.getDate();
    
    let dataFechamento: Date;
    if (diaAtual > diaFechamento) {
      // Fatura fecha no próximo mês
      dataFechamento = setDate(addMonths(hoje, 1), diaFechamento);
    } else {
      // Fatura fecha neste mês
      dataFechamento = setDate(hoje, diaFechamento);
    }
    
    return dataFechamento;
  };

  const calcularDiasRestantes = (dataFechamento: Date): number => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const diffDays = differenceInDays(dataFechamento, hoje);
    return Math.max(diffDays, 1);
  };

  const calcularLimiteDisponivel = (limiteTotal: number, valorGasto: number): number => {
    const disponivel = limiteTotal - valorGasto;
    const disponivelPositivo = Math.max(disponivel, 0);
    const margemSeguranca = 0.10;
    return disponivelPositivo * (1 - margemSeguranca);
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

  const getAlertStatus = (gastoDia: number, limiteDiario: number) => {
    if (gastoDia <= limiteDiario) {
      return { color: 'text-income', bg: 'bg-income/10', icon: CheckCircle2, label: 'Dentro do limite' };
    } else if (gastoDia <= limiteDiario * 1.5) {
      return { color: 'text-yellow-500', bg: 'bg-yellow-500/10', icon: AlertTriangle, label: 'Atenção: acima do limite diário' };
    } else {
      return { color: 'text-expense', bg: 'bg-expense/10', icon: AlertOctagon, label: 'Alerta: muito acima do limite!' };
    }
  };

  const handleEditCartao = (cartao: CartaoCredito) => {
    setSelectedCartao(cartao);
    setDialogOpen(true);
  };

  const handleNewCartao = () => {
    setSelectedCartao(null);
    setDialogOpen(true);
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="p-6">
          <div className="h-32 bg-muted rounded" />
        </CardContent>
      </Card>
    );
  }

  if (cartoes.length === 0) {
    return (
      <>
        <Card className="border-dashed">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center min-h-[200px]">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 mb-4">
              <CreditCard className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold text-foreground mb-2">Controle de Cartão</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Cadastre seu cartão de crédito para controlar quanto pode gastar por dia
            </p>
            <Button onClick={handleNewCartao} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Cadastrar Cartão
            </Button>
          </CardContent>
        </Card>
        <CartaoCreditoDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          cartao={selectedCartao}
          onSuccess={fetchCartoes}
        />
      </>
    );
  }

  // Mostrar o primeiro cartão ativo
  const cartao = cartoes[0];
  const dataFechamento = calcularDataFechamento(cartao.dia_fechamento);
  const diasRestantes = calcularDiasRestantes(dataFechamento);
  const limiteDisponivel = calcularLimiteDisponivel(Number(cartao.limite_total), Number(cartao.valor_gasto_fatura));
  const gastoDiarioPermitido = calcularGastoDiario(limiteDisponivel, diasRestantes);
  const percentualUsado = (Number(cartao.valor_gasto_fatura) / Number(cartao.limite_total)) * 100;
  // Calcular gastos de hoje usando os lançamentos vinculados ao cartão
  const gastosDia = gastosHojeCartao > 0 ? gastosHojeCartao : gastosHoje;
  const alertStatus = getAlertStatus(gastosDia, gastoDiarioPermitido);
  const AlertIcon = alertStatus.icon;

  return (
    <>
      <Card className="animate-slide-up overflow-hidden">
        <div 
          className="h-1"
          style={{ backgroundColor: cartao.cor || 'hsl(var(--primary))' }}
        />
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg font-display">
              <CreditCard className="h-5 w-5" style={{ color: cartao.cor || 'hsl(var(--primary))' }} />
              {cartao.nome}
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleEditCartao(cartao)}
              className="h-8 w-8"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Limite e Uso */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Limite usado</span>
              <span className="font-medium">
                {formatCurrency(Number(cartao.valor_gasto_fatura))} / {formatCurrency(Number(cartao.limite_total))}
              </span>
            </div>
            <Progress 
              value={Math.min(percentualUsado, 100)} 
              className="h-2"
              style={{
                '--progress-color': percentualUsado > 100 
                  ? 'hsl(0, 75%, 55%)' 
                  : percentualUsado > 80 
                    ? 'hsl(45, 93%, 47%)' 
                    : cartao.cor || 'hsl(var(--primary))'
              } as React.CSSProperties}
            />
            <p className="text-xs text-muted-foreground text-right">
              {percentualUsado.toFixed(0)}% utilizado
            </p>
          </div>

          {/* Frase Principal */}
          <div className="p-3 rounded-lg bg-muted/50 space-y-2">
            <p className="text-sm text-foreground">
              Com base no seu cartão <strong>{cartao.nome}</strong>, você pode gastar até{' '}
              <strong className="text-primary">{formatCurrency(gastoDiarioPermitido)}</strong> por dia 
              até o fechamento da fatura em{' '}
              <strong>{format(dataFechamento, "dd/MM", { locale: ptBR })}</strong>.
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>{diasRestantes} dias restantes para o fechamento</span>
            </div>
          </div>

          {/* Status do dia */}
          <div className={`flex items-center gap-2 p-2 rounded-lg ${alertStatus.bg}`}>
            <AlertIcon className={`h-4 w-4 ${alertStatus.color}`} />
            <span className={`text-sm font-medium ${alertStatus.color}`}>
              {alertStatus.label}
            </span>
          </div>

          {/* Pagar fatura */}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setPagarDialogOpen(true)}
          >
            <Wallet className="mr-2 h-4 w-4" />
            Pagar fatura
          </Button>

          {/* Link para página de cartões */}
          {cartoes.length > 1 && (
            <Button
              variant="ghost"
              className="w-full justify-between text-sm"
              onClick={() => navigate('/cartoes')}
            >
              Ver todos os {cartoes.length} cartões
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </CardContent>
      </Card>

      <CartaoCreditoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        cartao={selectedCartao}
        onSuccess={fetchCartoes}
      />

      <PagarFaturaDialog
        cartao={cartao}
        valorEmAberto={Number(cartao.valor_gasto_fatura)}
        open={pagarDialogOpen}
        onOpenChange={setPagarDialogOpen}
        onSuccess={fetchCartoes}
      />

    </>
  );
}
