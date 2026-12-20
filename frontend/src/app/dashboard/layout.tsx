"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bot,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Network,
  Sparkles,
} from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AnimatedBackground } from "@/components/ui/AnimatedBackground";
import { clearToken } from "@/lib/auth";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/documents", label: "Documents", icon: BookOpen },
  { href: "/dashboard/chat", label: "Chat", icon: MessageSquare },
  { href: "/dashboard/feed", label: "Agent Feed", icon: Bot },
  { href: "/dashboard/graph", label: "Knowledge Graph", icon: Network },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  function logout() {
    clearToken();
    router.push("/login");
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <AuthGuard>
      <div className="app-mesh-bg relative min-h-screen">
        <AnimatedBackground />

        <header className="sticky top-0 z-40 border-b border-slate-200/60 glass-panel dark:border-slate-800/60">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
            <Link href="/dashboard" className="group flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30 transition-transform duration-300 group-hover:scale-105">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                  Research OS
                </p>
                <h1 className="text-base font-semibold text-slate-900 dark:text-white">
                  Personal Research OS
                </h1>
              </div>
            </Link>

            <nav className="flex flex-wrap items-center gap-1 text-sm">
              {links.map((link) => {
                const active = isActive(link.href, link.exact);
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-2 font-medium transition-all duration-200 ${
                      active
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-indigo-400"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{link.label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={logout}
                className="ml-1 flex items-center gap-1.5 rounded-lg px-3 py-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </nav>
          </div>
        </header>

        <main className="relative z-10 mx-auto max-w-6xl px-6 py-8 pb-16">{children}</main>

        <footer className="relative z-10 border-t border-slate-200/50 py-6 text-center text-xs text-slate-500 dark:border-slate-800/50">
          <p>
            Four AI agents · RAG with citations · Live knowledge graph · Built for researchers
          </p>
        </footer>
      </div>
    </AuthGuard>
  );
}
