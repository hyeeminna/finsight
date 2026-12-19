"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ArrowLeft,
  Bookmark,
  Trash2,
  Sparkles,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/components/auth/auth-context";
import { HeaderAuthControl } from "@/components/auth/header-auth-control";

interface SavedCorp {
  corp_code: string;
  corp_name: string;
  stock_code: string;
}

const DEFAULT_SAVED: SavedCorp[] = [
  { corp_code: "00126380", corp_name: "삼성전자", stock_code: "005930" },
];

export default function MyResearchPage() {
  const { user, loading } = useAuth();
  const [savedCorps, setSavedCorps] = useState<SavedCorp[]>(DEFAULT_SAVED);

  useEffect(() => {
    if (!user) return;
    const key = `finsight_saved_${user.id}`;
    const raw = window.localStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const id = requestAnimationFrame(() => setSavedCorps(parsed));
          return () => cancelAnimationFrame(id);
        }
      } catch {
        // ignore invalid JSON
      }
    }
  }, [user]);

  function handleRemove(corpCode: string) {
    const next = savedCorps.filter((c) => c.corp_code !== corpCode);
    setSavedCorps(next);
    if (user) {
      window.localStorage.setItem(
        `finsight_saved_${user.id}`,
        JSON.stringify(next)
      );
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#0F172A] flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-[#10B981]" />
            </div>
            <span className="font-extrabold text-lg tracking-tight">
              <span className="text-[#0F172A]">FIN:</span>
              <span className="text-[#2563EB]">SIGHT</span>
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#475569]">
            <Link href="/" className="hover:text-[#2563EB] transition-colors">
              재무분석
            </Link>
            <Link href="/compare" className="hover:text-[#2563EB] transition-colors">
              기업 비교
            </Link>
            <Link href="/ai-report" className="hover:text-[#2563EB] transition-colors">
              AI 리포트
            </Link>
            <Link href="/my-research" className="text-[#2563EB]">
              MY 리서치
            </Link>
          </nav>
          <HeaderAuthControl />
        </div>
      </header>

      <main className="flex-1 max-w-[1000px] w-full mx-auto px-6 py-10 space-y-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#2563EB] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            메인 대시보드로 돌아가기
          </Link>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0F172A] flex items-center gap-2">
            <Bookmark className="w-6 h-6 text-[#2563EB]" />
            내가 저장한 기업 (MY 리서치)
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            관심 기업으로 등록한 상장기업을 한눈에 관리하고, 재무분석 및 AI 리포트로 바로 이동할 수 있습니다.
          </p>
        </div>

        {!loading && !user ? (
          <Card className="border-[#E2E8F0] bg-[#F8FAFC]">
            <CardContent className="py-12 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0F172A]">
                Google 계정으로 로그인하면 내가 저장한 기업 목록을 관리할 수 있습니다.
              </p>
              <p className="text-xs text-[#64748B]">
                우측 상단의 <strong>Google 로그인</strong> 버튼을 눌러 로그인해 주세요.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {savedCorps.length === 0 ? (
              <Card className="sm:col-span-2 border-[#E2E8F0]">
                <CardContent className="py-12 text-center text-sm text-[#64748B]">
                  저장된 관심 기업이 없습니다. 메인 대시보드에서 기업 옆 북마크 아이콘을 눌러 추가해 보세요.
                </CardContent>
              </Card>
            ) : (
              savedCorps.map((corp) => (
                <Card
                  key={corp.corp_code}
                  className="border-[#E2E8F0] transition-all duration-200 hover:border-[#2563EB] hover:shadow-sm"
                >
                  <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#2563EB]" />
                        {corp.corp_name}
                      </CardTitle>
                      <CardDescription className="font-mono text-xs mt-1">
                        종목코드: {corp.stock_code} · DART: {corp.corp_code}
                      </CardDescription>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(corp.corp_code)}
                      aria-label={`${corp.corp_name} 삭제`}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </CardHeader>
                  <CardContent className="flex items-center gap-2 pt-0">
                    <Link
                      href={`/ai-report?corpCode=${encodeURIComponent(corp.corp_code)}&name=${encodeURIComponent(corp.corp_name)}&stockCode=${encodeURIComponent(corp.stock_code)}`}
                      className="flex-1"
                    >
                      <Button
                        size="sm"
                        className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs"
                      >
                        <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                        AI 리포트 보기
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
