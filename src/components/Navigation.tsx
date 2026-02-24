"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, TrendingUp, Utensils, BookOpen, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

const NAV_ITEMS = [
  { href: "/", icon: Home, label: "Today" },
  { href: "/weight", icon: TrendingUp, label: "Weight" },
  { href: "/food", icon: Utensils, label: "Food" },
  { href: "/guide", icon: BookOpen, label: "Guide" },
];

function useCurrentUser() {
  const [user, setUser] = useState<{ displayName: string; username: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setUser({ displayName: d.displayName, username: d.username }))
      .catch(() => {});
  }, []);

  return user;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useCurrentUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  // Don't render nav on auth pages
  if (pathname === "/login" || pathname === "/signup") return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="max-w-lg mx-auto flex items-center justify-around px-2 py-2">
        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-150",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("w-5 h-5 transition-all", active && "scale-110")} />
              <span className={cn("text-[10px] font-medium", active ? "opacity-100" : "opacity-70")}>
                {label}
              </span>
            </Link>
          );
        })}

        {/* User avatar with logout popover */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Account menu"
            className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-150 text-muted-foreground hover:text-foreground"
          >
            <span className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[10px] font-bold leading-none">
              {user ? initials(user.displayName || user.username) : "?"}
            </span>
            <span className="text-[10px] font-medium opacity-70">
              {user?.displayName?.split(" ")[0] ?? "Me"}
            </span>
          </button>

          {menuOpen && (
            <div className="absolute bottom-full mb-2 right-0 w-44 rounded-xl border bg-popover shadow-lg overflow-hidden">
              {user && (
                <div className="px-3 py-2.5 border-b">
                  <p className="text-xs font-semibold truncate">{user.displayName}</p>
                  <p className="text-[11px] text-muted-foreground truncate">@{user.username}</p>
                </div>
              )}
              <button
                onClick={logout}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
