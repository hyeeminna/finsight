"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, LogOut, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-context";
import { LoginModal } from "@/components/auth/login-modal";

export function HeaderAuthControl() {
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const [loginOpen, setLoginOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setLoginOpen(false);
      setPopoverOpen(false);
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  if (loading) {
    return (
      <div className="w-24 h-8 rounded-lg bg-[#F1F5F9] animate-pulse" />
    );
  }

  if (!user) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLoginOpen(true)}
          className="border-[#CBD5E1] text-[#0F172A] font-semibold hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          Google 로그인
        </Button>
        <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      </>
    );
  }

  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined);
  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email ||
    "사용자";

  return (
    <div
      className="relative"
      onMouseEnter={() => setPopoverOpen(true)}
      onMouseLeave={() => setPopoverOpen(false)}
    >
      <button
        type="button"
        onClick={() => setPopoverOpen((prev) => !prev)}
        aria-label="사용자 프로필 메뉴"
        className="flex items-center gap-2 p-1 rounded-full border border-[#E2E8F0] hover:border-[#2563EB] transition-colors bg-white"
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={displayName}
            className="w-7 h-7 rounded-full object-cover"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-[#EEF0FF] text-[#2563EB] flex items-center justify-center">
            <UserIcon className="w-4 h-4" />
          </div>
        )}
      </button>

      {popoverOpen && (
        <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white border border-[#E2E8F0] shadow-lg p-3 z-[60]">
          <div className="pb-2 mb-2 border-b border-[#E2E8F0]">
            <p className="text-xs font-bold text-[#0F172A] truncate">
              {displayName}
            </p>
            {user.email && (
              <p className="text-[11px] text-[#64748B] truncate">
                {user.email}
              </p>
            )}
          </div>
          <Link
            href="/my-research"
            onClick={() => setPopoverOpen(false)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] hover:text-[#2563EB] transition-colors mb-1"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#2563EB]" />
            내가 저장한 기업
          </Link>
          <button
            type="button"
            onClick={async () => {
              setPopoverOpen(false);
              await signOut();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
}
