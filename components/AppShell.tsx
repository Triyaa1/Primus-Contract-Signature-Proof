'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import {
  FileCheck2,
  History,
  Home,
  LayoutDashboard,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { SiteFooter } from './SiteFooter';
import { ToastProvider } from './ToastProvider';
import { Logo } from './Logo';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Start', shortLabel: 'Start', icon: Home },
  { href: '/overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { href: '/create', label: 'Create Proof', shortLabel: 'Create', icon: FileCheck2 },
  { href: '/verify', label: 'Verify Proof', shortLabel: 'Verify', icon: ShieldCheck },
  { href: '/audit', label: 'Audit Log', shortLabel: 'Audit', icon: History },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [liveConfigured, setLiveConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.livePrimusConfigured === 'boolean') {
          setLiveConfigured(data.livePrimusConfigured);
        }
      })
      .catch(() => {
        if (active) setLiveConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }

  return (
    <ToastProvider>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        {/* Blurred Glass Sticky Top Header */}
        <header className="sticky top-0 z-40 h-16 bg-white/85 backdrop-blur-md border-b border-[#E2E8F0]">
          <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
            {/* Left: Sidebar toggle + Brand wordmark */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? 'Expand sidebar navigation' : 'Collapse sidebar navigation'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46]"
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-[18px] h-[18px]" strokeWidth={1.65} />
                ) : (
                  <PanelLeftClose className="w-[18px] h-[18px]" strokeWidth={1.65} />
                )}
              </button>

              <Link
                href="/"
                className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] rounded-lg py-0.5"
              >
                <Logo size={40} showText={true} />
              </Link>
            </div>

            {/* Right: Mode status pill + single polished primary CTA */}
            <div className="flex items-center gap-3 shrink-0">
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${
                  liveConfigured
                    ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                    : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]'
                }`}
              >
                <Lock className="w-3 h-3 shrink-0" strokeWidth={2} />
                {liveConfigured === null
                  ? 'Checking'
                  : liveConfigured
                  ? 'zkTLS Ready'
                  : 'Mock Mode'}
              </span>

              <Link
                href="/create"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#065F46] rounded-xl hover:bg-[#044E3A] active:translate-y-px transition-all duration-150 shadow-cta whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] focus-visible:ring-offset-2"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>Create Proof</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Mobile / Tablet Segmented Pill Navigation Bar */}
        <div className="lg:hidden sticky top-16 z-30 bg-white/90 backdrop-blur-md border-b border-[#E2E8F0] px-3 sm:px-4 py-2">
          <nav
            aria-label="Mobile navigation"
            className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl overflow-x-auto no-scrollbar border border-[#E2E8F0]"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                    active ? 'text-white' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobileNavPill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 bg-[#065F46] rounded-lg shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                  <span className="relative z-10 hidden sm:inline">{item.label}</span>
                  <span className="relative z-10 sm:hidden">{item.shortLabel}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Body Split: Collapsible Left Sidebar (Desktop) + Animated Main Viewport */}
        <div className="flex-1 flex w-full">
          <aside
            aria-label="Sidebar navigation"
            className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-[#E2E8F0] transition-[width] duration-200 ease-out sticky top-16 h-[calc(100vh-4rem)] ${
              collapsed ? 'w-[76px]' : 'w-[248px]'
            }`}
          >
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex items-center rounded-xl text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065F46] ${
                      collapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'
                    } ${
                      active
                        ? 'text-[#065F46]'
                        : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebarActivePill"
                        transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                        className="absolute inset-0 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl"
                      />
                    )}
                    <Icon
                      className={`relative z-10 w-[18px] h-[18px] shrink-0 ${
                        active ? 'text-[#065F46]' : 'text-[#94A3B8]'
                      }`}
                      strokeWidth={1.75}
                    />
                    {!collapsed && (
                      <span className="relative z-10 truncate whitespace-nowrap">
                        {item.label}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {!collapsed && (
              <div className="p-4 m-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                <div className="text-[11px] font-semibold text-[#0F172A]">
                  Powered by Primus zkTLS
                </div>
                <p className="text-[11.5px] text-[#64748B] leading-relaxed">
                  Supported providers: DocuSign &amp; Dropbox Sign. Secrets never leave the server.
                </p>
              </div>
            )}
          </aside>

          {/* Main Content Column with smooth route fade-slide */}
          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1 w-full">
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {children}
              </motion.div>
            </main>
            <SiteFooter />
          </div>
        </div>
      </div>
    </ToastProvider>
  );
}
