import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, DollarSign, ToggleLeft } from 'lucide-react';

interface ConfigRendaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: () => void;
}

export function ConfigRendaDialog({ open, onOpenChange, onSave }: ConfigRendaDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rendaMensal, setRendaMensal] = useState('');
  const [usarRendaFixa, setUsarRendaFixa] = useState(false);

  useEffect(() => {
    if (open && user) {
      fetchConfig();
    }
  }, [open, user]);

  const fetchConfig = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('configuracoes_usuario')
      .select('*')
      .eq('usuario_id', user?.id)
      .maybeSingle();

    if (!error && data) {
      setRendaMensal(data.renda_mensal_fixa?.toString() || '');
      setUsarRendaFixa(data.usar_renda_fixa || false);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!user) return;
    
    setSaving(true);
    
    const configData = {
      usuario_id: user.id,
      renda_mensal_fixa: parseFloat(rendaMensal) || 0,
      usar_renda_fixa: usarRendaFixa,
    };

    // Try to update first, if no rows affected, insert
    const { data: existing } = await supabase
      .from('configuracoes_usuario')
      .select('id')
      .eq('usuario_id', user.id)
      .maybeSingle();

    let error;
    if (existing) {
      const result = await supabase
        .from('configuracoes_usuario')
        .update(configData)
        .eq('usuario_id', user.id);
      error = result.error;
    } else {
      const result = await supabase
        .from('configuracoes_usuario')
        .insert(configData);
      error = result.error;
    }

    if (error) {
      toast.error('Erro ao salvar configurações');
      console.error(error);
    } else {
      toast.success('Configurações salvas!');
      onOpenChange(false);
      onSave?.();
    }
    
    setSaving(false);
  };

  const formatCurrencyInput = (value: string) => {
    // Remove non-numeric characters except decimal point
    const numericValue = value.replace(/[^\d.,]/g, '').replace(',', '.');
    setRendaMensal(numericValue);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card max-w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Configurar Renda
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="renda">Renda Mensal Fixa</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  R$
                </span>
                <Input
                  id="renda"
                  type="text"
                  inputMode="decimal"
                  placeholder="5.000,00"
                  value={rendaMensal}
                  onChange={(e) => formatCurrencyInput(e.target.value)}
                  className="pl-10"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Informe sua renda líquida mensal para cálculo dos percentuais
              </p>
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
              <div className="space-y-0.5">
                <Label htmlFor="usar-fixa" className="cursor-pointer">
                  Usar renda fixa
                </Label>
                <p className="text-xs text-muted-foreground">
                  {usarRendaFixa 
                    ? 'Usando valor fixo configurado' 
                    : 'Usando soma das receitas do mês'}
                </p>
              </div>
              <Switch
                id="usar-fixa"
                checked={usarRendaFixa}
                onCheckedChange={setUsarRendaFixa}
              />
            </div>

            <div className="p-4 rounded-lg border border-border bg-muted/30">
              <h4 className="font-medium text-sm mb-2">Como funciona:</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• <strong>Renda fixa:</strong> Usa o valor informado acima</li>
                <li>• <strong>Receitas do mês:</strong> Usa a soma das receitas cadastradas</li>
              </ul>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              'Salvar'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
