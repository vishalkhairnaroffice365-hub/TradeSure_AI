import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  CheckCheck,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  FileStack,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { TradeSureLogo } from '@/components/brand/TradeSureLogo';
import { ModalDialog } from '@/components/ui/Primitives';
import { ROLE_LABELS } from '@/constants/roles';
import { useAuth } from '@/features/auth/AuthContext';
import { cn, formatDateTimeIst, getInitials } from '@/lib/formatters';
import { tradeSureRepo } from '@/services/repositories';
import type { UserRole } from '@/types/domain';

interface NavItemConfig {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badgeKey?: 'exceptions' | 'assigned' | 'approvals';
}

interface NavGroupConfig {
  group: string;
  items: NavItemConfig[];
}

const NAV_GROUPS: NavGroupConfig[] = [
  {
    group: 'MAIN WORKSPACE',
    items: [
      {
        label: 'Overview',
        to: '/dashboard',
        icon: LayoutDashboard,
        roles: ['ANALYST', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
      },
    ],
  },
  {
    group: 'TRADE OPERATIONS',
    items: [
      {
        label: 'Trade Book',
        to: '/trades',
        icon: FolderKanban,
        roles: ['ANALYST', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
      },
      {
        label: 'Document Center',
        to: '/documents',
        icon: FileStack,
        roles: ['ANALYST', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
      },
      {
        label: 'Extraction Review',
        to: '/extraction-review',
        icon: FileSearch,
        roles: ['ANALYST', 'SUPERVISOR', 'AUDITOR'],
      },
      {
        label: 'Trade Matching',
        to: '/matching',
        icon: ArrowLeftRight,
        roles: ['ANALYST', 'SUPERVISOR', 'AUDITOR'],
      },
      {
        label: 'Settlement Readiness',
        to: '/settlement',
        icon: ShieldCheck,
        roles: ['ANALYST', 'SUPERVISOR', 'AUDITOR'],
      },
    ],
  },
  {
    group: 'EXCEPTION MANAGEMENT',
    items: [
      {
        label: 'Exception Queue',
        to: '/exceptions',
        icon: AlertTriangle,
        roles: ['ANALYST', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
        badgeKey: 'exceptions',
      },
      {
        label: 'My Assigned Cases',
        to: '/exceptions/assigned',
        icon: CheckSquare,
        roles: ['ANALYST', 'SUPERVISOR'],
        badgeKey: 'assigned',
      },
      {
        label: 'Approval Queue',
        to: '/approvals',
        icon: CheckCheck,
        roles: ['ANALYST', 'SUPERVISOR', 'AUDITOR'],
        badgeKey: 'approvals',
      },
    ],
  },
  {
    group: 'INTELLIGENCE & REPORTING',
    items: [
      {
        label: 'AI Investigation',
        to: '/investigation',
        icon: Sparkles,
        roles: ['ANALYST', 'SUPERVISOR', 'AUDITOR'],
      },
      {
        label: 'Reports',
        to: '/reports',
        icon: BarChart3,
        roles: ['ANALYST', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
      },
    ],
  },
  {
    group: 'ADMINISTRATION',
    items: [
      {
        label: 'Counterparties & SSI',
        to: '/counterparties',
        icon: Building2,
        roles: ['ANALYST', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
      },
      {
        label: 'User Management',
        to: '/users',
        icon: Users,
        roles: ['SUPERVISOR', 'ADMIN', 'AUDITOR'],
      },
      {
        label: 'Audit Log',
        to: '/audit',
        icon: Activity,
        roles: ['ANALYST', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
      },
      {
        label: 'Settings',
        to: '/settings',
        icon: Settings,
        roles: ['SUPERVISOR', 'ADMIN'],
      },
    ],
  },
];

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Overview',
  trades: 'Trade Book',
  documents: 'Document Center',
  'extraction-review': 'Extraction Review',
  matching: 'Trade Matching',
  settlement: 'Settlement Readiness',
  exceptions: 'Exception Queue',
  assigned: 'My Assigned Cases',
  approvals: 'Approval Queue',
  investigation: 'AI Investigation',
  reports: 'Reports',
  counterparties: 'Counterparties & SSI',
  users: 'User Management',
  audit: 'Audit Log',
  settings: 'Settings',
  profile: 'User Profile',
};

export const AppShell: React.FC = () => {
  const { user, loginAsDemoUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const { data: exceptions = [] } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });
  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => tradeSureRepo.listApprovals(),
  });
  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => tradeSureRepo.listNotifications(user?.id),
  });
  const { data: allUsers = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });
  const { data: trades = [] } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
    enabled: searchOpen,
  });
  const { data: documents = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: () => tradeSureRepo.listDocuments(),
    enabled: searchOpen,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const badgeCounts = useMemo(
    () => ({
      exceptions: exceptions.filter((e) => e.status !== 'RESOLVED').length,
      assigned: exceptions.filter(
        (e) => e.assignedToUserId === user?.id && e.status !== 'RESOLVED',
      ).length,
      approvals: approvals.filter((a) => a.status === 'PENDING').length,
    }),
    [exceptions, approvals, user?.id],
  );

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const breadcrumbs = useMemo(() => {
    const segs = location.pathname.split('/').filter(Boolean);
    return segs.map((seg, idx) => ({
      label: ROUTE_LABELS[seg] ?? seg,
      path: '/' + segs.slice(0, idx + 1).join('/'),
      isLast: idx === segs.length - 1,
    }));
  }, [location.pathname]);

  const globalResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { trades: [], documents: [], exceptions: [] };
    return {
      trades: trades
        .filter(
          (t) =>
            t.id.toLowerCase().includes(q) ||
            t.symbol.toLowerCase().includes(q) ||
            t.isin.toLowerCase().includes(q) ||
            t.instrumentName.toLowerCase().includes(q),
        )
        .slice(0, 4),
      documents: documents
        .filter(
          (d) =>
            d.id.toLowerCase().includes(q) ||
            d.fileName.toLowerCase().includes(q) ||
            (d.brokerRef ?? '').toLowerCase().includes(q),
        )
        .slice(0, 4),
      exceptions: exceptions
        .filter(
          (e) =>
            e.id.toLowerCase().includes(q) ||
            e.summary.toLowerCase().includes(q) ||
            (e.tradeId ?? '').toLowerCase().includes(q),
        )
        .slice(0, 4),
    };
  }, [searchQuery, trades, documents, exceptions]);

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-navy-900 text-slate-200">
      <div className="flex h-[52px] items-center justify-between border-b border-white/10 px-3">
        <TradeSureLogo variant="light" compact={collapsed && !isMobile} />
        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded p-1 text-slate-300 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => user && item.roles.includes(user.role),
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.group}>
              {(!collapsed || isMobile) && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {group.group}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const count = item.badgeKey ? badgeCounts[item.badgeKey] : 0;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/exceptions'}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between rounded px-2.5 py-2 text-xs font-medium transition-colors',
                          isActive
                            ? 'bg-teal-700 text-white'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white',
                        )
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        {(!collapsed || isMobile) && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>
                      {(!collapsed || isMobile) && count > 0 && (
                        <span className="ml-2 rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                          {count}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-teal-700 text-xs font-semibold text-white">
            {getInitials(user?.fullName ?? 'TS')}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
              <p className="truncate text-[10px] text-slate-400">
                {user ? ROLE_LABELS[user.role] : ''}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-navy-800">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-navy-900 transition-all duration-150',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-navy-900/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[82vw]">{renderNavContent(true)}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-3 border-b border-border bg-surface px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded p-1.5 text-navy-800 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs">
              <span className="font-medium text-mutedText">TradeSure</span>
              {breadcrumbs.map((b) => (
                <React.Fragment key={b.path}>
                  <span className="text-slate-300">/</span>
                  <button
                    type="button"
                    onClick={() => navigate(b.path)}
                    className={cn(
                      'truncate max-w-[160px]',
                      b.isLast
                        ? 'font-semibold text-navy-800'
                        : 'text-mutedText hover:text-navy-800',
                    )}
                  >
                    {b.label}
                  </button>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded border border-warning/30 bg-warning-50 px-2 py-0.5 text-[11px] font-medium text-warning-800">
              Demo Environment • Simulated INR Cash-Equity (T+1)
            </span>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded border border-border bg-subtle px-2.5 text-xs text-mutedText hover:border-slate-300 hover:text-navy-800"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search trades, docs, cases...</span>
              <kbd className="hidden rounded border border-border bg-surface px-1 text-[10px] md:inline">
                Ctrl+K
              </kbd>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative flex h-8 w-8 items-center justify-center rounded border border-border bg-surface text-navy-800 hover:bg-subtle"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-critical px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-10 z-40 w-80 max-w-[90vw] rounded-md border border-border bg-surface shadow-lg">
                  <div className="flex items-center justify-between border-b border-border px-3 py-2">
                    <span className="text-xs font-semibold text-navy-800">
                      Notifications ({unreadCount} unread)
                    </span>
                    {user && unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await tradeSureRepo.markAllNotificationsRead(user.id);
                          queryClient.invalidateQueries({ queryKey: ['notifications'] });
                        }}
                        className="text-[11px] font-medium text-teal-700 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 divide-y divide-border overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-mutedText">No notifications.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            await tradeSureRepo.markNotificationRead(n.id);
                            queryClient.invalidateQueries({ queryKey: ['notifications'] });
                            setNotifOpen(false);
                            navigate(n.targetRoute);
                          }}
                          className={cn(
                            'w-full px-3 py-2.5 text-left text-xs hover:bg-subtle',
                            !n.isRead && 'bg-teal-50/40',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-navy-800">{n.title}</span>
                            {!n.isRead && (
                              <span className="h-2 w-2 rounded-full bg-teal-700" aria-label="Unread" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-mutedText">{n.message}</p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {formatDateTimeIst(n.createdAt)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile & Demo Persona Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex h-8 items-center gap-2 rounded border border-border bg-surface px-2 text-xs hover:bg-subtle"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded bg-navy-800 text-[10px] font-semibold text-white">
                  {getInitials(user?.fullName ?? 'TS')}
                </span>
                <span className="hidden sm:inline font-medium text-navy-800">{user?.fullName}</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-10 z-40 w-64 rounded-md border border-border bg-surface p-2 shadow-lg">
                  <div className="border-b border-border px-2 pb-2 mb-1.5">
                    <p className="text-xs font-semibold text-navy-800">{user?.fullName}</p>
                    <p className="text-[11px] text-mutedText">
                      {user ? ROLE_LABELS[user.role] : ''} • Simulated
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/profile');
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-navy-800 hover:bg-subtle"
                  >
                    <UserCircle2 className="h-3.5 w-3.5" /> My Profile & Preferences
                  </button>

                  <div className="my-1.5 border-t border-border pt-1.5">
                    <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-mutedText">
                      Switch Demo Account
                    </p>
                    {allUsers
                      .filter((u) => u.status === 'ACTIVE')
                      .map((demoUser) => (
                        <button
                          key={demoUser.id}
                          type="button"
                          onClick={async () => {
                            await loginAsDemoUser(demoUser.id);
                            setProfileOpen(false);
                            navigate('/dashboard');
                          }}
                          className={cn(
                            'flex w-full items-center justify-between rounded px-2 py-1 text-left text-[11px] hover:bg-subtle',
                            demoUser.id === user?.id && 'bg-teal-50 font-semibold text-teal-800',
                          )}
                        >
                          <span>{demoUser.fullName}</span>
                          <span className="text-[10px] text-mutedText">{demoUser.role}</span>
                        </button>
                      ))}
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      navigate('/login');
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded border-t border-border px-2 py-1.5 text-xs text-critical-800 hover:bg-critical-50"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-5">
          <Outlet />
        </main>
      </div>

      {/* Global Search Dialog */}
      <ModalDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Global Search"
        description="Search simulated trades, broker confirmations, and exception cases."
      >
        <div className="space-y-3">
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type Trade ID (TRD-2026-0104), RELIANCE, DOC-2026, or EX-2026..."
            className="h-9 w-full rounded border border-border px-3 text-xs focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          {!searchQuery.trim() ? (
            <p className="text-xs text-mutedText">
              Try searching <span className="font-mono font-medium">RELIANCE</span>,{' '}
              <span className="font-mono font-medium">TRD-2026-0104</span>, or{' '}
              <span className="font-mono font-medium">EX-2026-001</span>.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              {globalResults.exceptions.length > 0 && (
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase text-mutedText">
                    Exceptions
                  </p>
                  {globalResults.exceptions.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/exceptions/${ex.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-subtle"
                    >
                      <span className="font-mono font-semibold text-navy-800">{ex.id}</span>
                      <span className="truncate pl-3 text-mutedText">{ex.summary}</span>
                    </button>
                  ))}
                </div>
              )}
              {globalResults.trades.length > 0 && (
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase text-mutedText">Trades</p>
                  {globalResults.trades.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/trades/${t.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-subtle"
                    >
                      <span className="font-mono font-semibold text-navy-800">
                        {t.id} • {t.symbol}
                      </span>
                      <span className="text-mutedText">{t.isin}</span>
                    </button>
                  ))}
                </div>
              )}
              {globalResults.documents.length > 0 && (
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase text-mutedText">
                    Documents
                  </p>
                  {globalResults.documents.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/extraction-review/${d.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-subtle"
                    >
                      <span className="font-mono font-semibold text-navy-800">{d.id}</span>
                      <span className="truncate pl-3 text-mutedText">{d.fileName}</span>
                    </button>
                  ))}
                </div>
              )}
              {globalResults.exceptions.length === 0 &&
                globalResults.trades.length === 0 &&
                globalResults.documents.length === 0 && (
                  <p className="text-center text-mutedText py-4">No matching records found.</p>
                )}
            </div>
          )}
        </div>
      </ModalDialog>
    </div>
  );
};
