"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ArrowLeft,
  Loader2,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HeaderAuthControl } from "@/components/auth/header-auth-control";

interface YearlyFinancial {
  year: string;
  fsDiv: "CFS" | "OFS" | "NONE";
  revenue: number | null;
  operatingIncome: number | null;
  netIncome: number | null;
  operatingMargin: number | null;
  debtRatio: number | null;
  roe: number | null;
}

interface CompareEntry {
  corpCode: string;
  corpName: string;
  latest: YearlyFinancial | null;
}

function formatEok(value: number | null): string {
  if (value === null) return "N/A";
  const eok = value / 100_000_000;
  if (Math.abs(eok) >= 10_000) {
    return `${(eok / 10_000).toFixed(2)}조`;
  }
  return `${Math.round(eok).toLocaleString("ko-KR")}억`;
}

function formatRatio(value: number | null): string {
  if (value === null) return "N/A";
  return `${value.toFixed(1)}%`;
}

export default function ComparePage() {
  const [entries, setEntries] = useState<CompareEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const corpsParam = params.get("corps") || "00126380,00164779";
    const namesParam = params.get("names") || "삼성전자,SK하이닉스";

    const corpCodes = corpsParam.split(",").filter(Boolean).slice(0, 3);
    const corpNames = namesParam.split(",");

    let active = true;
    Promise.all(
      corpCodes.map(async (code, idx): Promise<CompareEntry> => {
        try {
          const res = await fetch(
            `/api/companies/${encodeURIComponent(code)}/financials`
          );
          const data = await res.json();
          const list: YearlyFinancial[] = res.ok ? (data.financials ?? []) : [];
          const latest =
            [...list].reverse().find((f) => f.fsDiv !== "NONE") ?? null;
          return {
            corpCode: code,
            corpName: data.company?.corp_name || corpNames[idx] || code,
            latest,
          };
        } catch {
          return {
            corpCode: code,
            corpName: corpNames[idx] || code,
            latest: null,
          };
        }
      })
    ).then((resEntries) => {
      if (active) {
        setEntries(resEntries);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const amountChartData = entries.map((e) => ({
    name: e.corpName,
    매출액: e.latest?.revenue ? Math.round(e.latest.revenue / 100_000_000) : 0,
    영업이익: e.latest?.operatingIncome
      ? Math.round(e.latest.operatingIncome / 100_000_000)
      : 0,
    당기순이익: e.latest?.netIncome
      ? Math.round(e.latest.netIncome / 100_000_000)
      : 0,
  }));

  const ratioChartData = entries.map((e) => ({
    name: e.corpName,
    영업이익률: e.latest?.operatingMargin ?? 0,
    ROE: e.latest?.roe ?? 0,
    부채비율: e.latest?.debtRatio ?? 0,
  }));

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
            <Link href="/#valuation" className="hover:text-[#2563EB] transition-colors">
              기업가치 평가
            </Link>
            <Link href="/ai-report" className="hover:text-[#2563EB] transition-colors">
              AI 리포트
            </Link>
            <Link href="/compare" className="text-[#2563EB]">
              기업 비교
            </Link>
          </nav>
          <HeaderAuthControl />
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-10 space-y-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#2563EB] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            메인 대시보드로 돌아가기
          </Link>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0F172A] flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#2563EB]" />
            선택 기업 재무정보 막대그래프 비교
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            선택하신 {entries.length}개 기업의 최근 사업연도 실적과 재무비율을 막대그래프로 비교합니다.
          </p>
        </div>

        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2 text-sm font-semibold text-[#2563EB]">
            <Loader2 className="w-5 h-5 animate-spin" />
            OpenDART에서 비교 데이터를 불러오는 중...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-[#E2E8F0]">
                <CardHeader>
                  <CardTitle className="text-lg">
                    실적 규모 비교 (단위: 억원)
                  </CardTitle>
                  <CardDescription>
                    매출액 · 영업이익 · 당기순이익 비교
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={amountChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip
                        formatter={(val: unknown) =>
                          `${Number(val).toLocaleString("ko-KR")}억원`
                        }
                      />
                      <Legend />
                      <Bar dataKey="매출액" fill="#0F172A" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="영업이익" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="당기순이익" fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-[#E2E8F0]">
                <CardHeader>
                  <CardTitle className="text-lg">
                    수익성 · 안정성 비율 비교 (단위: %)
                  </CardTitle>
                  <CardDescription>
                    영업이익률 · ROE · 부채비율 비교
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ratioChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(val: unknown) => `${Number(val).toFixed(1)}%`} />
                      <Legend />
                      <Bar dataKey="영업이익률" fill="#10B981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="ROE" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="부채비율" fill="#64748B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card className="border-[#E2E8F0]">
              <CardHeader>
                <CardTitle className="text-lg">상세 재무지표 비교 표</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      <th className="py-2 text-left font-semibold">기업명</th>
                      <th className="py-2 font-semibold">기준연도</th>
                      <th className="py-2 font-semibold">매출액</th>
                      <th className="py-2 font-semibold">영업이익</th>
                      <th className="py-2 font-semibold">영업이익률</th>
                      <th className="py-2 font-semibold">ROE</th>
                      <th className="py-2 font-semibold">부채비율</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {entries.map((e) => (
                      <tr key={e.corpCode}>
                        <td className="py-2.5 text-left font-bold text-[#0F172A]">
                          {e.corpName}
                        </td>
                        <td className="py-2.5 text-[#64748B]">
                          {e.latest ? `${e.latest.year}년` : "N/A"}
                        </td>
                        <td className="py-2.5 tabular-nums">
                          {formatEok(e.latest?.revenue ?? null)}
                        </td>
                        <td className="py-2.5 tabular-nums">
                          {formatEok(e.latest?.operatingIncome ?? null)}
                        </td>
                        <td className="py-2.5 tabular-nums text-[#10B981] font-semibold">
                          {formatRatio(e.latest?.operatingMargin ?? null)}
                        </td>
                        <td className="py-2.5 tabular-nums text-[#2563EB] font-semibold">
                          {formatRatio(e.latest?.roe ?? null)}
                        </td>
                        <td className="py-2.5 tabular-nums">
                          {formatRatio(e.latest?.debtRatio ?? null)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
