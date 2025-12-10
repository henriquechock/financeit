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
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';

interface Categoria {
  id: string;
  nome: string;
  tipo: string;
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
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    categoria_id: '',
    valor: '',
    data: format(new Date(), 'yyyy-MM-dd'),
    descricao: '',
  });

  useEffect(() => {
    if (user && open) {
      fetchCategorias();
    }
  }, [user, open]);

  useEffect(() => {
    if (open) {
      setFormData({
        categoria_id: '',
        valor: '',
        data: format(new Date(), 'yyyy-MM-dd'),
        descricao: '',
      });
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

    setSubmitting(true);

    const { error } = await supabase
      .from('lancamentos')
      .insert({
        usuario_id: user?.id,
        categoria_id: formData.categoria_id,
        tipo,
        valor: parseFloat(formData.valor),
        data: formData.data,
        descricao: formData.descricao || null,
      });

    if (error) {
      toast.error('Erro ao criar lançamento');
    } else {
      toast.success(`${tipo === 'receita' ? 'Receita' : 'Despesa'} criada!`);
      onOpenChange(false);
      onSuccess?.();
    }

    setSubmitting(false);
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
              rows={2}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting || categorias.length === 0}>
              {submitting ? (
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
  );
}
