import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Repeat, Trash2, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { parseLocalDate } from '@/lib/utils';

interface Categoria {
  id: string;
  nome: string;
  tipo: string;
}

interface LancamentoGrupo {
  id: string;
  valor: number;
  data: string;
  descricao: string | null;
  categoria_id: string | null;
  categorias: { nome: string } | null;
}

interface EditarGrupoRecorrenteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  grupoId: string | null;
  onSuccess?: () => void;
}

export function EditarGrupoRecorrenteDialog({ 
  open, 
  onOpenChange, 
  grupoId,
  onSuccess 
}: EditarGrupoRecorrenteDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lancamentos, setLancamentos] = useState<LancamentoGrupo[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  
  const [formData, setFormData] = useState({
    categoria_id: '',
    valor: '',
    descricao: '',
  });

  useEffect(() => {
    if (open && grupoId && user) {
      fetchLancamentos();
      fetchCategorias();
    }
  }, [open, grupoId, user]);

  const fetchLancamentos = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('lancamentos')
      .select('id, valor, data, descricao, categoria_id, categorias(nome)')
      .eq('usuario_id', user?.id)
      .eq('grupo_recorrente_id', grupoId)
      .order('data', { ascending: true });

    if (!error && data) {
      setLancamentos(data as LancamentoGrupo[]);
      if (data.length > 0) {
        const primeiro = data[0];
        setFormData({
          categoria_id: primeiro.categoria_id || '',
          valor: String(primeiro.valor),
          descricao: primeiro.descricao || '',
        });
      }
    }
    setLoading(false);
  };

  const fetchCategorias = async () => {
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .eq('usuario_id', user?.id)
      .eq('tipo', 'despesa')
      .order('nome');

    if (!error && data) {
      setCategorias(data);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.categoria_id) {
      toast.error('Selecione uma categoria');
      return;
    }

    if (!formData.valor || !Number.isFinite(Number(formData.valor)) || Number(formData.valor) <= 0) {
      toast.error('Informe um valor válido');
      return;
    }

    setSubmitting(true);

    try {
      // Atualizar todos os lançamentos do grupo
      const { error } = await supabase
        .from('lancamentos')
        .update({
          categoria_id: formData.categoria_id,
          valor: parseFloat(formData.valor),
          descricao: formData.descricao || null,
        })
        .eq('grupo_recorrente_id', grupoId)
        .eq('usuario_id', user?.id);

      if (error) throw error;

      toast.success(`${lancamentos.length} lançamentos atualizados!`);
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao atualizar lançamentos');
    }

    setSubmitting(false);
  };

  const handleDeleteAll = async () => {
    setDeleting(true);

    try {
      const { error } = await supabase
        .from('lancamentos')
        .delete()
        .eq('grupo_recorrente_id', grupoId)
        .eq('usuario_id', user?.id);

      if (error) throw error;

      toast.success(`${lancamentos.length} lançamentos excluídos!`);
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao excluir lançamentos');
    }

    setDeleting(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const primeiroLancamento = lancamentos[0];
  const ultimoLancamento = lancamentos[lancamentos.length - 1];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card max-w-[95vw] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Repeat className="h-5 w-5 text-primary" />
            Editar Despesa Fixa
          </DialogTitle>
          <DialogDescription>
            Edite todos os lançamentos desta despesa fixa de uma vez
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : lancamentos.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            Nenhum lançamento encontrado neste grupo.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Resumo do grupo */}
            <div className="p-3 rounded-lg bg-muted/50 border space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total de lançamentos:</span>
                <span className="font-medium">{lancamentos.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Período:</span>
                <span className="font-medium">
                  {primeiroLancamento && format(parseLocalDate(primeiroLancamento.data), 'MM/yyyy')} 
                  {' → '}
                  {ultimoLancamento && format(parseLocalDate(ultimoLancamento.data), 'MM/yyyy')}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Valor total:</span>
                <span className="font-semibold text-expense">
                  {formatCurrency(lancamentos.reduce((sum, l) => sum + Number(l.valor), 0))}
                </span>
              </div>
            </div>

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
            </div>

            <div className="space-y-2">
              <Label>Novo valor mensal</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0,00"
                value={formData.valor}
                onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
                required
              />
              {formData.valor && parseFloat(formData.valor) > 0 && (
                <p className="text-xs text-muted-foreground">
                  Novo total: {formatCurrency(parseFloat(formData.valor) * lancamentos.length)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea
                placeholder="Adicione uma descrição..."
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                rows={2}
              />
            </div>

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="outline" className="text-expense border-expense/30 hover:bg-expense/10">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Excluir todos
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card max-w-[90vw] sm:max-w-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-expense" />
                      Excluir todos os lançamentos?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Isso irá excluir permanentemente <strong>{lancamentos.length} lançamentos</strong> desta despesa fixa. Esta ação não pode ser desfeita.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteAll}
                      disabled={deleting}
                      className="bg-expense hover:bg-expense/90"
                    >
                      {deleting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Excluindo...
                        </>
                      ) : (
                        'Excluir todos'
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Atualizando...
                  </>
                ) : (
                  `Atualizar ${lancamentos.length} lançamentos`
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
