import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CreditCard, Calendar, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

interface Cartao {
  id: string;
  nome: string;
  cor: string | null;
  dia_fechamento: number;
}

interface Lancamento {
  id: string;
  valor: number;
  data: string;
  descricao: string | null;
  categorias?: { nome: string } | null;
}

interface PagamentoCartao {
  id: string;
  valor: number;
  data: string;
  descricao: string | null;
}

interface CartaoGastosDialogProps {
  cartao: Cartao | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged?: () => void;
}

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function CartaoGastosDialog({ cartao, open, onOpenChange, onChanged }: CartaoGastosDialogProps) {
  const { user } = useAuth();
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [pagamentos, setPagamentos] = useState<PagamentoCartao[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && cartao && user) {
      fetchGastos();
    }
  }, [open, cartao, mes, ano, user]);

  const fetchGastos = async () => {
    if (!cartao) return;
    setLoading(true);
    const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
    const fimDate = new Date(ano, mes, 0);
    const fim = format(fimDate, 'yyyy-MM-dd');

    const [{ data, error }, { data: pags }] = await Promise.all([
      supabase
        .from('lancamentos')
        .select('id, valor, data, descricao, categorias(nome)')
        .eq('usuario_id', user?.id)
        .eq('cartao_id', cartao.id)
        .eq('tipo', 'despesa')
        .eq('metodo_pagamento', 'credito')
        .gte('data', inicio)
        .lte('data', fim)
        .order('data', { ascending: false }),
      supabase
        .from('pagamentos_cartao')
        .select('id, valor, data, descricao')
        .eq('usuario_id', user?.id)
        .eq('cartao_id', cartao.id)
        .gte('data', inicio)
        .lte('data', fim)
        .order('data', { ascending: false }),
    ]);

    if (!error && data) {
      setLancamentos(data as unknown as Lancamento[]);
    }
    setPagamentos((pags || []) as PagamentoCartao[]);
    setLoading(false);
  };

  const excluirPagamento = async (id: string) => {
    const { error } = await supabase.from('pagamentos_cartao').delete().eq('id', id);
    if (error) {
      toast.error('Erro ao excluir o pagamento');
      return;
    }
    toast.success('Pagamento excluído');
    fetchGastos();
    onChanged?.();
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  const total = lancamentos.reduce((sum, l) => sum + Number(l.valor), 0);
  const totalPago = pagamentos.reduce((sum, p) => sum + Number(p.valor), 0);
  const anos = Array.from({ length: 5 }, (_, i) => hoje.getFullYear() - 2 + i);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" style={{ color: cartao?.cor || 'hsl(var(--primary))' }} />
            Gastos — {cartao?.nome}
          </DialogTitle>
        </DialogHeader>

        {/* Filtro de período */}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
          <Select value={String(mes)} onValueChange={(v) => setMes(Number(v))}>
            <SelectTrigger className="flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MESES.map((nome, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>{nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {anos.map((a) => (
                <SelectItem key={a} value={String(a)}>{a}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Lista de gastos */}
        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {loading ? (
            <div className="space-y-2 py-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : lancamentos.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhum gasto neste cartão em {MESES[mes - 1]} de {ano}.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {lancamentos.map((l) => (
                <div key={l.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {l.descricao || l.categorias?.nome || 'Sem descrição'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(parseISO(l.data), "dd/MM/yyyy", { locale: ptBR })}
                      {l.categorias?.nome && l.descricao ? ` • ${l.categorias.nome}` : ''}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-expense shrink-0">
                    {formatCurrency(Number(l.valor))}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Pagamentos da fatura */}
          {!loading && pagamentos.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm font-medium text-foreground mb-1">Pagamentos da fatura</p>
              <p className="text-xs text-muted-foreground mb-2">
                Abatem o limite usado e não entram nos relatórios.
              </p>
              <div className="divide-y divide-border">
                {pagamentos.map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-foreground truncate">
                        {p.descricao || 'Pagamento de fatura'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseISO(p.data), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-sm font-semibold text-income">
                        -{formatCurrency(Number(p.valor))}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-expense"
                        onClick={() => excluirPagamento(p.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-muted-foreground">Total pago</span>
                <span className="text-sm font-semibold text-income">{formatCurrency(totalPago)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Total */}
        {!loading && lancamentos.length > 0 && (
          <div className="flex items-center justify-between pt-3 border-t border-border">
            <span className="text-sm text-muted-foreground">
              Total em {MESES[mes - 1]}/{ano}
            </span>
            <span className="text-lg font-bold text-expense">{formatCurrency(total)}</span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
