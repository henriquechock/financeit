import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, Copy, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface CopiarOrcamentoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mesDestino: number;
  anoDestino: number;
  onSuccess?: () => void;
}

interface ProjecaoPreview {
  id: string;
  categoria_id: string;
  categoria_nome: string;
  valor_projetado: number;
  jaExiste: boolean;
}

const meses = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function CopiarOrcamentoDialog({ 
  open, 
  onOpenChange, 
  mesDestino, 
  anoDestino, 
  onSuccess 
}: CopiarOrcamentoDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [projecoesPreview, setProjecoesPreview] = useState<ProjecaoPreview[]>([]);
  const [sobrescrever, setSobrescrever] = useState(false);

  // Calcular mês anterior
  const mesAnterior = useMemo(() => {
    if (mesDestino === 1) {
      return { mes: 12, ano: anoDestino - 1 };
    }
    return { mes: mesDestino - 1, ano: anoDestino };
  }, [mesDestino, anoDestino]);

  useEffect(() => {
    if (open && user) {
      fetchProjecoesAnterior();
    }
  }, [open, user, mesDestino, anoDestino]);

  const fetchProjecoesAnterior = async () => {
    setLoading(true);
    
    // Buscar projeções do mês anterior e do mês destino
    const [anteriorRes, destinoRes, categoriasRes] = await Promise.all([
      supabase
        .from('projecoes')
        .select('*')
        .eq('usuario_id', user?.id)
        .eq('mes', mesAnterior.mes)
        .eq('ano', mesAnterior.ano),
      supabase
        .from('projecoes')
        .select('categoria_id')
        .eq('usuario_id', user?.id)
        .eq('mes', mesDestino)
        .eq('ano', anoDestino),
      supabase
        .from('categorias')
        .select('id, nome')
        .eq('usuario_id', user?.id)
    ]);

    if (anteriorRes.error || destinoRes.error || categoriasRes.error) {
      toast.error('Erro ao buscar dados');
      setLoading(false);
      return;
    }

    const categoriasMap = new Map(
      (categoriasRes.data || []).map(c => [c.id, c.nome])
    );

    const existentesSet = new Set(
      (destinoRes.data || []).map(p => p.categoria_id)
    );

    const preview: ProjecaoPreview[] = (anteriorRes.data || [])
      .filter(p => categoriasMap.has(p.categoria_id)) // Apenas categorias que ainda existem
      .map(p => ({
        id: p.id,
        categoria_id: p.categoria_id,
        categoria_nome: categoriasMap.get(p.categoria_id) || 'Desconhecida',
        valor_projetado: p.valor_projetado,
        jaExiste: existentesSet.has(p.categoria_id)
      }));

    setProjecoesPreview(preview);
    setLoading(false);
  };

  const handleCopiar = async () => {
    if (projecoesPreview.length === 0) return;

    setSubmitting(true);

    // Filtrar quais projeções copiar
    const aCopiar = sobrescrever 
      ? projecoesPreview 
      : projecoesPreview.filter(p => !p.jaExiste);

    if (aCopiar.length === 0) {
      toast.info('Todas as categorias já possuem orçamento. Ative "Sobrescrever" para atualizar.');
      setSubmitting(false);
      return;
    }

    // Preparar dados para upsert
    const dados = aCopiar.map(p => ({
      usuario_id: user?.id,
      categoria_id: p.categoria_id,
      mes: mesDestino,
      ano: anoDestino,
      valor_projetado: p.valor_projetado
    }));

    const { error } = await supabase
      .from('projecoes')
      .upsert(dados, {
        onConflict: 'usuario_id,categoria_id,mes,ano'
      });

    if (error) {
      toast.error('Erro ao copiar orçamentos');
      console.error(error);
    } else {
      toast.success(`${aCopiar.length} orçamento(s) copiado(s) com sucesso!`);
      onOpenChange(false);
      onSuccess?.();
    }

    setSubmitting(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const totalValor = projecoesPreview.reduce((sum, p) => sum + p.valor_projetado, 0);
  const qtdExistentes = projecoesPreview.filter(p => p.jaExiste).length;
  const qtdNovos = projecoesPreview.filter(p => !p.jaExiste).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card max-w-[95vw] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Copy className="h-5 w-5 text-primary" />
            Copiar Orçamento
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2 text-sm">
            <span className="font-medium">{meses[mesAnterior.mes - 1]}/{mesAnterior.ano}</span>
            <ArrowRight className="h-4 w-4" />
            <span className="font-medium text-primary">{meses[mesDestino - 1]}/{anoDestino}</span>
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : projecoesPreview.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">
              Nenhum orçamento encontrado em {meses[mesAnterior.mes - 1]}/{mesAnterior.ano}
            </p>
          </div>
        ) : (
          <>
            <ScrollArea className="max-h-[300px] pr-4">
              <div className="space-y-2">
                {projecoesPreview.map((item) => (
                  <div 
                    key={item.id} 
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg border",
                      item.jaExiste 
                        ? "bg-muted/50 border-yellow-500/30" 
                        : "bg-background border-border"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {item.jaExiste ? (
                        <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0" />
                      ) : (
                        <CheckCircle className="h-4 w-4 text-income shrink-0" />
                      )}
                      <span className="font-medium text-foreground truncate">
                        {item.categoria_nome}
                      </span>
                      {item.jaExiste && (
                        <span className="text-xs text-yellow-600 bg-yellow-500/10 px-2 py-0.5 rounded">
                          já existe
                        </span>
                      )}
                    </div>
                    <span className="text-muted-foreground font-mono text-sm">
                      {formatCurrency(item.valor_projetado)}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="border-t pt-4 space-y-4">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>
                  {projecoesPreview.length} categoria(s) • {qtdNovos} nova(s) • {qtdExistentes} existente(s)
                </span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(totalValor)}
                </span>
              </div>

              {qtdExistentes > 0 && (
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="sobrescrever" className="text-sm cursor-pointer">
                      Sobrescrever orçamentos existentes
                    </Label>
                  </div>
                  <Switch
                    id="sobrescrever"
                    checked={sobrescrever}
                    onCheckedChange={setSobrescrever}
                  />
                </div>
              )}
            </div>
          </>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleCopiar} 
            disabled={submitting || loading || projecoesPreview.length === 0}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Copiando...
              </>
            ) : (
              <>
                <Copy className="mr-2 h-4 w-4" />
                Copiar Orçamento
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
