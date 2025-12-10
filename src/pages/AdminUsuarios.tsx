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
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  UserCheck, 
  UserX, 
  Eye, 
  Loader2, 
  Mail, 
  Calendar,
  Receipt,
  RefreshCw,
  AlertCircle,
  Phone,
  Search
} from 'lucide-react';
import { format, differenceInDays, isPast, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';

interface UserProfile {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  tipo: 'admin' | 'user';
  status: string;
  criado_em: string;
  data_vencimento?: string;
  lancamentos_count?: number;
  ultimo_acesso?: string;
}

const getExpirationStatus = (dataVencimento: string | undefined) => {
  if (!dataVencimento) return { status: 'unknown', label: 'Sem data', daysLeft: 0 };
  
  const vencimento = new Date(dataVencimento);
  const hoje = new Date();
  const daysLeft = differenceInDays(vencimento, hoje);
  
  if (isPast(vencimento)) {
    return { status: 'expired', label: 'VENCIDO', daysLeft };
  } else if (daysLeft <= 7) {
    return { status: 'expiring', label: `Vence em ${daysLeft} dias`, daysLeft };
  }
  return { status: 'active', label: `Vence em ${daysLeft} dias`, daysLeft };
};

export default function AdminUsuarios() {
  const { profile: currentProfile } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    tipo: 'user' as 'admin' | 'user',
    status: 'ativo',
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);

    // Fetch all users
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('*')
      .order('criado_em', { ascending: false });

    if (error) {
      toast.error('Erro ao carregar usuários');
      setLoading(false);
      return;
    }

    // Fetch lancamentos count per user
    const { data: lancamentos } = await supabase
      .from('lancamentos')
      .select('usuario_id');

    // Fetch last access per user
    const { data: logs } = await supabase
      .from('log_acesso')
      .select('usuario_id, data_hora')
      .order('data_hora', { ascending: false });

    // Map counts and last access
    const lancamentosCount: Record<string, number> = {};
    lancamentos?.forEach((l) => {
      lancamentosCount[l.usuario_id] = (lancamentosCount[l.usuario_id] || 0) + 1;
    });

    const lastAccess: Record<string, string> = {};
    logs?.forEach((log) => {
      if (!lastAccess[log.usuario_id]) {
        lastAccess[log.usuario_id] = log.data_hora;
      }
    });

    const enrichedUsers = profiles?.map((user) => ({
      ...user,
      lancamentos_count: lancamentosCount[user.id] || 0,
      ultimo_acesso: lastAccess[user.id],
    })) || [];

    setUsers(enrichedUsers as UserProfile[]);
    setLoading(false);
  };

  const handleEdit = (user: UserProfile) => {
    setEditingUser(user);
    setFormData({
      nome: user.nome,
      email: user.email,
      tipo: user.tipo,
      status: user.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingUser) return;

    setSubmitting(true);

    const { error } = await supabase.rpc('admin_update_profile', {
      target_user_id: editingUser.id,
      new_nome: formData.nome,
      new_tipo: formData.tipo,
      new_status: formData.status,
      renovar_acesso: false,
    });

    if (error) {
      console.error('Error updating user:', error);
      toast.error('Erro ao atualizar usuário');
    } else {
      toast.success('Usuário atualizado!');
      setDialogOpen(false);
      fetchUsers();
    }

    setSubmitting(false);
    resetForm();
  };

  const toggleStatus = async (user: UserProfile) => {
    const newStatus = user.status === 'ativo' ? 'bloqueado' : 'ativo';

    const { error } = await supabase.rpc('admin_update_profile', {
      target_user_id: user.id,
      new_status: newStatus,
      renovar_acesso: false,
    });

    if (error) {
      console.error('Error toggling status:', error);
      toast.error('Erro ao atualizar status');
    } else {
      toast.success(`Usuário ${newStatus === 'ativo' ? 'ativado' : 'bloqueado'}!`);
      fetchUsers();
    }
  };

  const handleDelete = async (userId: string) => {
    const { error } = await supabase.rpc('admin_update_profile', {
      target_user_id: userId,
      new_status: 'bloqueado',
      renovar_acesso: false,
    });

    if (error) {
      console.error('Error deleting user:', error);
      toast.error('Erro ao desativar usuário');
    } else {
      toast.success('Usuário desativado!');
      fetchUsers();
    }
  };

  const handleRenovar = async (userId: string) => {
    const { error } = await supabase.rpc('admin_update_profile', {
      target_user_id: userId,
      renovar_acesso: true,
    });

    if (error) {
      console.error('Error renewing access:', error);
      toast.error('Erro ao renovar acesso');
    } else {
      toast.success('Acesso renovado por mais 30 dias!');
      fetchUsers();
    }
  };

  const resetForm = () => {
    setFormData({
      nome: '',
      email: '',
      tipo: 'user',
      status: 'ativo',
    });
    setEditingUser(null);
  };

  const filteredUsers = users.filter((user) => {
    const term = searchTerm.toLowerCase();
    return (
      user.nome.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      (user.telefone && user.telefone.toLowerCase().includes(term))
    );
  });

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Gerenciar Usuários</h1>
            <p className="text-muted-foreground mt-1">
              Visualize e gerencie todos os usuários do sistema
            </p>
          </div>
        </div>

        {/* Users List */}
        <Card>
          <CardHeader className="space-y-4">
            <CardTitle className="font-display">Usuários ({filteredUsers.length})</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por nome, email ou telefone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : users.length > 0 ? (
              <div className="space-y-4">
                {filteredUsers.map((user) => {
                  const expirationStatus = getExpirationStatus(user.data_vencimento);
                  const isExpired = expirationStatus.status === 'expired';
                  const isExpiring = expirationStatus.status === 'expiring';
                  
                  return (
                  <div
                    key={user.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg transition-colors gap-4 ${
                      isExpired 
                        ? 'bg-expense/10 border border-expense/30' 
                        : 'bg-muted/50 hover:bg-muted'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-full font-semibold ${
                        user.status === 'ativo' 
                          ? 'bg-income/10 text-income' 
                          : 'bg-expense/10 text-expense'
                      }`}>
                        {user.nome.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-foreground">{user.nome}</p>
                          <Badge variant={user.tipo === 'admin' ? 'default' : 'secondary'}>
                            {user.tipo}
                          </Badge>
                          <Badge variant={user.status === 'ativo' ? 'outline' : 'destructive'}>
                            {user.status}
                          </Badge>
                          {isExpired ? (
                            <Badge variant="destructive" className="animate-pulse">
                              <AlertCircle className="mr-1 h-3 w-3" />
                              VENCIDO
                            </Badge>
                          ) : isExpiring ? (
                            <Badge className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30">
                              {expirationStatus.label}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {user.email}
                          </span>
                          {user.telefone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {user.telefone}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Receipt className="h-3 w-3" />
                            {user.lancamentos_count} lançamentos
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Criado: {format(new Date(user.criado_em), "dd/MM/yyyy", { locale: ptBR })}
                          </span>
                          {user.data_vencimento && (
                            <span className={`flex items-center gap-1 ${isExpired ? 'text-expense font-medium' : ''}`}>
                              ⏰ Vence: {format(new Date(user.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}
                            </span>
                          )}
                          {user.ultimo_acesso && (
                            <span>
                              Último acesso: {format(new Date(user.ultimo_acesso), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRenovar(user.id)}
                        className="text-income border-income/30 hover:bg-income/10"
                      >
                        <RefreshCw className="mr-1 h-4 w-4" />
                        Renovar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleStatus(user)}
                        disabled={user.id === currentProfile?.id}
                      >
                        {user.status === 'ativo' ? (
                          <>
                            <UserX className="mr-1 h-4 w-4" />
                            Bloquear
                          </>
                        ) : (
                          <>
                            <UserCheck className="mr-1 h-4 w-4" />
                            Ativar
                          </>
                        )}
                      </Button>
                      <Dialog open={dialogOpen && editingUser?.id === user.id} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" onClick={() => handleEdit(user)}>
                            <Pencil className="mr-1 h-4 w-4" />
                            Editar
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-card">
                          <DialogHeader>
                            <DialogTitle className="font-display">Editar Usuário</DialogTitle>
                          </DialogHeader>
                          <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                              <Label>Nome</Label>
                              <Input
                                value={formData.nome}
                                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Email</Label>
                              <Input value={formData.email} disabled className="bg-muted" />
                              <p className="text-xs text-muted-foreground">
                                O email não pode ser alterado
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label>Tipo</Label>
                              <Select 
                                value={formData.tipo} 
                                onValueChange={(value: 'admin' | 'user') => setFormData({ ...formData, tipo: value })}
                                disabled={editingUser?.id === currentProfile?.id}
                              >
                                <SelectTrigger className="bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-popover">
                                  <SelectItem value="user">Usuário</SelectItem>
                                  <SelectItem value="admin">Administrador</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Status</Label>
                              <Select 
                                value={formData.status} 
                                onValueChange={(value) => setFormData({ ...formData, status: value })}
                                disabled={editingUser?.id === currentProfile?.id}
                              >
                                <SelectTrigger className="bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-popover">
                                  <SelectItem value="ativo">Ativo</SelectItem>
                                  <SelectItem value="bloqueado">Bloqueado</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <DialogFooter>
                              <Button type="submit" disabled={submitting}>
                                {submitting ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Salvando...
                                  </>
                                ) : (
                                  'Salvar'
                                )}
                              </Button>
                            </DialogFooter>
                          </form>
                        </DialogContent>
                      </Dialog>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-expense"
                            disabled={user.id === currentProfile?.id}
                          >
                            <Trash2 className="mr-1 h-4 w-4" />
                            Excluir
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-card">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação irá desativar o usuário. Os dados serão mantidos para histórico.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(user.id)}
                              className="bg-expense hover:bg-expense/90"
                            >
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-32 items-center justify-center text-muted-foreground">
                Nenhum usuário encontrado
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
