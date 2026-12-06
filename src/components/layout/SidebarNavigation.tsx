import type { CSSProperties } from 'react';
import { NavLink } from 'react-router-dom';
import { CreditCard, FileText, LayoutDashboard, Receipt, Shield, Tags, Target, Users } from 'lucide-react';

const userLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', accent: '217 96% 76%' },
  { to: '/lancamentos', icon: Receipt, label: 'Lançamentos', accent: '166 72% 66%' },
  { to: '/categorias', icon: Tags, label: 'Categorias', accent: '258 92% 80%' },
  { to: '/orcamento', icon: Target, label: 'Orçamento', accent: '39 96% 70%' },
  { to: '/cartoes', icon: CreditCard, label: 'Cartões', accent: '330 88% 78%' },
  { to: '/relatorios', icon: FileText, label: 'Relatórios', accent: '192 88% 70%' },
];

const adminLinks = [
  { to: '/admin', icon: Shield, label: 'Painel Admin', accent: '258 92% 80%', end: true },
  { to: '/admin/usuarios', icon: Users, label: 'Usuários', accent: '217 96% 76%' },
];

function SidebarLinks({ links, onNavigate }: {
  links: Array<(typeof userLinks)[number] & { end?: boolean }>;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      {links.map(({ to, icon: Icon, label, accent, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className="sidebar-link"
          style={{ '--nav-accent': accent } as CSSProperties}
        >
          <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </div>
  );
}

export function SidebarNavigation({ isAdmin, onNavigate }: {
  isAdmin: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Menu principal" className="flex-1 overflow-y-auto p-4">
      <SidebarLinks links={userLinks} onNavigate={onNavigate} />
      {isAdmin && (
        <div className="mt-4 border-t border-sidebar-border pt-4">
          <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/65">
            Administração
          </p>
          <SidebarLinks links={adminLinks} onNavigate={onNavigate} />
        </div>
      )}
    </nav>
  );
}
