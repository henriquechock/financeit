import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, CreditCard, Repeat, Wallet, Smartphone, Banknote } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { format, addMonths } from 'date-fns';
import { parseLocalDate } from '@/lib/utils';

interface Categoria {
  id: string;
  nome: string;
  tipo: string;
}

interface CartaoCredito {
  id: string;
  nome: string;
  cor: string | null;
  valor_gasto_fatura: number;
}

interface QuickLancamentoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tipo: 'receita' | 'despesa';
  onSuccess?: () => void;
}

export function QuickLancamentoDialog({ open, onOpenChange, tipo, onSuccess }: QuickLancamentoDialogProps) {
  const { user } = useAuth();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cartoes, setCartoes] = useState<CartaoCredito[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [parcelado, setParcelado] = useState(false);
  const [numeroParcelas, setNumeroParcelas] = useState(2);
  const [despesaFixa, setDespesaFixa] = useState(false);
  const [mesesFixo, setMesesFixo] = useState(12);
  const [gastoCartao, setGastoCartao] = useState(false);
  const [cartaoSelecionado, setCartaoSelecionado] = useState('');
  const [metodoPagamento, setMetodoPagamento] = useState<'pix' | 'debito' | 'credito' | 'dinheiro' | ''>('');
  const [formData, setFormData] = useState({
    categoria_id: '',
    valor: '',
    data: format(new Date(), 'yyyy-MM-dd'),
    descricao: '',
  });

  useEffect(() => {
    if (user && open) {
      fetchCategorias();
      if (tipo === 'despesa') {
        fetchCartoes();
      }
    }
  }, [user, open, tipo]);

  useEffect(() => {
    if (open) {
      setFormData({
        categoria_id: '',
        valor: '',
        data: format(new Date(), 'yyyy-MM-dd'),
        descricao: '',
      });
      setParcelado(false);
      setNumeroParcelas(2);
      setDespesaFixa(false);
      setMesesFixo(12);
      setGastoCartao(false);
      setCartaoSelecionado('');
      setMetodoPagamento('');
    }
  }, [open]);

  const fetchCategorias = async () => {
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .eq('usuario_id', user?.id)
      .eq('tipo', tipo)
      .order('nome');

    if (!error && data) {
      setCategorias(data);
    }
  };

  const fetchCartoes = async () => {
    const { data, error } = await supabase
      .from('cartoes_credito')
      .select('id, nome, cor, valor_gasto_fatura')
      .eq('usuario_id', user?.id)
      .eq('ativo', true)
      .order('nome');

    if (!error && data) {
      setCartoes(data);
      // Auto-selecionar se só tiver um cartão
      if (data.length === 1) {
        setCartaoSelecionado(data[0].id);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.categoria_id) {
      toast.error('Selecione uma categoria');
      return;
    }

    const valorTotal = parseFloat(formData.valor);
    if (!formData.valor || valorTotal <= 0) {
      toast.error('Informe um valor válido');
      return;
    }

    if (parcelado && (numeroParcelas < 2 || numeroParcelas > 48)) {
      toast.error('Número de parcelas deve ser entre 2 e 48');
      return;
    }

    if (despesaFixa && (mesesFixo < 2 || mesesFixo > 24)) {
      toast.error('Número de meses deve ser entre 2 e 24');
      return;
    }

    if ((gastoCartao || metodoPagamento === 'debito') && cartoes.length > 0 && !cartaoSelecionado) {
      toast.error('Selecione um cartão');
      return;
    }

    setSubmitting(true);

    const cartaoId = (gastoCartao || metodoPagamento === 'debito') ? cartaoSelecionado || null : null;
    // Definir método de pagamento: se cartão selecionado = credito, senão usa o valor selecionado
    const metodo = gastoCartao ? 'credito' : metodoPagamento || null;

    try {
      if (parcelado && tipo === 'despesa') {
        // Criar lançamentos parcelados
        const valorParcela = valorTotal / numeroParcelas;
        const dataBase = parseLocalDate(formData.data);
        const descricaoBase = formData.descricao || '';
        
        const lancamentos = Array.from({ length: numeroParcelas }, (_, i) => {
          const dataLancamento = addMonths(dataBase, i);
          return {
            usuario_id: user?.id,
            categoria_id: formData.categoria_id,
            tipo,
            valor: Math.round(valorParcela * 100) / 100,
            data: format(dataLancamento, 'yyyy-MM-dd'),
            descricao: `${descricaoBase}${descricaoBase ? ' - ' : ''}Parcela ${i + 1}/${numeroParcelas}`.trim(),
            cartao_id: cartaoId,
            metodo_pagamento: metodo,
          };
        });

        // Ajustar diferença de arredondamento na última parcela
        const somaCalculada = lancamentos.reduce((sum, l) => sum + l.valor, 0);
        const diferenca = Math.round((valorTotal - somaCalculada) * 100) / 100;
        if (diferenca !== 0 && lancamentos.length > 0) {
          lancamentos[lancamentos.length - 1].valor += diferenca;
        }

        const { error } = await supabase
          .from('lancamentos')
          .insert(lancamentos);

        if (error) throw error;

        // Atualizar valor gasto no cartão (soma das parcelas que entram na fatura atual)
        if (gastoCartao && cartaoId) {
          const cartao = cartoes.find(c => c.id === cartaoId);
          if (cartao) {
            // Apenas a primeira parcela entra na fatura atual
            await supabase
              .from('cartoes_credito')
              .update({ valor_gasto_fatura: Number(cartao.valor_gasto_fatura) + valorParcela })
              .eq('id', cartaoId);
          }
        }

        toast.success(`${numeroParcelas} parcelas criadas com sucesso!`);
      } else if (despesaFixa && tipo === 'despesa') {
        // Criar lançamentos fixos/recorrentes (mesmo valor todos os meses)
        const dataBase = parseLocalDate(formData.data);
        const descricaoBase = formData.descricao || '';
        const grupoId = crypto.randomUUID();
        
        const lancamentos = Array.from({ length: mesesFixo }, (_, i) => {
          const dataLancamento = addMonths(dataBase, i);
          return {
            usuario_id: user?.id,
            categoria_id: formData.categoria_id,
            tipo,
            valor: valorTotal,
            data: format(dataLancamento, 'yyyy-MM-dd'),
            descricao: descricaoBase || null,
            grupo_recorrente_id: grupoId,
            cartao_id: cartaoId,
            metodo_pagamento: metodo,
          };
        });

        const { error } = await supabase
          .from('lancamentos')
          .insert(lancamentos);

        if (error) throw error;

        // Atualizar valor gasto no cartão (apenas a primeira parcela do mês atual)
        if (gastoCartao && cartaoId) {
          const cartao = cartoes.find(c => c.id === cartaoId);
          if (cartao) {
            await supabase
              .from('cartoes_credito')
              .update({ valor_gasto_fatura: Number(cartao.valor_gasto_fatura) + valorTotal })
              .eq('id', cartaoId);
          }
        }

        toast.success(`Despesa fixa criada para ${mesesFixo} meses!`);
      } else {
        // Lançamento único
        const { error } = await supabase
          .from('lancamentos')
          .insert({
            usuario_id: user?.id,
            categoria_id: formData.categoria_id,
            tipo,
            valor: valorTotal,
            data: formData.data,
            descricao: formData.descricao || null,
            cartao_id: cartaoId,
            metodo_pagamento: metodo,
          });

        if (error) throw error;

        // Atualizar valor gasto no cartão
        if (gastoCartao && cartaoId) {
          const cartao = cartoes.find(c => c.id === cartaoId);
          if (cartao) {
            await supabase
              .from('cartoes_credito')
              .update({ valor_gasto_fatura: Number(cartao.valor_gasto_fatura) + valorTotal })
              .eq('id', cartaoId);
          }
        }

        toast.success(`${tipo === 'receita' ? 'Receita' : 'Despesa'} criada!`);
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao criar lançamento');
    }

    setSubmitting(false);
  };

  const valorParcela = parcelado && formData.valor && parseFloat(formData.valor) > 0
    ? parseFloat(formData.valor) / numeroParcelas
    : 0;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card max-w-[95vw] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            Nova {tipo === 'receita' ? 'Receita' : 'Despesa'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Categoria</Label>
            <Select 
              value={formData.categoria_id} 
              onValueChange={(value) => setFormData({ ...formData, categoria_id: value })}
            >
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Selecione uma categoria" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {categorias.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {categorias.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhuma categoria de {tipo} cadastrada.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Valor {parcelado ? 'Total' : ''}</Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0,00"
              value={formData.valor}
              onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Data {parcelado ? 'da 1ª parcela' : ''}</Label>
            <Input
              type="date"
              value={formData.data}
              onChange={(e) => setFormData({ ...formData, data: e.target.value })}
              required
            />
          </div>

          {/* Opções de despesa - apenas para despesas */}
          {tipo === 'despesa' && (
            <div className="space-y-3 p-3 rounded-lg border bg-muted/30">
              {/* Método de pagamento */}
              <div className="space-y-2">
                <Label className="font-medium">Método de pagamento</Label>
                <RadioGroup 
                  value={gastoCartao ? 'credito' : metodoPagamento} 
                  onValueChange={(value) => {
                    if (value === 'credito') {
                      setGastoCartao(true);
                      setMetodoPagamento('');
                    } else {
                      setGastoCartao(false);
                      setMetodoPagamento(value as 'pix' | 'debito' | 'dinheiro');
                    }
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="pix" id="pix" />
                    <Label htmlFor="pix" className="flex items-center gap-1 cursor-pointer text-sm">
                      <Smartphone className="h-3.5 w-3.5 text-income" />
                      PIX
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="debito" id="debito" />
                    <Label htmlFor="debito" className="flex items-center gap-1 cursor-pointer text-sm">
                      <Wallet className="h-3.5 w-3.5 text-muted-foreground" />
                      Débito
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="dinheiro" id="dinheiro" />
                    <Label htmlFor="dinheiro" className="flex items-center gap-1 cursor-pointer text-sm">
                      <Banknote className="h-3.5 w-3.5 text-income" />
                      Dinheiro
                    </Label>
                  </div>
                  {cartoes.length > 0 && (
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="credito" id="credito" />
                      <Label htmlFor="credito" className="flex items-center gap-1 cursor-pointer text-sm">
                        <CreditCard className="h-3.5 w-3.5 text-primary" />
                        Crédito
                      </Label>
                    </div>
                  )}
                </RadioGroup>
              </div>

              {/* Seleção do cartão - apenas se crédito */}
              {(gastoCartao || metodoPagamento === 'debito') && cartoes.length > 0 && (
                <div className="space-y-2 pt-2 border-t">
                  <Label>Selecione o cartão</Label>
                  <Select value={cartaoSelecionado} onValueChange={setCartaoSelecionado}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Escolha um cartão" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover">
                      {cartoes.map((cartao) => (
                        <SelectItem key={cartao.id} value={cartao.id}>
                          <span className="flex items-center gap-2">
                            <span 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: cartao.cor || 'hsl(var(--primary))' }} 
                            />
                            {cartao.nome}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Despesa Fixa */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Repeat className="h-4 w-4 text-primary" />
                  <Label htmlFor="despesaFixa" className="cursor-pointer font-medium">
                    Despesa fixa mensal
                  </Label>
                </div>
                <Switch
                  id="despesaFixa"
                  checked={despesaFixa}
                  onCheckedChange={(checked) => {
                    setDespesaFixa(checked);
                    if (checked) setParcelado(false);
                  }}
                />
              </div>

              {despesaFixa && (
                <div className="space-y-3 pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    Para gastos recorrentes como aluguel, água, luz, internet... Se o valor varia, lance uma média e ajuste depois clicando no valor na lista.
                  </p>
                  <div className="space-y-2">
                    <Label>Repetir por quantos meses?</Label>
                    <Select 
                      value={mesesFixo.toString()} 
                      onValueChange={(value) => setMesesFixo(parseInt(value))}
                    >
                      <SelectTrigger className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-popover max-h-48">
                        {Array.from({ length: 23 }, (_, i) => i + 2).map((num) => (
                          <SelectItem key={num} value={num.toString()}>
                            {num} meses
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.valor && parseFloat(formData.valor) > 0 && (
                    <div className="text-sm text-muted-foreground bg-background p-2 rounded">
                      <span className="font-semibold text-primary">{formatCurrency(parseFloat(formData.valor))}</span>{' '}
                      por mês durante{' '}
                      <span className="font-medium text-foreground">{mesesFixo} meses</span>
                      <br />
                      <span className="text-xs">Total: {formatCurrency(parseFloat(formData.valor) * mesesFixo)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Parcelado no cartão */}
              {!despesaFixa && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-muted-foreground" />
                      <Label htmlFor="parcelado" className="cursor-pointer font-medium">
                        Parcelado
                      </Label>
                    </div>
                    <Switch
                      id="parcelado"
                      checked={parcelado}
                      onCheckedChange={setParcelado}
                    />
                  </div>

                  {parcelado && (
                    <div className="space-y-3 pt-2 border-t">
                      <div className="space-y-2">
                        <Label>Número de parcelas</Label>
                        <Select 
                          value={numeroParcelas.toString()} 
                          onValueChange={(value) => setNumeroParcelas(parseInt(value))}
                        >
                          <SelectTrigger className="bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-popover max-h-48">
                            {Array.from({ length: 47 }, (_, i) => i + 2).map((num) => (
                              <SelectItem key={num} value={num.toString()}>
                                {num}x
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {valorParcela > 0 && (
                        <div className="text-sm text-muted-foreground bg-background p-2 rounded">
                          <span className="font-medium text-foreground">{numeroParcelas}x</span> de{' '}
                          <span className="font-semibold text-primary">{formatCurrency(valorParcela)}</span>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Descrição (opcional)</Label>
            <Textarea
              placeholder="Adicione uma descrição..."
              value={formData.descricao}
              onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
              rows={2}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting || categorias.length === 0}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {despesaFixa ? 'Criando lançamentos...' : parcelado ? 'Criando parcelas...' : 'Salvando...'}
                </>
              ) : despesaFixa ? (
                `Criar para ${mesesFixo} meses`
              ) : parcelado ? (
                `Criar ${numeroParcelas} parcelas`
              ) : (
                'Criar'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
