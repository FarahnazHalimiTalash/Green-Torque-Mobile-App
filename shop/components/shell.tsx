"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { ShopIcon, navIconForHref } from "@/components/icons";
import { PageWatermark } from "@/components/page-watermark";
import { useShop } from "@/lib/shop-context";
import { shopNavLinks, subAdminHome } from "@/lib/staff";

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, staff } = useShop();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (ready && !staff) {
      router.replace("/login");
    }
  }, [ready, router, staff]);

  useEffect(() => {
    if (!staff || staff.role !== "sub_admin") return;
    const allowed =
      pathname === "/repair-orders" ||
      pathname.startsWith("/repair-orders/") ||
      pathname === "/account";
    if (!allowed) router.replace(subAdminHome());
  }, [pathname, router, staff]);

  if (!ready || !staff) {
    return (
      <div className="grid min-h-screen place-items-center bg-gt-bg text-gt-primary-deep">Loading shop…</div>
    );
  }

  const links = shopNavLinks(staff.role);
  const home = staff.role === "sub_admin" ? subAdminHome() : "/";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b border-gt-border bg-gt-elevated/90 text-gt-text backdrop-blur-sm lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 border-b border-gt-header bg-gt-header px-4 py-3">
          <Link href={home} className="min-w-0">
            <img
              src="/logo.png"
              alt="Green Torque Hybrid/EV Repair"
              width={180}
              height={48}
              className="h-12 w-auto"
            />
          </Link>
          <Link
            href="/account"
            aria-label="Account"
            className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white/10 text-gt-on-dark transition hover:bg-white/15"
          >
            {staff.avatarUrl ? (
              <img src={staff.avatarUrl} alt="" className="h-10 w-10 object-cover" />
            ) : (
              <ShopIcon name="account" className="h-5 w-5 text-gt-on-dark" />
            )}
          </Link>
        </div>
        <div className="p-5">
          <nav className="grid gap-1.5">
            {links.map((link) => {
              const active =
                pathname === link.href || (link.href !== "/" && pathname.startsWith(`${link.href}/`));
              const icon = navIconForHref(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--gt-primary-muted)] text-gt-primary-deep"
                      : "text-gt-text hover:bg-gt-card"
                  }`}
                >
                  <ShopIcon
                    name={icon}
                    className={`h-[18px] w-[18px] shrink-0 ${active ? "text-gt-primary-deep" : "text-gt-dim"}`}
                  />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
      <div className="relative min-h-screen">
        <PageWatermark offsetForSidebar />
        <div className="relative z-10 p-5 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
