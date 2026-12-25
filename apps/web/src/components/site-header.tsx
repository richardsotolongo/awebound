"use client";

import { Header, ThornCross, type NavLink } from "@awebound/brand";
import Link from "next/link";
import { useEffect, useState } from "react";
import { bagCount, useBag } from "@/features/bag/bag-store";
import { accountsEnabled, envLabel } from "@/lib/env";
import { usePath } from "@/lib/pathname";
import { MAIN_NAV } from "@/lib/site";
import { useSignedIn } from "@/lib/supabase/browser";
import { getFoundingMarkAction } from "@/server/archive-actions";
import { SearchIcon } from "./icons";
import { Sheet } from "./sheet";

const isAccountPage = (pathname: string) =>
  pathname.startsWith("/account") || pathname.startsWith("/sign-in");

function currentLabel(pathname: string, account: NavLink | undefined): string | undefined {
  if (account && isAccountPage(pathname)) return account.label;
  if (pathname.startsWith("/shop")) return "Shop";
  return MAIN_NAV.find((l) => l.href !== "/" && pathname.startsWith(l.href))?.label;
}

/**
 * "Sign in" (back to this page afterwards) or "My Archive"; nothing while accounts are off. The
 * phone menu offers the same link as "Join Awebound" to someone signed out.
 */
function accountLink(signedIn: boolean, pathname: string): NavLink | undefined {
  if (!accountsEnabled) return undefined;
  if (signedIn) return { label: "My Archive", href: "/account" };
  const next = isAccountPage(pathname) ? "" : `?next=${encodeURIComponent(pathname)}`;
  return { label: "Sign in", href: `/sign-in${next}` };
}

/**
 * Whether to mark My Archive with the Thorn Cross. Pages are cached for everyone, so the header
 * asks once after sign-in; it stays mounted across navigation, so that's once per visit.
 */
function useFoundingMark(signedIn: boolean): "founding" | "honorary" | null {
  const [founding, setFounding] = useState<"founding" | "honorary" | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    getFoundingMarkAction()
      .then((r) => {
        if (live && r.ok) setFounding(r.data);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [signedIn]);
  return signedIn ? founding : null;
}

export function SiteHeader() {
  const pathname = usePath();
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const count = useBag((s) => bagCount(s.lines));
  const openBag = useBag((s) => s.open);
  const signedIn = useSignedIn();
  const account = accountLink(signedIn, pathname);
  const founding = useFoundingMark(signedIn);
  const current = currentLabel(pathname, account);

  // Close the phone menu after navigating (adjusting state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  return (
    <div className="site-header" data-home={pathname === "/"} data-raised={scrolled}>
      <Header
        links={MAIN_NAV}
        search={
          <button
            type="button"
            aria-label="Search"
            className="aw-header-search"
            aria-haspopup="dialog"
            onClick={() => setSearchOpen(true)}
          >
            <SearchIcon size={21} />
          </button>
        }
        current={current}
        account={account}
        accountIcon={
          founding ? (
            <span
              className="aw-header-founding"
              title={founding === "honorary" ? "Honorary Founding Member" : "Founding Member"}
            >
              <ThornCross size="small" height={20} title="" />
            </span>
          ) : undefined
        }
        bagCount={count}
        onBag={openBag}
        onMenu={() => setMenuOpen((o) => !o)}
        menuOpen={menuOpen}
        menuId="site-menu"
        badge={envLabel ?? undefined}
      />
      <Sheet
        id="store-search"
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search the shop"
      >
        <form action="/shop" role="search" className="store-search">
          <label className="field-label" htmlFor="store-query">
            Search by name, color or Scripture
          </label>
          <input
            id="store-query"
            name="q"
            type="search"
            className="aw-input"
            placeholder="Try Isaiah 1:18"
            required
            maxLength={80}
          />
          <button className="aw-btn aw-btn-primary" type="submit">
            Search
          </button>
        </form>
      </Sheet>
      <Sheet
        id="site-menu"
        side="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Menu"
      >
        {account ? (
          <div className="mobile-account">
            <Link href={account.href} className="aw-btn aw-btn-secondary aw-btn-block">
              {signedIn ? account.label : "Join Awebound"}
            </Link>
            {signedIn ? null : (
              <p className="aw-small">Free, and never needed to order. Members sign in here too.</p>
            )}
          </div>
        ) : null}
        <nav aria-label="Main" className="mobile-nav">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
            Home
          </Link>
          {MAIN_NAV.map((l) => (
            <Link
              key={l.href}
              onClick={() => setMenuOpen(false)}
              href={l.href}
              aria-current={current === l.label ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="More" className="mobile-nav-secondary">
          <Link href="/faq">FAQ</Link>
          <Link href="/refunds">Returns</Link>
        </nav>
        <div style={{ marginTop: "var(--space-12)", color: "var(--line-strong)" }}>
          <ThornCross size="small" height={40} title="" />
        </div>
      </Sheet>
    </div>
  );
}
