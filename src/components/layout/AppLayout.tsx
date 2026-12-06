import { ReactNode, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { AppSidebar } from './AppSidebar';
import { MobileHeader } from './MobileHeader';
import { MobileSidebar } from './MobileSidebar';
import { FloatingActionButton } from '@/components/FloatingActionButton';
import { QuickLancamentoDialog } from '@/components/QuickLancamentoDialog';
import { Loader2 } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

interface AppLayoutProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function AppLayout({ children, requireAdmin = false }: AppLayoutProps) {
  const { user, profile, loading, isAdmin, signOut } = useAuth();
  const isMobile = useIsMobile();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickDialogOpen, setQuickDialogOpen] = useState(false);
  const [quickDialogTipo, setQuickDialogTipo] = useState<'receita' | 'despesa'>('despesa');

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!profile || profile.status !== 'ativo' || (profile.tipo !== 'admin' && (!profile.data_vencimento || Date.parse(profile.data_vencimento) <= Date.now()))) {
    return <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"><h1 className="text-xl font-semibold">Acesso indisponível</h1><p>Seu acesso está bloqueado, vencido ou não foi possível verificar seu cadastro. Entre em contato com o suporte.</p><button className="underline" onClick={() => void signOut()}>Sair da conta</button></div>;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleNewReceita = () => {
    setQuickDialogTipo('receita');
    setQuickDialogOpen(true);
  };

  const handleNewDespesa = () => {
    setQuickDialogTipo('despesa');
    setQuickDialogOpen(true);
  };

  const handleSuccess = () => {
    // Reload page to refresh data
    window.location.reload();
  };

  // Only show FAB on non-admin pages
  const showFab = !location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen bg-background">
      {isMobile ? (
        <>
          <MobileHeader onMenuClick={() => setSidebarOpen(true)} />
          <MobileSidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
          <main className="pt-[calc(3.5rem+env(safe-area-inset-top))] min-h-screen p-4 pb-24">
            {children}
          </main>
        </>
      ) : (
        <>
          <AppSidebar />
          <main className="ml-64 min-h-screen p-8 pb-24">
            {children}
          </main>
        </>
      )}

      {showFab && (
        <FloatingActionButton 
          onNewReceita={handleNewReceita}
          onNewDespesa={handleNewDespesa}
        />
      )}

      <QuickLancamentoDialog
        open={quickDialogOpen}
        onOpenChange={setQuickDialogOpen}
        tipo={quickDialogTipo}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
