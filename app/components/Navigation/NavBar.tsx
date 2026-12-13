"use client";
import { SignInButton, SignedOut } from "@clerk/nextjs";
import Link from "next/link";
import Image from "next/image";

/**
 * Signed-out marketing header. Apple-style: thin, frosted, small type. The
 * signed-in app has no top bar; its navigation is the rail / tab bar in
 * AppShell. The store-reset that used to live here moved to
 * <StoreResetOnSignOut/> in the root layout.
 */
const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#built", label: "How it's built" },
  { href: "/#next", label: "What's next" },
];

export default function Navbar() {
  return (
    <header className="font-mk sticky top-0 z-40 border-b border-black/[0.06] bg-white/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-[8px] bg-white ring-1 ring-black/5">
            <Image
              src="/logo.png"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 object-cover"
            />
          </span>
          <span className="text-mk-ink text-[15px] font-semibold tracking-tight">
            PlaylistFox
          </span>
        </Link>

        <nav className="flex items-center gap-7">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-mk-ink/80 hover:text-mk-ink hidden text-[12.5px] transition-colors md:block"
            >
              {l.label}
            </a>
          ))}
          <SignedOut>
            <SignInButton>
              <button className="bg-mk-ink rounded-full px-3.5 py-1 text-[12.5px] font-medium text-white transition-opacity hover:cursor-pointer hover:opacity-80">
                Sign in
              </button>
            </SignInButton>
          </SignedOut>
        </nav>
      </div>
    </header>
  );
}
