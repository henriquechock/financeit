import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, ArrowUpRight, ArrowDownRight, Calendar, Loader2, TrendingUp, TrendingDown, Check, ChevronsUpDown, Search, X, Repeat, CreditCard, Wallet, Banknote, Smartphone, CheckSquare, Square } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { EditarGrupoRecorrenteDialog } from '@/components/EditarGrupoRecorrenteDialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { format, addMonths } from 'date-fns';
import { cn, parseLocalDate } from '@/lib/utils';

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

interface Lancamento {
  id: string;
  tipo: string;
  valor: number;
  data: string;
  descricao: string | null;
  categoria_id: string | null;
  categorias: { nome: string; natureza: string } | null;
  grupo_recorrente_id: string | null;
  cartao_id: string | null;
  cartoes_credito?: { nome: string; cor: string | null } | null;
  metodo_pagamento: string | null;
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

export default function Lancamentos() {
  const { user } = useAuth();
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cartoes, setCartoes] = useState<CartaoCredito[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1));
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLancamento, setEditingLancamento] = useState<Lancamento | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'fixo' | 'variavel' | 'receita' | 'despesa'>('todos');
  const [editarGrupoOpen, setEditarGrupoOpen] = useState(false);
  const [grupoSelecionado, setGrupoSelecionado] = useState<string | null>(null);
  const [gastoCartao, setGastoCartao] = useState(false);
  const [cartaoSelecionado, setCartaoSelecionado] = useState('');
  const [metodoPagamento, setMetodoPagamento] = useState<'pix' | 'debito' | 'credito' | 'dinheiro' | ''>('');
  const [despesaFixa, setDespesaFixa] = useState(false);
  const [mesesFixo, setMesesFixo] = useState(12);
  const [parcelado, setParcelado] = useState(false);
  const [numeroParcelas, setNumeroParcelas] = useState(2);
  const [tipoLancamento, setTipoLancamento] = useState<'receita' | 'despesa'>('despesa');
  
  // Bulk edit mode
  const [modoSelecao, setModoSelecao] = useState(false);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkMetodo, setBulkMetodo] = useState<'pix' | 'debito' | 'credito' | 'dinheiro'>('pix');
  const [bulkCartao, setBulkCartao] = useState('');
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  // Edição rápida de valor na lista (contas variáveis: água, luz...)
  const [valorEditandoId, setValorEditandoId] = useState<string | null>(null);
  const [valorEditandoTexto, setValorEditandoTexto] = useState('');
  const [salvandoValor, setSalvandoValor] = useState(false);

  const iniciarEdicaoValor = (lancamento: Lancamento) => {
    setValorEditandoId(lancamento.id);
    setValorEditandoTexto(String(Number(lancamento.valor)).replace('.', ','));
  };

  const cancelarEdicaoValor = () => {
    setValorEditandoId(null);
    setValorEditandoTexto('');
  };

  const salvarValorInline = async (lancamento: Lancamento) => {
    const novoValor = parseFloat(valorEditandoTexto.replace(/\./g, '').replace(',', '.'));
    if (isNaN(novoValor) || novoValor <= 0) {
      toast.error('Informe um valor válido');
      return;
    }
    if (novoValor === Number(lancamento.valor)) {
      cancelarEdicaoValor();
      return;
    }
    setSalvandoValor(true);
    const { error } = await supabase
      .from('lancamentos')
      .update({ valor: novoValor })
      .eq('id', lancamento.id);
    setSalvandoValor(false);
    if (error) {
      toast.error('Erro ao atualizar valor');
      return;
    }
    toast.success('Valor atualizado');
    cancelarEdicaoValor();
    fetchLancamentos();
  };

  
  // Nova categoria dialog
  const [novaCategoriaOpen, setNovaCategoriaOpen] = useState(false);
  const [novaCategoriaSubmitting, setNovaCategoriaSubmitting] = useState(false);
  const [novaCategoriaNome, setNovaCategoriaNome] = useState('');
  const [novaCategoriaTipo, setNovaCategoriaTipo] = useState<'receita' | 'despesa'>('despesa');
  
  // Categoria combobox
  const [categoriaComboOpen, setCategoriaComboOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    categoria_id: '',
    valor: '',
    data: format(new Date(), 'yyyy-MM-dd'),
    descricao: '',
  });

  useEffect(() => {
    if (user) {
      fetchLancamentos();
      fetchCategorias();
      fetchCartoes();
    }
  }, [user, selectedMonth, selectedYear]);

  const fetchLancamentos = async () => {
    setLoading(true);
    const startDate = new Date(parseInt(selectedYear), parseInt(selectedMonth) - 1, 1);
    const endDate = new Date(parseInt(selectedYear), parseInt(selectedMonth), 0);

    const { data, error } = await supabase
      .from('lancamentos')
      .select('*, categorias(nome, natureza), cartoes_credito(nome, cor)')
      .eq('usuario_id', user?.id)
      .gte('data', startDate.toISOString().split('T')[0])
      .lte('data', endDate.toISOString().split('T')[0])
      .order('data', { ascending: false });

    if (!error && data) {
      setLancamentos(data as Lancamento[]);
    }
    setLoading(false);
  };

  const fetchCategorias = async () => {
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .eq('usuario_id', user?.id)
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
    }
  };

  const getSelectedCategoria = () => {
    return categorias.find((c) => c.id === formData.categoria_id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.categoria_id) {
      toast.error('Selecione uma categoria');
      return;
    }

    if (!formData.valor || parseFloat(formData.valor) <= 0) {
      toast.error('Informe um valor válido');
      return;
    }

    if ((gastoCartao || metodoPagamento === 'debito') && cartoes.length > 0 && !cartaoSelecionado) {
      toast.error('Selecione um cartão');
      return;
    }

    setSubmitting(true);
    const categoria = getSelectedCategoria();
    const cartaoId = (gastoCartao || metodoPagamento === 'debito') ? cartaoSelecionado || null : null;
    const metodo = gastoCartao ? 'credito' : metodoPagamento || null;

    const lancamentoData = {
      usuario_id: user?.id,
      categoria_id: formData.categoria_id,
      tipo: categoria?.tipo || 'despesa',
      valor: parseFloat(formData.valor),
      data: formData.data,
      descricao: formData.descricao || null,
      cartao_id: cartaoId,
      metodo_pagamento: metodo,
    };

    if (editingLancamento) {
      // Verificar se mudou o cartão ou valor para ajustar os saldos
      const valorAntigo = editingLancamento.valor;
      const cartaoAntigo = editingLancamento.cartao_id;
      const valorNovo = parseFloat(formData.valor);

      // Se tinha cartão antigo, decrementar o valor
      if (cartaoAntigo && cartaoAntigo !== cartaoId) {
        const cartao = cartoes.find(c => c.id === cartaoAntigo);
        if (cartao) {
          await supabase
            .from('cartoes_credito')
            .update({ valor_gasto_fatura: Math.max(0, Number(cartao.valor_gasto_fatura) - valorAntigo) })
            .eq('id', cartaoAntigo);
        }
      }

      // Se tem cartão novo ou o mesmo cartão com valor diferente
      if (cartaoId) {
        const cartao = cartoes.find(c => c.id === cartaoId);
        if (cartao) {
          let novoValorFatura = Number(cartao.valor_gasto_fatura);
          if (cartaoId === cartaoAntigo) {
            // Mesmo cartão, ajustar diferença
            novoValorFatura = novoValorFatura - valorAntigo + valorNovo;
          } else {
            // Novo cartão, adicionar valor completo
            novoValorFatura = novoValorFatura + valorNovo;
          }
          await supabase
            .from('cartoes_credito')
            .update({ valor_gasto_fatura: Math.max(0, novoValorFatura) })
            .eq('id', cartaoId);
        }
      }

      const { error } = await supabase
        .from('lancamentos')
        .update(lancamentoData)
        .eq('id', editingLancamento.id);

      if (error) {
        toast.error('Erro ao atualizar lançamento');
      } else {
        toast.success('Lançamento atualizado!');
        setDialogOpen(false);
        fetchLancamentos();
        fetchCartoes();
      }
    } else if (parcelado && tipoLancamento === 'despesa') {
      // Parcelado: divide o valor em N parcelas mensais
      const valorTotal = parseFloat(formData.valor);
      const valorParc = valorTotal / numeroParcelas;
      const dataBase = parseLocalDate(formData.data);
      const descBase = formData.descricao || '';

      const novos = Array.from({ length: numeroParcelas }, (_, i) => ({
        usuario_id: user?.id,
        categoria_id: formData.categoria_id,
        tipo: categoria?.tipo || 'despesa',
        valor: Math.round(valorParc * 100) / 100,
        data: format(addMonths(dataBase, i), 'yyyy-MM-dd'),
        descricao: `${descBase}${descBase ? ' - ' : ''}Parcela ${i + 1}/${numeroParcelas}`.trim(),
        cartao_id: cartaoId,
        metodo_pagamento: metodo,
      }));
      const soma = novos.reduce((s, l) => s + l.valor, 0);
      const dif = Math.round((valorTotal - soma) * 100) / 100;
      if (dif !== 0 && novos.length > 0) novos[novos.length - 1].valor += dif;

      const { error } = await supabase.from('lancamentos').insert(novos);
      if (error) {
        toast.error('Erro ao criar parcelas');
      } else {
        if (cartaoId) {
          const cartao = cartoes.find(c => c.id === cartaoId);
          if (cartao) {
            await supabase
              .from('cartoes_credito')
              .update({ valor_gasto_fatura: Number(cartao.valor_gasto_fatura) + valorParc })
              .eq('id', cartaoId);
          }
        }
        toast.success(`${numeroParcelas} parcelas criadas!`);
        setDialogOpen(false);
        fetchLancamentos();
        fetchCartoes();
      }
    } else if (despesaFixa) {
      // Lançamento recorrente: mesmo valor por N meses
      const dataBase = parseLocalDate(formData.data);
      const grupoId = crypto.randomUUID();
      const valorNum = parseFloat(formData.valor);

      const novos = Array.from({ length: mesesFixo }, (_, i) => ({
        usuario_id: user?.id,
        categoria_id: formData.categoria_id,
        tipo: categoria?.tipo || 'despesa',
        valor: valorNum,
        data: format(addMonths(dataBase, i), 'yyyy-MM-dd'),
        descricao: formData.descricao || null,
        cartao_id: cartaoId,
        metodo_pagamento: metodo,
        grupo_recorrente_id: grupoId,
      }));

      const { error } = await supabase.from('lancamentos').insert(novos);

      if (error) {
        toast.error('Erro ao criar lançamentos recorrentes');
      } else {
        if (cartaoId) {
          const cartao = cartoes.find(c => c.id === cartaoId);
          if (cartao) {
            await supabase
              .from('cartoes_credito')
              .update({ valor_gasto_fatura: Number(cartao.valor_gasto_fatura) + valorNum })
              .eq('id', cartaoId);
          }
        }
        toast.success(`${mesesFixo} lançamentos recorrentes criados!`);
        setDialogOpen(false);
        fetchLancamentos();
        fetchCartoes();
      }
    } else {
      const { error } = await supabase
        .from('lancamentos')
        .insert(lancamentoData);

      if (error) {
        toast.error('Erro ao criar lançamento');
      } else {
        // Atualizar valor gasto no cartão
        if (cartaoId) {
          const cartao = cartoes.find(c => c.id === cartaoId);
          if (cartao) {
            await supabase
              .from('cartoes_credito')
              .update({ valor_gasto_fatura: Number(cartao.valor_gasto_fatura) + parseFloat(formData.valor) })
              .eq('id', cartaoId);
          }
        }
        toast.success('Lançamento criado!');
        setDialogOpen(false);
        fetchLancamentos();
        fetchCartoes();
      }
    }

    setSubmitting(false);
    resetForm();
  };

  const handleEdit = (lancamento: Lancamento) => {
    setEditingLancamento(lancamento);
    setFormData({
      categoria_id: lancamento.categoria_id || '',
      valor: String(lancamento.valor),
      data: lancamento.data,
      descricao: lancamento.descricao || '',
    });
    setGastoCartao(!!lancamento.cartao_id);
    setCartaoSelecionado(lancamento.cartao_id || '');
    setMetodoPagamento((lancamento.metodo_pagamento as 'pix' | 'debito' | 'credito' | 'dinheiro') || '');
    const catEdit = categorias.find(c => c.id === lancamento.categoria_id);
    if (catEdit?.tipo === 'receita' || catEdit?.tipo === 'despesa') {
      setTipoLancamento(catEdit.tipo);
    }
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    // Buscar lançamento para decrementar valor do cartão se necessário
    const lancamento = lancamentos.find(l => l.id === id);
    if (lancamento?.cartao_id) {
      const cartao = cartoes.find(c => c.id === lancamento.cartao_id);
      if (cartao) {
        await supabase
          .from('cartoes_credito')
          .update({ valor_gasto_fatura: Math.max(0, Number(cartao.valor_gasto_fatura) - Number(lancamento.valor)) })
          .eq('id', lancamento.cartao_id);
      }
    }

    const { error } = await supabase.from('lancamentos').delete().eq('id', id);

    if (error) {
      toast.error('Erro ao excluir lançamento');
    } else {
      toast.success('Lançamento excluído!');
      fetchLancamentos();
      fetchCartoes();
    }
  };

  const resetForm = () => {
    setFormData({
      categoria_id: '',
      valor: '',
      data: format(new Date(), 'yyyy-MM-dd'),
      descricao: '',
    });
    setEditingLancamento(null);
    setGastoCartao(false);
    setCartaoSelecionado('');
    setMetodoPagamento('');
    setDespesaFixa(false);
    setMesesFixo(12);
    setParcelado(false);
    setNumeroParcelas(2);
    setTipoLancamento('despesa');
  };

  const handleCreateCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!novaCategoriaNome.trim()) {
      toast.error('Informe o nome da categoria');
      return;
    }

    setNovaCategoriaSubmitting(true);

    const { data, error } = await supabase
      .from('categorias')
      .insert({ 
        usuario_id: user?.id,
        nome: novaCategoriaNome.trim(), 
        tipo: novaCategoriaTipo 
      })
      .select()
      .single();

    if (error) {
      toast.error('Erro ao criar categoria');
    } else {
      toast.success('Categoria criada!');
      setNovaCategoriaOpen(false);
      setNovaCategoriaNome('');
      setNovaCategoriaTipo('despesa');
      fetchCategorias();
      // Seleciona a nova categoria automaticamente
      if (data) {
        setFormData(prev => ({ ...prev, categoria_id: data.id }));
      }
    }

    setNovaCategoriaSubmitting(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  // Filtro por valor, descrição e tipo
  const filteredLancamentos = lancamentos.filter((lancamento) => {
    // Filtro por tipo
    if (filtroTipo === 'fixo' && lancamento.categorias?.natureza !== 'fixa') return false;
    if (filtroTipo === 'variavel' && lancamento.categorias?.natureza !== 'variavel') return false;
    if (filtroTipo === 'receita' && lancamento.tipo !== 'receita') return false;
    if (filtroTipo === 'despesa' && lancamento.tipo !== 'despesa') return false;

    // Filtro por pesquisa
    if (!searchValue.trim()) return true;
    const search = searchValue.toLowerCase().trim();
    const valorFormatado = formatCurrency(lancamento.valor).toLowerCase();
    const valorNumerico = lancamento.valor.toString();
    const descricao = (lancamento.descricao || '').toLowerCase();
    const categoria = (lancamento.categorias?.nome || '').toLowerCase();
    return valorFormatado.includes(search) || valorNumerico.includes(search) || descricao.includes(search) || categoria.includes(search);
  });

  // Calcular totais dos lançamentos filtrados
  const totalFiltrado = filteredLancamentos.reduce((sum, l) => sum + Number(l.valor), 0);
  const quantidadeFiltrada = filteredLancamentos.length;
  const temFiltroAtivo = filtroTipo !== 'todos' || searchValue.trim() !== '';

  // Despesas filtradas que podem ser selecionadas (apenas despesas)
  const despesasParaSelecao = filteredLancamentos.filter(l => l.tipo === 'despesa');
  const todosDespesasSelecionados = despesasParaSelecao.length > 0 && despesasParaSelecao.every(l => selecionados.includes(l.id));

  const toggleSelecionado = (id: string) => {
    setSelecionados(prev => 
      prev.includes(id) 
        ? prev.filter(x => x !== id) 
        : [...prev, id]
    );
  };

  const toggleTodosSelecionados = () => {
    if (todosDespesasSelecionados) {
      setSelecionados([]);
    } else {
      setSelecionados(despesasParaSelecao.map(l => l.id));
    }
  };

  const cancelarSelecao = () => {
    setModoSelecao(false);
    setSelecionados([]);
  };

  const aplicarMetodoEmMassa = async () => {
    if (selecionados.length === 0) {
      toast.error('Selecione pelo menos um lançamento');
      return;
    }

    if (bulkMetodo === 'credito' && !bulkCartao) {
      toast.error('Selecione um cartão de crédito');
      return;
    }

    setBulkSubmitting(true);

    try {
      const updates: { metodo_pagamento: string; cartao_id: string | null } = {
        metodo_pagamento: bulkMetodo,
        cartao_id: bulkMetodo === 'credito' ? bulkCartao : null
      };

      // Buscar lançamentos selecionados para ajustar cartões
      const lancamentosSelecionados = lancamentos.filter(l => selecionados.includes(l.id));

      // Decrementar valores dos cartões antigos
      const cartoesAntigos: Record<string, number> = {};
      for (const lanc of lancamentosSelecionados) {
        if (lanc.cartao_id) {
          cartoesAntigos[lanc.cartao_id] = (cartoesAntigos[lanc.cartao_id] || 0) + Number(lanc.valor);
        }
      }

      for (const [cartaoId, valorTotal] of Object.entries(cartoesAntigos)) {
        const cartao = cartoes.find(c => c.id === cartaoId);
        if (cartao) {
          await supabase
            .from('cartoes_credito')
            .update({ valor_gasto_fatura: Math.max(0, Number(cartao.valor_gasto_fatura) - valorTotal) })
            .eq('id', cartaoId);
        }
      }

      // Se o novo método é crédito, incrementar valor no novo cartão
      if (bulkMetodo === 'credito' && bulkCartao) {
        const valorTotalNovo = lancamentosSelecionados.reduce((sum, l) => sum + Number(l.valor), 0);
        const cartaoNovo = cartoes.find(c => c.id === bulkCartao);
        if (cartaoNovo) {
          await supabase
            .from('cartoes_credito')
            .update({ valor_gasto_fatura: Number(cartaoNovo.valor_gasto_fatura) + valorTotalNovo })
            .eq('id', bulkCartao);
        }
      }

      // Atualizar todos os lançamentos
      const { error } = await supabase
        .from('lancamentos')
        .update(updates)
        .in('id', selecionados);

      if (error) throw error;

      toast.success(`${selecionados.length} lançamentos atualizados!`);
      setBulkDialogOpen(false);
      setSelecionados([]);
      setModoSelecao(false);
      setBulkMetodo('pix');
      setBulkCartao('');
      fetchLancamentos();
      fetchCartoes();
    } catch (error) {
      toast.error('Erro ao atualizar lançamentos');
    } finally {
      setBulkSubmitting(false);
    }
  };


  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Lançamentos</h1>
            <p className="text-muted-foreground mt-1">
              Gerencie suas receitas e despesas
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar valor, descrição..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="pl-9 pr-9 w-48 sm:w-56 bg-card"
              />
              {searchValue && (
                <button
                  onClick={() => setSearchValue('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Select value={filtroTipo} onValueChange={(value: 'todos' | 'fixo' | 'variavel' | 'receita' | 'despesa') => setFiltroTipo(value)}>
              <SelectTrigger className="w-32 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="fixo">
                  <span className="flex items-center gap-2">
                    <Repeat className="h-3 w-3 text-primary" />
                    Fixos
                  </span>
                </SelectItem>
                <SelectItem value="variavel">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <ArrowDownRight className="h-3 w-3" />
                    Variáveis
                  </span>
                </SelectItem>
                <SelectItem value="receita">
                  <span className="flex items-center gap-2 text-income">
                    <ArrowUpRight className="h-3 w-3" />
                    Receitas
                  </span>
                </SelectItem>
                <SelectItem value="despesa">
                  <span className="flex items-center gap-2 text-expense">
                    <ArrowDownRight className="h-3 w-3" />
                    Despesas
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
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
            <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-display">
                    {editingLancamento ? 'Editar Lançamento' : 'Novo Lançamento'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tipo</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant={tipoLancamento === 'receita' ? 'default' : 'outline'}
                        className={cn(
                          "gap-2",
                          tipoLancamento === 'receita' && "bg-income hover:bg-income/90 text-white"
                        )}
                        onClick={() => {
                          setTipoLancamento('receita');
                          const cat = categorias.find(c => c.id === formData.categoria_id);
                          if (cat && cat.tipo !== 'receita') {
                            setFormData({ ...formData, categoria_id: '' });
                          }
                          setNovaCategoriaTipo('receita');
                        }}
                        disabled={!!editingLancamento}
                      >
                        <TrendingUp className="h-4 w-4" />
                        Receita
                      </Button>
                      <Button
                        type="button"
                        variant={tipoLancamento === 'despesa' ? 'default' : 'outline'}
                        className={cn(
                          "gap-2",
                          tipoLancamento === 'despesa' && "bg-expense hover:bg-expense/90 text-white"
                        )}
                        onClick={() => {
                          setTipoLancamento('despesa');
                          const cat = categorias.find(c => c.id === formData.categoria_id);
                          if (cat && cat.tipo !== 'despesa') {
                            setFormData({ ...formData, categoria_id: '' });
                          }
                          setNovaCategoriaTipo('despesa');
                        }}
                        disabled={!!editingLancamento}
                      >
                        <TrendingDown className="h-4 w-4" />
                        Despesa
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Categoria</Label>
                    <div className="flex gap-2">
                      <Popover open={categoriaComboOpen} onOpenChange={setCategoriaComboOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={categoriaComboOpen}
                            className="flex-1 justify-between bg-background font-normal"
                          >
                            {formData.categoria_id ? (
                              <span className={categorias.find(c => c.id === formData.categoria_id)?.tipo === 'receita' ? 'text-income' : 'text-expense'}>
                                {categorias.find(c => c.id === formData.categoria_id)?.nome} ({categorias.find(c => c.id === formData.categoria_id)?.tipo})
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Selecione uma categoria</span>
                            )}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-popover" align="start">
                          <Command>
                            <CommandInput placeholder="Pesquisar categoria..." />
                            <CommandList>
                              <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
                              <CommandGroup>
                                {categorias.filter(c => c.tipo === tipoLancamento).map((cat) => (
                                  <CommandItem
                                    key={cat.id}
                                    value={cat.nome}
                                    onSelect={() => {
                                      setFormData({ ...formData, categoria_id: cat.id });
                                      setCategoriaComboOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        formData.categoria_id === cat.id ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    <span className={cat.tipo === 'receita' ? 'text-income' : 'text-expense'}>
                                      {cat.nome} ({cat.tipo})
                                    </span>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <Dialog open={novaCategoriaOpen} onOpenChange={setNovaCategoriaOpen}>
                        <DialogTrigger asChild>
                          <Button type="button" variant="outline" size="icon" title="Nova categoria">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-card max-w-[90vw] sm:max-w-sm">
                          <DialogHeader>
                            <DialogTitle className="font-display">Nova Categoria</DialogTitle>
                          </DialogHeader>
                          <form onSubmit={handleCreateCategoria} className="space-y-4">
                            <div className="space-y-2">
                              <Label>Nome</Label>
                              <Input
                                placeholder="Ex: Alimentação, Salário..."
                                value={novaCategoriaNome}
                                onChange={(e) => setNovaCategoriaNome(e.target.value)}
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Tipo</Label>
                              <Select value={novaCategoriaTipo} onValueChange={(value: 'receita' | 'despesa') => setNovaCategoriaTipo(value)}>
                                <SelectTrigger className="bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-popover">
                                  <SelectItem value="receita">
                                    <span className="flex items-center gap-2 text-income">
                                      <TrendingUp className="h-4 w-4" />
                                      Receita
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="despesa">
                                    <span className="flex items-center gap-2 text-expense">
                                      <TrendingDown className="h-4 w-4" />
                                      Despesa
                                    </span>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <DialogFooter>
                              <Button type="submit" disabled={novaCategoriaSubmitting}>
                                {novaCategoriaSubmitting ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Salvando...
                                  </>
                                ) : (
                                  'Criar'
                                )}
                              </Button>
                            </DialogFooter>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>
                    {categorias.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        Nenhuma categoria cadastrada. Clique no + para criar.
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Valor</Label>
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
                    <Label>Data</Label>
                    <Input
                      type="date"
                      value={formData.data}
                      onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Descrição (opcional)</Label>
                    <Textarea
                      placeholder="Adicione uma descrição..."
                      value={formData.descricao}
                      onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                      rows={3}
                    />
                  </div>

                  {/* Opções de despesa - apenas para despesas */}
                  {tipoLancamento === 'despesa' && (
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
                            <RadioGroupItem value="pix" id="pix-lanc" />
                            <Label htmlFor="pix-lanc" className="flex items-center gap-1 cursor-pointer text-sm">
                              <Smartphone className="h-3.5 w-3.5 text-income" />
                              PIX
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="debito" id="debito-lanc" />
                            <Label htmlFor="debito-lanc" className="flex items-center gap-1 cursor-pointer text-sm">
                              <Wallet className="h-3.5 w-3.5 text-muted-foreground" />
                              Débito
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="dinheiro" id="dinheiro-lanc" />
                            <Label htmlFor="dinheiro-lanc" className="flex items-center gap-1 cursor-pointer text-sm">
                              <Banknote className="h-3.5 w-3.5 text-income" />
                              Dinheiro
                            </Label>
                          </div>
                          {cartoes.length > 0 && (
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="credito" id="credito-lanc" />
                              <Label htmlFor="credito-lanc" className="flex items-center gap-1 cursor-pointer text-sm">
                                <CreditCard className="h-3.5 w-3.5 text-primary" />
                                Crédito
                              </Label>
                            </div>
                          )}
                        </RadioGroup>
                      </div>

                      {/* Seleção do cartão */}
                      {gastoCartao && cartoes.length > 0 && (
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

                      {!editingLancamento && (
                        <>
                          {/* Despesa Fixa */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Repeat className="h-4 w-4 text-primary" />
                              <Label htmlFor="despesaFixa-lanc" className="cursor-pointer font-medium">
                                Despesa fixa mensal
                              </Label>
                            </div>
                            <Switch
                              id="despesaFixa-lanc"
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

                          {/* Parcelado */}
                          {!despesaFixa && (
                            <>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                                  <Label htmlFor="parcelado-lanc" className="cursor-pointer font-medium">
                                    Parcelado
                                  </Label>
                                </div>
                                <Switch
                                  id="parcelado-lanc"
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

                                  {formData.valor && parseFloat(formData.valor) > 0 && (
                                    <div className="text-sm text-muted-foreground bg-background p-2 rounded">
                                      <span className="font-medium text-foreground">{numeroParcelas}x</span> de{' '}
                                      <span className="font-semibold text-primary">
                                        {formatCurrency(parseFloat(formData.valor) / numeroParcelas)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  <DialogFooter>
                    <Button type="submit" disabled={submitting || categorias.length === 0}>
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Salvando...
                        </>
                      ) : editingLancamento ? (
                        'Atualizar'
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
          </div>
        </div>

        {/* Lancamentos List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="font-display">
              {MONTHS.find((m) => m.value === selectedMonth)?.label} de {selectedYear}
            </CardTitle>
            
            {/* Bulk selection controls */}
            {modoSelecao ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleTodosSelecionados}
                  className="text-sm"
                >
                  {todosDespesasSelecionados ? (
                    <><CheckSquare className="h-4 w-4 mr-1" /> Desmarcar todos</>
                  ) : (
                    <><Square className="h-4 w-4 mr-1" /> Selecionar todos</>
                  )}
                </Button>
                {selecionados.length > 0 && (
                  <span className="text-sm text-muted-foreground">
                    {selecionados.length} selecionado{selecionados.length > 1 ? 's' : ''} |{' '}
                    <span className="font-semibold text-expense">
                      Total: {formatCurrency(lancamentos.filter(l => selecionados.includes(l.id)).reduce((sum, l) => sum + Number(l.valor), 0))}
                    </span>
                  </span>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={cancelarSelecao}
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  disabled={selecionados.length === 0}
                  onClick={() => setBulkDialogOpen(true)}
                >
                  Definir Método
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModoSelecao(true)}
              >
                <CheckSquare className="h-4 w-4 mr-2" />
                Selecionar
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {/* Barra de Resumo dos Filtros */}
            {temFiltroAtivo && !loading && (
              <div className="flex items-center justify-between py-3 px-4 mb-4 bg-primary/5 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {quantidadeFiltrada} lançamento{quantidadeFiltrada !== 1 ? 's' : ''} encontrado{quantidadeFiltrada !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-muted-foreground block mb-0.5">Total</span>
                  <span className="text-base font-bold text-primary">
                    {formatCurrency(totalFiltrado)}
                  </span>
                </div>
              </div>
            )}
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredLancamentos.length > 0 ? (
              <div className="space-y-3">
                {filteredLancamentos.map((lancamento) => (
                  <div
                    key={lancamento.id}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors",
                      lancamento.grupo_recorrente_id && "border-l-4 border-l-primary/50",
                      modoSelecao && selecionados.includes(lancamento.id) && "ring-2 ring-primary bg-primary/5"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      {/* Checkbox para seleção - apenas despesas */}
                      {modoSelecao && lancamento.tipo === 'despesa' && (
                        <Checkbox
                          checked={selecionados.includes(lancamento.id)}
                          onCheckedChange={() => toggleSelecionado(lancamento.id)}
                          className="h-5 w-5"
                        />
                      )}
                      {/* Placeholder para receitas em modo seleção */}
                      {modoSelecao && lancamento.tipo === 'receita' && (
                        <div className="h-5 w-5" />
                      )}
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
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-foreground">
                            {lancamento.categorias?.nome || 'Sem categoria'}
                          </p>
                          {lancamento.grupo_recorrente_id && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-medium rounded bg-primary/10 text-primary">
                                    <Repeat className="h-3 w-3" />
                                    Recorrente
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Lançamento gerado automaticamente (recorrência ou parcelas)</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          {lancamento.cartao_id && lancamento.cartoes_credito && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <span 
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-medium rounded"
                                    style={{ 
                                      backgroundColor: `${lancamento.cartoes_credito.cor || 'hsl(var(--primary))'}20`,
                                      color: lancamento.cartoes_credito.cor || 'hsl(var(--primary))'
                                    }}
                                  >
                                    <CreditCard className="h-3 w-3" />
                                    {lancamento.cartoes_credito.nome}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Gasto no cartão {lancamento.cartoes_credito.nome}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          {!lancamento.cartao_id && lancamento.metodo_pagamento && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-medium rounded ${
                                    lancamento.metodo_pagamento === 'pix' || lancamento.metodo_pagamento === 'dinheiro'
                                      ? 'bg-income/10 text-income' 
                                      : 'bg-muted text-muted-foreground'
                                  }`}>
                                    {lancamento.metodo_pagamento === 'pix' ? (
                                      <Smartphone className="h-3 w-3" />
                                    ) : lancamento.metodo_pagamento === 'dinheiro' ? (
                                      <Banknote className="h-3 w-3" />
                                    ) : (
                                      <Wallet className="h-3 w-3" />
                                    )}
                                    {lancamento.metodo_pagamento === 'pix' ? 'PIX' : lancamento.metodo_pagamento === 'dinheiro' ? 'Dinheiro' : 'Débito'}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Pago via {lancamento.metodo_pagamento === 'pix' ? 'PIX' : lancamento.metodo_pagamento === 'dinheiro' ? 'Dinheiro' : 'Débito'}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {lancamento.descricao || format(parseLocalDate(lancamento.data), 'dd/MM/yyyy')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        {valorEditandoId === lancamento.id ? (
                          <div className="flex items-center gap-1">
                            <Input
                              autoFocus
                              value={valorEditandoTexto}
                              onChange={(e) => setValorEditandoTexto(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') salvarValorInline(lancamento);
                                if (e.key === 'Escape') cancelarEdicaoValor();
                              }}
                              className="h-8 w-24 text-right"
                              placeholder="0,00"
                            />
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              disabled={salvandoValor}
                              onClick={() => salvarValorInline(lancamento)}
                            >
                              {salvandoValor ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 text-income" />}
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={cancelarEdicaoValor}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => iniciarEdicaoValor(lancamento)}
                                  className={`font-semibold rounded px-1 -mx-1 hover:bg-primary/10 transition-colors ${
                                    lancamento.tipo === 'receita' ? 'text-income' : 'text-expense'
                                  }`}
                                >
                                  {lancamento.tipo === 'receita' ? '+' : '-'} {formatCurrency(Number(lancamento.valor))}
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Clique para ajustar o valor deste mês</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {format(parseLocalDate(lancamento.data), 'dd/MM/yyyy')}
                        </p>
                      </div>

                      <div className="flex gap-1">
                        {lancamento.grupo_recorrente_id && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  onClick={() => {
                                    setGrupoSelecionado(lancamento.grupo_recorrente_id);
                                    setEditarGrupoOpen(true);
                                  }}
                                >
                                  <Repeat className="h-4 w-4 text-primary" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Editar todos desta despesa fixa</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(lancamento)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Trash2 className="h-4 w-4 text-expense" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="bg-card max-w-[90vw] sm:max-w-lg">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir lançamento?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(lancamento.id)}
                                className="bg-expense hover:bg-expense/90"
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-32 items-center justify-center text-muted-foreground">
                {searchValue ? 'Nenhum lançamento encontrado para a pesquisa' : 'Nenhum lançamento encontrado para este período'}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dialog para editar despesas fixas em lote */}
        <EditarGrupoRecorrenteDialog
          open={editarGrupoOpen}
          onOpenChange={setEditarGrupoOpen}
          grupoId={grupoSelecionado}
          onSuccess={fetchLancamentos}
        />

        {/* Dialog para edição em massa de método de pagamento */}
        <Dialog open={bulkDialogOpen} onOpenChange={(open) => { setBulkDialogOpen(open); if (!open) { setBulkMetodo('pix'); setBulkCartao(''); } }}>
          <DialogContent className="bg-card max-w-[95vw] sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display">
                Definir Método de Pagamento
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {selecionados.length} lançamento{selecionados.length > 1 ? 's' : ''} selecionado{selecionados.length > 1 ? 's' : ''}
              </p>

              <div className="space-y-3">
                <Label className="font-medium">Método de pagamento</Label>
                <RadioGroup 
                  value={bulkMetodo} 
                  onValueChange={(value: 'pix' | 'debito' | 'credito' | 'dinheiro') => {
                    setBulkMetodo(value);
                    if (value !== 'credito') {
                      setBulkCartao('');
                    }
                  }}
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                    <RadioGroupItem value="pix" id="bulk-pix" />
                    <Label htmlFor="bulk-pix" className="flex items-center gap-2 cursor-pointer flex-1">
                      <Smartphone className="h-4 w-4 text-income" />
                      <span>PIX</span>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                    <RadioGroupItem value="debito" id="bulk-debito" />
                    <Label htmlFor="bulk-debito" className="flex items-center gap-2 cursor-pointer flex-1">
                      <Wallet className="h-4 w-4 text-muted-foreground" />
                      <span>Débito</span>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                    <RadioGroupItem value="dinheiro" id="bulk-dinheiro" />
                    <Label htmlFor="bulk-dinheiro" className="flex items-center gap-2 cursor-pointer flex-1">
                      <Banknote className="h-4 w-4 text-income" />
                      <span>Dinheiro</span>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                    <RadioGroupItem value="credito" id="bulk-credito" />
                    <Label htmlFor="bulk-credito" className="flex items-center gap-2 cursor-pointer flex-1">
                      <CreditCard className="h-4 w-4 text-primary" />
                      <span>Crédito</span>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Seleção do cartão - apenas se crédito */}
              {bulkMetodo === 'credito' && (
                <div className="space-y-2 pt-2 border-t">
                  <Label>Selecione o cartão</Label>
                  {cartoes.length > 0 ? (
                    <Select value={bulkCartao} onValueChange={setBulkCartao}>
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
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Nenhum cartão cadastrado. Cadastre um cartão primeiro.
                    </p>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={aplicarMetodoEmMassa} 
                disabled={bulkSubmitting || (bulkMetodo === 'credito' && !bulkCartao)}
              >
                {bulkSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Aplicando...
                  </>
                ) : (
                  'Aplicar'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
