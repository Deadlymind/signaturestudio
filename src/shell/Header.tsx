"use client";

import { Menu as MenuIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageMenu } from "@/app/language";
import { DesignSwitch } from "@/design/DesignSwitch";
import { LoadoutButton } from "@/kit";
import { Menu, MenuLink } from "@/parts/Menu";
import { PAGES } from "./pages";
import { ThemeButton } from "./ThemeButton";

const SHOWN = PAGES.filter((page) => page.href !== "/" && page.href !== "/privacy/");

export function Header() {
  const here = usePathname();
  return (
    <header className="site-head">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <div className="wrap">
        <Link href="/" className="brand" translate="no">
          {/* Not /icon.svg: the browser keeps the one of the classic design under that name. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing that needs no resizing */}
          <img src="/kit/icons/signaturestudio.svg" alt="" width={36} height={36} />
          <span>SignatureStudio</span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          {SHOWN.map((page) => (
            <Link key={page.href} href={page.href} aria-current={here === page.href ? "page" : undefined}>
              {page.title}
            </Link>
          ))}
        </nav>
        <div className="site-tools">
          <DesignSwitch here="new" />
          <LanguageMenu />
          <ThemeButton />
          <span className="site-menu">
            <Menu pages label="Menu" className="icon-button" button={<MenuIcon size={21} strokeWidth={1.9} aria-hidden="true" />}>
              {SHOWN.map((page) => (
                <MenuLink key={page.href} href={page.href} current={here === page.href}>
                  {page.title}
                </MenuLink>
              ))}
              <hr />
              <DesignSwitch here="new" row />
            </Menu>
          </span>
          <LoadoutButton />
        </div>
      </div>
    </header>
  );
}
