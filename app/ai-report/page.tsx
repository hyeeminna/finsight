"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  TrendingUp,
  Sparkles,
  Building2,
  Loader2,
  AlertCircle,
  ArrowLeft,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HeaderAuthControl } from "@/components/auth/header-auth-control";

interface CorpItem {
  corp_code: string;
  corp_name: string;
  stock_code: string;
}

const PRESET_CORPS: CorpItem[] = [
  { corp_code: "00126380", corp_name: "삼성전자", stock_code: "005930" },
  { corp_code: "00164779", corp_name: "SK하이닉스", stock_code: "000660" },
  { corp_code: "00266961", corp_name: "NAVER", stock_code: "035420" },
  { corp_code: "00164742", corp_name: "현대자동차", stock_code: "005380" },
];

export default function AiReportPage() {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CorpItem[]>([]);
  const [searching, setSearching] = useState(false);

  const [selectedCorp, setSelectedCorp] = useState<CorpItem>(PRESET_CORPS[0]);
  const [report, setReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const corpCode = params.get("corpCode");
    const corpName = params.get("name");
    const stockCode = params.get("stockCode") ?? "";
    if (corpCode && corpName) {
      const id = requestAnimationFrame(() => {
        setSelectedCorp({
          corp_code: corpCode,
          corp_name: corpName,
          stock_code: stockCode,
        });
      });
      return () => cancelAnimationFrame(id);
    }
  }, []);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/companies/search?q=${encodeURIComponent(query.trim())}`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.results)) {
        setSearchResults(data.results);
      }
    } finally {
      setSearching(false);
    }
  }

  async function handleGenerateReport(corp: CorpItem = selectedCorp) {
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const finRes = await fetch(
        `/api/companies/${encodeURIComponent(corp.corp_code)}/financials`
      );
      const finData = await finRes.json();
      if (!finRes.ok) {
        throw new Error(finData.error || "재무제표 조회에 실패했습니다.");
      }

      const aiRes = await fetch("/api/ai/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: corp.corp_name,
          stockCode: corp.stock_code,
          financials: finData.financials ?? [],
        }),
      });
      const aiData = await aiRes.json();
      if (!aiRes.ok) {
        throw new Error(aiData.error || "AI 리포트 생성에 실패했습니다.");
      }
      setReport(aiData.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI 리포트 생성 오류");
    } finally {
      setLoading(false);
    }
  }

  function handleDownloadMarkdown() {
    if (!report) return;
    const blob = new Blob([report], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedCorp.corp_name}_AI_기업분석_리포트.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
            <span className="font-extrabold text-lg tracking-tight text-[#0F172A]">
              FIN:SIGHT
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#475569]">
            <Link href="/" className="hover:text-[#2563EB] transition-colors">
              재무분석
            </Link>
            <Link href="/#valuation" className="hover:text-[#2563EB] transition-colors">
              기업가치 평가
            </Link>
            <Link href="/ai-report" className="text-[#2563EB]">
              AI 리포트
            </Link>
          </nav>
          <HeaderAuthControl />
        </div>
      </header>

      <main className="flex-1 max-w-[1000px] w-full mx-auto px-6 py-10 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#2563EB] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              메인 대시보드로 돌아가기
            </Link>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#0F172A] flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-[#2563EB]" />
              Gemini AI 기업분석 리포트
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              OpenDART 실제 재무 데이터를 바탕으로 기업개요, 재무 건전성, 핵심 강점 및 투자 포인트, 국내외 리스크 요인을 마크다운 리포트로 제공합니다.
            </p>
          </div>
        </div>

        {/* Search & Quick Select */}
        <Card className="border-[#E2E8F0] bg-[#F8FAFC]">
          <CardContent className="pt-6 space-y-4">
            <form
              onSubmit={handleSearch}
              className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-[#CBD5E1] focus-within:border-[#2563EB]"
            >
              <Search className="w-4 h-4 text-[#64748B] ml-3 shrink-0" />
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="분석할 기업명 또는 종목코드 입력 (예: 삼성전자, 005930)"
                className="border-0 shadow-none focus-visible:ring-0 h-10"
              />
              <Button
                type="submit"
                disabled={searching}
                className="h-10 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : "검색"}
              </Button>
            </form>

            {searchResults.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <ul className="divide-y divide-[#E2E8F0] max-h-48 overflow-y-auto">
                  {searchResults.map((item) => (
                    <li key={item.corp_code}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCorp(item);
                          setSearchResults([]);
                          setQuery(item.corp_name);
                          setReport(null);
                        }}
                        className="w-full px-4 py-2 flex items-center justify-between hover:bg-[#F8FAFC] text-sm"
                      >
                        <span className="font-semibold">{item.corp_name}</span>
                        <span className="text-xs font-mono text-[#64748B]">
                          {item.stock_code}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#64748B] mr-1">
                주요 기업:
              </span>
              {PRESET_CORPS.map((corp) => {
                const active = selectedCorp.corp_code === corp.corp_code;
                return (
                  <button
                    key={corp.corp_code}
                    type="button"
                    onClick={() => {
                      setSelectedCorp(corp);
                      setReport(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? "bg-[#0F172A] text-white border-[#0F172A]"
                        : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#2563EB]"
                    }`}
                  >
                    {corp.corp_name}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Report Output Card */}
        <Card className="border-[#E2E8F0]">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0]">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#2563EB]" />
                {selectedCorp.corp_name}
                {selectedCorp.stock_code && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">
                    {selectedCorp.stock_code}
                  </span>
                )}
              </CardTitle>
              <CardDescription>
                1. 기업개요 · 2. 재무 건전성/효율성 · 3. 핵심 강점/투자 포인트 · 4. 국내외 변화 및 리스크
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {report && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDownloadMarkdown}
                  className="border-[#CBD5E1] text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  <Download className="w-4 h-4 mr-1.5" />
                  마크다운(.md) 다운로드
                </Button>
              )}
              <Button
                onClick={() => handleGenerateReport(selectedCorp)}
                disabled={loading}
                className="bg-[#0F172A] hover:bg-[#1E293B] text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    리포트 생성 중...
                  </>
                ) : (
                  "AI 리포트 생성"
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {error && (
              <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {report ? (
              <article className="prose prose-sm max-w-none whitespace-pre-wrap text-[#0F172A] leading-relaxed bg-[#F8FAFC] p-6 rounded-xl border border-[#E2E8F0]">
                {report}
              </article>
            ) : (
              !loading && (
                <div className="py-12 text-center text-sm text-[#64748B]">
                  상단의 <strong>AI 리포트 생성</strong> 버튼을 클릭하면{" "}
                  <strong>{selectedCorp.corp_name}</strong>의 OpenDART 실제 재무 데이터를 기반으로 마크다운 기업분석 리포트가 생성됩니다.
                </div>
              )
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
