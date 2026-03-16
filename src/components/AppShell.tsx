'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const navLinks = [
  { href: '/',             label: 'Dashboard',    icon: 'dashboard'       },
  { href: '/transactions', label: 'Transactions', icon: 'bar_chart'       },
  { href: '/income',       label: 'Income',       icon: 'payments'        },
  { href: '/expenses',     label: 'Expenses',     icon: 'receipt_long'    },
  { href: '/investments',  label: 'Investments',  icon: 'trending_up'     },
  { href: '/goals',        label: 'Goals',        icon: 'account_tree'    },
  { href: '/analysis',     label: 'Analysis',     icon: 'analytics'       },
  { href: '/profile',      label: 'Profile',      icon: 'manage_accounts' },
];

export default function AppShell({
  email,
  children,
}: {
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  }

  const initials = email ? email.slice(0, 2).toUpperCase() : 'U';

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-[#2A2F38] bg-[#161B22] hidden md:flex flex-col">
        {/* Logo */}
        <div className="p-6 flex items-center gap-3">
          <div className="size-8 bg-[#2962FF] rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-xl">account_balance_wallet</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">Artha AI</h1>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 space-y-1">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  active
                    ? 'bg-[#2962FF]/10 text-[#2962FF]'
                    : 'text-slate-400 hover:bg-[#1F2630] hover:text-slate-100'
                }`}
              >
                <span className="material-symbols-outlined text-xl">{link.icon}</span>
                <span className="font-medium text-sm">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="p-4 mt-auto border-t border-[#2A2F38] space-y-2">
          <div className="flex items-center gap-3 px-3 py-3 bg-[#1F2630] rounded-lg">
            <div className="size-8 rounded-full bg-[#2962FF]/20 border border-[#2962FF]/30 flex items-center justify-center text-xs font-bold text-[#2962FF]">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-300 truncate">{email}</p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="text-slate-500 hover:text-slate-300 transition-colors"
            >
              <span className="material-symbols-outlined text-xl">logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 border-b border-[#2A2F38] bg-[#161B22] flex items-center justify-between px-6 z-10 flex-shrink-0">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xl">search</span>
              <input
                className="w-full bg-[#0E1117] border border-[#2A2F38] rounded-lg pl-10 pr-4 py-2 text-sm text-slate-300 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#2962FF] focus:border-[#2962FF] transition-all"
                placeholder="Search..."
                type="text"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 ml-4">
            <button className="p-2 text-slate-400 hover:text-slate-100 transition-colors relative">
              <span className="material-symbols-outlined text-xl">notifications</span>
              <span className="absolute top-2 right-2 size-1.5 bg-[#2962FF] rounded-full"></span>
            </button>
            <div className="h-6 w-px bg-[#2A2F38]"></div>
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-full bg-[#2962FF]/20 border border-[#2962FF]/30 flex items-center justify-center text-xs font-bold text-[#2962FF]">
                {initials}
              </div>
              <span className="text-sm font-medium text-slate-300 hidden sm:block">{email.split('@')[0]}</span>
            </div>
          </div>
        </header>

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto bg-[#0E1117] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
