import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Tag, TrendingUp, TrendingDown, Loader2, Target, Repeat, Activity, Home, ShoppingBag, PiggyBank, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { OrcamentoDialog } from '@/components/OrcamentoDialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface Categoria {
  id: string;
  nome: string;
  tipo: string;
  natureza: string;
  grupo_50_30_20?: string | null;
  criado_em: string;
}

export default function Categorias() {
  const { user } = useAuth();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orcamentoDialogOpen, setOrcamentoDialogOpen] = useState(false);
  const [selectedCategoria, setSelectedCategoria] = useState<Categoria | null>(null);

  // Form state
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<'receita' | 'despesa'>('despesa');
  const [natureza, setNatureza] = useState<'fixa' | 'variavel'>('variavel');
  const [grupo503020, setGrupo503020] = useState<'necessidade' | 'desejo' | 'poupanca' | null>(null);
  const [classifying, setClassifying] = useState(false);

  useEffect(() => {
    if (user) {
      fetchCategorias();
    }
  }, [user]);

  const fetchCategorias = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .eq('usuario_id', user?.id)
      .order('tipo')
      .order('nome');

    if (!error && data) {
      setCategorias(data);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!nome.trim()) {
      toast.error('Informe o nome da categoria');
      return;
    }

    if (!tipo) {
      toast.error('Selecione o tipo da categoria');
      return;
    }

    setSubmitting(true);

    if (editingCategoria) {
      const { error } = await supabase
        .from('categorias')
        .update({ nome: nome.trim(), tipo, natureza, grupo_50_30_20: grupo503020 })
        .eq('id', editingCategoria.id);

      if (error) {
        toast.error('Erro ao atualizar categoria');
      } else {
        toast.success('Categoria atualizada!');
        setDialogOpen(false);
        fetchCategorias();
      }
    } else {
      const { error } = await supabase
        .from('categorias')
        .insert({ 
          usuario_id: user?.id,
          nome: nome.trim(), 
          tipo,
          natureza,
          grupo_50_30_20: grupo503020
        });

      if (error) {
        toast.error('Erro ao criar categoria');
      } else {
        toast.success('Categoria criada!');
        setDialogOpen(false);
        fetchCategorias();
      }
    }

    setSubmitting(false);
    resetForm();
  };

  const handleEdit = (categoria: Categoria) => {
    setEditingCategoria(categoria);
    setNome(categoria.nome);
    setTipo(categoria.tipo as 'receita' | 'despesa');
    setNatureza((categoria.natureza as 'fixa' | 'variavel') || 'variavel');
    setGrupo503020((categoria.grupo_50_30_20 as 'necessidade' | 'desejo' | 'poupanca') || null);
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('categorias').delete().eq('id', id);

    if (error) {
      if (error.message.includes('violates foreign key')) {
        toast.error('Não é possível excluir categoria com lançamentos vinculados');
      } else {
        toast.error('Erro ao excluir categoria');
      }
    } else {
      toast.success('Categoria excluída!');
      fetchCategorias();
    }
  };

  const resetForm = () => {
    setNome('');
    setTipo('despesa');
    setNatureza('variavel');
    setGrupo503020(null);
    setEditingCategoria(null);
  };

  const classifyWithAI = async () => {
    if (!nome.trim()) {
      toast.error('Informe o nome da categoria primeiro');
      return;
    }
    
    setClassifying(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/classificar-categoria`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ nome: nome.trim() }),
      });
      
      if (!response.ok) {
        throw new Error('Erro ao classificar');
      }
      
      const data = await response.json();
      if (data.grupo) {
        setGrupo503020(data.grupo as 'necessidade' | 'desejo' | 'poupanca');
        toast.success(`Classificado como: ${getGrupoLabel(data.grupo)}`);
      }
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível classificar automaticamente');
    }
    setClassifying(false);
  };

  const getGrupoLabel = (grupo: string | null) => {
    switch (grupo) {
      case 'necessidade': return 'Necessidade (50%)';
      case 'desejo': return 'Desejo (30%)';
      case 'poupanca': return 'Poupança (20%)';
      default: return 'Não classificado';
    }
  };

  const getGrupoBadge = (grupo: string | null) => {
    switch (grupo) {
      case 'necessidade':
        return (
          <Badge variant="outline" className="text-xs border-blue-500 text-blue-500">
            <Home className="h-3 w-3 mr-1" />50%
          </Badge>
        );
      case 'desejo':
        return (
          <Badge variant="outline" className="text-xs border-purple-500 text-purple-500">
            <ShoppingBag className="h-3 w-3 mr-1" />30%
          </Badge>
        );
      case 'poupanca':
        return (
          <Badge variant="outline" className="text-xs border-green-500 text-green-500">
            <PiggyBank className="h-3 w-3 mr-1" />20%
          </Badge>
        );
      default:
        return null;
    }
  };

  const handleOrcamento = (categoria: Categoria) => {
    setSelectedCategoria(categoria);
    setOrcamentoDialogOpen(true);
  };

  const categoriasReceita = categorias.filter((c) => c.tipo === 'receita');
  const categoriasDespesa = categorias.filter((c) => c.tipo === 'despesa');

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Categorias</h1>
            <p className="text-muted-foreground mt-1">
              Organize seus lançamentos por categorias
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Nova Categoria
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card max-w-[95vw] sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-display">
                  {editingCategoria ? 'Editar Categoria' : 'Nova Categoria'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome</Label>
                  <Input
                    placeholder="Ex: Alimentação, Salário..."
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <Select value={tipo} onValueChange={(value: 'receita' | 'despesa') => setTipo(value)}>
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
                <div className="space-y-2">
                  <Label>Natureza</Label>
                  <Select value={natureza} onValueChange={(value: 'fixa' | 'variavel') => setNatureza(value)}>
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover">
                      <SelectItem value="fixa">
                        <span className="flex items-center gap-2">
                          <Repeat className="h-4 w-4 text-primary" />
                          Fixa
                        </span>
                      </SelectItem>
                      <SelectItem value="variavel">
                        <span className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-muted-foreground" />
                          Variável
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {tipo === 'despesa' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Classificação 50-30-20</Label>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={classifyWithAI}
                        disabled={classifying || !nome.trim()}
                      >
                        {classifying ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-1" />
                            Auto
                          </>
                        )}
                      </Button>
                    </div>
                    <Select 
                      value={grupo503020 || 'none'} 
                      onValueChange={(value) => setGrupo503020(value === 'none' ? null : value as 'necessidade' | 'desejo' | 'poupanca')}
                    >
                      <SelectTrigger className="bg-background">
                        <SelectValue placeholder="Selecione o grupo" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        <SelectItem value="none">
                          <span className="text-muted-foreground">Não classificado</span>
                        </SelectItem>
                        <SelectItem value="necessidade">
                          <span className="flex items-center gap-2 text-blue-500">
                            <Home className="h-4 w-4" />
                            Necessidade (50%)
                          </span>
                        </SelectItem>
                        <SelectItem value="desejo">
                          <span className="flex items-center gap-2 text-purple-500">
                            <ShoppingBag className="h-4 w-4" />
                            Desejo (30%)
                          </span>
                        </SelectItem>
                        <SelectItem value="poupanca">
                          <span className="flex items-center gap-2 text-green-500">
                            <PiggyBank className="h-4 w-4" />
                            Poupança (20%)
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Clique em "Auto" para classificar automaticamente com IA
                    </p>
                  </div>
                )}
                <DialogFooter>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Salvando...
                      </>
                    ) : editingCategoria ? (
                      'Atualizar'
                    ) : (
                      'Criar'
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Categories Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Receitas */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2 text-income">
                <TrendingUp className="h-5 w-5" />
                Receitas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : categoriasReceita.length > 0 ? (
                <div className="space-y-2">
                  {categoriasReceita.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 rounded-lg bg-income-muted hover:bg-income/10 transition-colors gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Tag className="h-4 w-4 text-income shrink-0" />
                        <span className="font-medium text-foreground truncate">{cat.nome}</span>
                        <Badge variant={cat.natureza === 'fixa' ? 'default' : 'secondary'} className="text-xs shrink-0">
                          {cat.natureza === 'fixa' ? (
                            <><Repeat className="h-3 w-3 mr-1" />Fixa</>
                          ) : (
                            <><Activity className="h-3 w-3 mr-1" />Var.</>
                          )}
                        </Badge>
                      </div>
                      <div className="flex gap-1 shrink-0 self-end sm:self-auto">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOrcamento(cat)}>
                              <Target className="h-4 w-4 text-primary" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Definir orçamento</TooltipContent>
                        </Tooltip>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(cat)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Trash2 className="h-4 w-4 text-expense" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="bg-card max-w-[90vw] sm:max-w-lg">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir categoria?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Lançamentos vinculados ficarão sem categoria.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(cat.id)}
                                className="bg-expense hover:bg-expense/90"
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-24 items-center justify-center text-muted-foreground">
                  Nenhuma categoria de receita
                </div>
              )}
            </CardContent>
          </Card>

          {/* Despesas */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2 text-expense">
                <TrendingDown className="h-5 w-5" />
                Despesas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : categoriasDespesa.length > 0 ? (
                <div className="space-y-2">
                  {categoriasDespesa.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-col p-3 rounded-lg bg-expense-muted hover:bg-expense/10 transition-colors gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Tag className="h-4 w-4 text-expense shrink-0" />
                          <span className="font-medium text-foreground truncate">{cat.nome}</span>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOrcamento(cat)}>
                                <Target className="h-4 w-4 text-primary" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Definir orçamento</TooltipContent>
                          </Tooltip>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(cat)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Trash2 className="h-4 w-4 text-expense" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="bg-card max-w-[90vw] sm:max-w-lg">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Excluir categoria?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Esta ação não pode ser desfeita. Lançamentos vinculados ficarão sem categoria.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(cat.id)}
                                  className="bg-expense hover:bg-expense/90"
                                >
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap pl-6">
                        <Badge variant={cat.natureza === 'fixa' ? 'default' : 'secondary'} className="text-xs">
                          {cat.natureza === 'fixa' ? (
                            <><Repeat className="h-3 w-3 mr-1" />Fixa</>
                          ) : (
                            <><Activity className="h-3 w-3 mr-1" />Var.</>
                          )}
                        </Badge>
                        {getGrupoBadge(cat.grupo_50_30_20)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-24 items-center justify-center text-muted-foreground">
                  Nenhuma categoria de despesa
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Orçamento Dialog */}
        {selectedCategoria && (
          <OrcamentoDialog
            open={orcamentoDialogOpen}
            onOpenChange={setOrcamentoDialogOpen}
            categoriaId={selectedCategoria.id}
            categoriaNome={selectedCategoria.nome}
          />
        )}
      </div>
    </AppLayout>
  );
}
