import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { CreditCard } from 'lucide-react';
import { format } from 'date-fns';

interface Cartao {
  id: string;
  nome: string;
  cor?: string | null;
}

interface PagarFaturaDialogProps {
  cartao: Cartao | null;
  valorEmAberto: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const toInput = (value: number) => value.toFixed(2).replace('.', ',');

export function PagarFaturaDialog({ cartao, valorEmAberto, open, onOpenChange, onSuccess }: PagarFaturaDialogProps) {
  const { user } = useAuth();
  const [valor, setValor] = useState('');
  const [data, setData] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (open) {
      setValor(valorEmAberto > 0 ? toInput(valorEmAberto) : '');
      setData(format(new Date(), 'yyyy-MM-dd'));
    }
  }, [open, valorEmAberto]);

  const handleSubmit = async () => {
    if (!cartao || !user) return;
    const valorNum = parseFloat(valor.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(valorNum) || valorNum <= 0 || !data || data > format(new Date(), 'yyyy-MM-dd')) {
      toast.error('Informe um valor válido');
      return;
    }
    if (valorNum > valorEmAberto) { toast.error('O pagamento excede o saldo em aberto'); return; }
    setSalvando(true);
    const { error } = await supabase.from('pagamentos_cartao').insert({
      usuario_id: user.id,
      cartao_id: cartao.id,
      valor: valorNum,
      data,
      descricao: 'Pagamento de fatura',
    });
    setSalvando(false);

    if (error) {
      toast.error('Erro ao registrar o pagamento');
      return;
    }
    toast.success(`Pagamento de ${formatCurrency(valorNum)} registrado — limite liberado`);
    onOpenChange(false);
    onSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" style={{ color: cartao?.cor || 'hsl(var(--primary))' }} />
            Pagar fatura — {cartao?.nome}
          </DialogTitle>
          <DialogDescription>
            Registre o quanto já pagou para liberar o limite agora. Este pagamento não aparece nos relatórios,
            pois as despesas já foram lançadas quando você usou o cartão.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
            <span className="text-sm text-muted-foreground">Em aberto na fatura</span>
            <span className="text-sm font-semibold">{formatCurrency(valorEmAberto)}</span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="valor-pagamento">Valor pago</Label>
            <Input
              id="valor-pagamento"
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value.replace(/[^0-9.,]/g, ''))}
              placeholder="0,00"
            />
            {valorEmAberto > 0 && (
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 text-xs"
                onClick={() => setValor(toInput(valorEmAberto))}
              >
                Pagar valor total
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="data-pagamento">Data do pagamento</Label>
            <Input id="data-pagamento" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={salvando}>
            {salvando ? 'Salvando...' : 'Confirmar pagamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
