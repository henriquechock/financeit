import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { CreditCard, Loader2 } from 'lucide-react';

const cartaoSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  limite_total: z.number().min(0, 'Limite deve ser positivo'),
  dia_fechamento: z.number().int().min(1, 'Mínimo 1').max(31, 'Máximo 31'),
  valor_gasto_fatura: z.number().min(0, 'Valor deve ser positivo'),
  cor: z.string(),
  ativo: z.boolean(),
});

type CartaoFormData = z.infer<typeof cartaoSchema>;

interface CartaoCreditoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cartao?: {
    id: string;
    nome: string;
    limite_total: number;
    dia_fechamento: number;
    valor_gasto_fatura: number;
    saldo_inicial?: number | null;
    cor: string | null;
    ativo: boolean;
  } | null;
  onSuccess: () => void;
}

const CORES_DISPONIVEIS = [
  { value: '#8B5CF6', label: 'Roxo' },
  { value: '#10B981', label: 'Verde' },
  { value: '#3B82F6', label: 'Azul' },
  { value: '#F59E0B', label: 'Amarelo' },
  { value: '#EF4444', label: 'Vermelho' },
  { value: '#EC4899', label: 'Rosa' },
  { value: '#6366F1', label: 'Índigo' },
  { value: '#14B8A6', label: 'Teal' },
];

export function CartaoCreditoDialog({ open, onOpenChange, cartao, onSuccess }: CartaoCreditoDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm<CartaoFormData>({
    resolver: zodResolver(cartaoSchema),
    defaultValues: {
      nome: '',
      limite_total: 0,
      dia_fechamento: 10,
      valor_gasto_fatura: 0,
      cor: '#8B5CF6',
      ativo: true,
    },
  });

  useEffect(() => {
    if (cartao) {
      form.reset({
        nome: cartao.nome,
        limite_total: Number(cartao.limite_total),
        dia_fechamento: cartao.dia_fechamento,
        valor_gasto_fatura: Number(cartao.saldo_inicial ?? 0),
        cor: cartao.cor || '#8B5CF6',
        ativo: cartao.ativo,
      });
    } else {
      form.reset({
        nome: '',
        limite_total: 0,
        dia_fechamento: 10,
        valor_gasto_fatura: 0,
        cor: '#8B5CF6',
        ativo: true,
      });
    }
  }, [cartao, form, open]);

  const onSubmit = async (data: CartaoFormData) => {
    if (!user) return;
    setLoading(true);

    try {
      if (cartao) {
        const { error } = await supabase
          .from('cartoes_credito')
          .update({
            nome: data.nome,
            limite_total: data.limite_total,
            dia_fechamento: data.dia_fechamento,
            saldo_inicial: data.valor_gasto_fatura,
            cor: data.cor,
            ativo: data.ativo,
          })
          .eq('id', cartao.id);

        if (error) throw error;
        toast.success('Cartão atualizado com sucesso!');
      } else {
        const { error } = await supabase
          .from('cartoes_credito')
          .insert({
            usuario_id: user.id,
            nome: data.nome,
            limite_total: data.limite_total,
            dia_fechamento: data.dia_fechamento,
            saldo_inicial: data.valor_gasto_fatura,
            cor: data.cor,
            ativo: data.ativo,
          });

        if (error) throw error;
        toast.success('Cartão cadastrado com sucesso!');
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error('Erro ao salvar cartão: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrencyInput = (value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    return Number(numericValue) / 100;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            {cartao ? 'Editar Cartão' : 'Novo Cartão de Crédito'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome do Cartão</Label>
            <Input
              id="nome"
              placeholder="Ex: Nubank, Itaú..."
              {...form.register('nome')}
            />
            {form.formState.errors.nome && (
              <p className="text-sm text-expense">{form.formState.errors.nome.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="limite_total">Limite Total (R$)</Label>
            <Input
              id="limite_total"
              type="number"
              step="0.01"
              min="0"
              placeholder="5000.00"
              {...form.register('limite_total', { valueAsNumber: true })}
            />
            {form.formState.errors.limite_total && (
              <p className="text-sm text-expense">{form.formState.errors.limite_total.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="dia_fechamento">Dia de Fechamento da Fatura</Label>
            <Input
              id="dia_fechamento"
              type="number"
              min="1"
              max="31"
              placeholder="10"
              {...form.register('dia_fechamento', { valueAsNumber: true })}
            />
            {form.formState.errors.dia_fechamento && (
              <p className="text-sm text-expense">{form.formState.errors.dia_fechamento.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="valor_gasto_fatura">Saldo inicial não registrado em lançamentos (R$)</Label>
            <Input
              id="valor_gasto_fatura"
              type="number"
              step="0.01"
              min="0"
              placeholder="1500.00"
              {...form.register('valor_gasto_fatura', { valueAsNumber: true })}
            />
            {form.formState.errors.valor_gasto_fatura && (
              <p className="text-sm text-expense">{form.formState.errors.valor_gasto_fatura.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Cor do Cartão</Label>
            <div className="flex flex-wrap gap-2">
              {CORES_DISPONIVEIS.map((cor) => (
                <button
                  key={cor.value}
                  type="button"
                  onClick={() => form.setValue('cor', cor.value)}
                  className={`h-8 w-8 rounded-full transition-all ${
                    form.watch('cor') === cor.value
                      ? 'ring-2 ring-offset-2 ring-primary scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: cor.value }}
                  title={cor.label}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="ativo">Cartão Ativo</Label>
            <Switch
              id="ativo"
              checked={form.watch('ativo')}
              onCheckedChange={(checked) => form.setValue('ativo', checked)}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {cartao ? 'Salvar' : 'Cadastrar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
