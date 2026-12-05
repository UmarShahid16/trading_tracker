"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, ArrowUpRight, ChartNoAxesCombined, CircleDollarSign, LayoutDashboard, LogOut, Menu, Settings2, X } from "lucide-react";
import { useState } from "react";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/trading-log", label: "Trading log", icon: Activity },
  { href: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

export function AppShell({ children, userName, email }: { children: React.ReactNode; userName: string; email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen md:pl-[248px]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-[var(--border)] bg-[#0c1215] px-4 py-5 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-10 flex items-center gap-3 px-2">
          <span className="grid size-9 place-items-center rounded-lg border border-[#345149] bg-[#10231e] text-[var(--green)]"><CircleDollarSign size={19} /></span>
          <span><span className="block text-sm font-semibold tracking-[.04em]">LEDGER</span><span className="mt-0.5 block text-[10px] uppercase tracking-[.16em] text-[var(--muted)]">Trading journal</span></span>
        </Link>
        <p className="mb-3 px-3 text-[10px] font-medium uppercase tracking-[.16em] text-[#64747a]">Workspace</p>
        <nav className="space-y-1">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
            return <Link key={href} href={href} className={`focus-ring flex h-10 items-center gap-3 rounded-md px-3 text-[13px] transition-colors ${active ? "bg-[#1a2929] text-[#e2f5ee]" : "text-[#93a1a5] hover:bg-[#141e22] hover:text-[#e3ecec]"}`}>
              <Icon size={16} strokeWidth={1.8} className={active ? "text-[var(--green)]" : ""} />{label}
              {active && <span className="ml-auto h-4 w-[2px] rounded bg-[var(--green)]" />}
            </Link>;
          })}
        </nav>
        <div className="mt-auto rounded-lg border border-[var(--border)] bg-[#10181b] p-3">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-[#1f3430] text-xs font-semibold text-[var(--green)]">{userName.slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0"><span className="block truncate text-xs font-medium">{userName}</span><span className="block truncate text-[10px] text-[var(--muted)]">{email}</span></span>
          </div>
          <button onClick={logout} className="focus-ring flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-[#9ba8ac] hover:bg-[#1b262a] hover:text-white"><LogOut size={14} />Sign out</button>
        </div>
        <div className="mt-4 flex items-center gap-2 px-2 text-[10px] text-[#728087]"><span className="size-1.5 rounded-full bg-[var(--green)]" />All systems operational<ArrowUpRight size={12} className="ml-auto" /></div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[#0b1013]/95 px-4 backdrop-blur md:hidden">
        <Link href="/dashboard" className="flex items-center gap-2 text-sm font-semibold tracking-[.04em]"><CircleDollarSign size={19} className="text-[var(--green)]" />LEDGER</Link>
        <button aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)} className="focus-ring grid size-9 place-items-center rounded border border-[var(--border)] text-[#aebabc]">{menuOpen ? <X size={18} /> : <Menu size={18} />}</button>
      </header>
      {menuOpen && <nav className="fixed inset-x-0 top-14 z-20 border-b border-[var(--border)] bg-[#0d1417] p-3 md:hidden">
        {navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMenuOpen(false)} className="flex h-11 items-center gap-3 rounded px-3 text-sm text-[#bdc8c9] hover:bg-[#182225]"><Icon size={17} />{label}</Link>)}
        <button onClick={logout} className="flex h-11 w-full items-center gap-3 rounded px-3 text-sm text-[#bdc8c9] hover:bg-[#182225]"><LogOut size={17} />Sign out</button>
      </nav>}
      <main className="mx-auto min-h-screen max-w-[1512px] px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-8">
        {children}
        <footer className="mt-12 flex items-center justify-between border-t border-[var(--border)] pt-4 text-[10px] text-[#718087]"><span>LEDGER / PRIVATE WORKSPACE</span><span className="font-mono">LOCAL TIME · ACCOUNT DATA</span></footer>
      </main>
    </div>
  );
}