"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Search,
  TrendingUp,
  Sparkles,
  Building2,
  Calculator,
  Loader2,
  AlertCircle,
  Bookmark,
  ShieldCheck,
  BarChart3,
  Scale,
  FolderHeart,
  ArrowRight,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { AnimatedMetric } from "@/components/animated-metric";
import { HeaderAuthControl } from "@/components/auth/header-auth-control";
import { useAuth } from "@/components/auth/auth-context";

interface CorpItem {
  corp_code: string;
  corp_name: string;
  stock_code: string;
}

interface YearlyFinancial {
  year: string;
  fsDiv: "CFS" | "OFS" | "NONE";
  revenue: number | null;
  operatingIncome: number | null;
  netIncome: number | null;
  totalAssets: number | null;
  totalLiabilities: number | null;
  totalEquity: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  debtRatio: number | null;
  roe: number | null;
  roa: number | null;
}

const RECOMMENDED_CORPS: CorpItem[] = [
  { corp_code: "00126380", corp_name: "삼성전자", stock_code: "005930" },
  { corp_code: "00164779", corp_name: "SK하이닉스", stock_code: "000660" },
  { corp_code: "00266961", corp_name: "NAVER", stock_code: "035420" },
  { corp_code: "00258801", corp_name: "카카오", stock_code: "035720" },
  { corp_code: "00164742", corp_name: "현대자동차", stock_code: "005380" },
];

const HERO_CONTAINER_VARIANTS = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const HERO_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut" as const,
    },
  },
};

const FEATURES = [
  {
    num: "①",
    title: "재무분석",
    desc: "복잡한 재무제표를 직관적인 차트와 핵심 지표로 확인하세요.",
    icon: BarChart3,
  },
  {
    num: "②",
    title: "기업가치 평가",
    desc: "나만의 재무 조건에 맞는 기업을 발견하세요.",
    icon: Scale,
  },
  {
    num: "③",
    title: "AI 리포트",
    desc: "AI가 분석한 기업의 성장성과 위험요인을 확인하세요.",
    icon: Sparkles,
  },
  {
    num: "④",
    title: "MY 리서치",
    desc: "관심 기업과 투자 아이디어를 체계적으로 관리하세요.",
    icon: FolderHeart,
  },
];

const FAQS = [
  {
    q: "FIN:SIGHT는 어떤 서비스인가요?",
    a: "금융감독원 OpenDART의 실제 기업 재무정보와 Google Gemini AI를 결합해 국내 상장기업의 재무분석, 기업가치 평가, AI 리포트를 제공하는 금융 리서치 플랫폼입니다.",
  },
  {
    q: "기업 재무정보는 어디에서 제공되나요?",
    a: "모든 재무제표 및 기업 고유번호 데이터는 금융감독원 전자공시시스템(OpenDART) 공식 API를 통해 실시간으로 조회·활용됩니다.",
  },
  {
    q: "기업가치는 어떻게 계산하나요?",
    a: "최근 사업연도 당기순이익을 기반으로 사용자가 직접 예상 순이익 성장률, 목표 PER, 발행주식수를 조정하여 적정 시가총액과 추정 주가를 시뮬레이션할 수 있습니다.",
  },
  {
    q: "AI 기업분석은 어떻게 이루어지나요?",
    a: "OpenDART에서 조회한 실제 재무제표 및 재무비율 데이터를 Google Gemini 모델에 컨텍스트로 전달하여 기업개요, 재무 건전성, 투자 포인트, 리스크 요인을 구조화해 제공합니다.",
  },
  {
    q: "관심 기업과 분석 결과를 저장할 수 있나요?",
    a: "현재 화면에서 관심 기업 등록(북마크) 및 선호 기업 비교(최대 3개)를 바로 체험할 수 있으며, 향후 Supabase Auth 연동을 통해 계정별 영구 저장 기능이 제공됩니다.",
  },
];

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

export default function FinsightDashboard() {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CorpItem[]>([]);
  const [searching, setSearching] = useState(false);

  const [selectedCorp, setSelectedCorp] = useState<CorpItem>(RECOMMENDED_CORPS[0]);
  const [financials, setFinancials] = useState<YearlyFinancial[]>([]);
  const [loadingFinancials, setLoadingFinancials] = useState(false);
  const [financialError, setFinancialError] = useState<string | null>(null);

  const { user } = useAuth();
  const [bookmarkedCodes, setBookmarkedCodes] = useState<string[]>(["00126380"]);
  const [compareCorps, setCompareCorps] = useState<CorpItem[]>([
    RECOMMENDED_CORPS[0],
    RECOMMENDED_CORPS[1],
  ]);
  const [compareQuery, setCompareQuery] = useState("");
  const [compareSearchResults, setCompareSearchResults] = useState<CorpItem[]>([]);
  const [compareSearching, setCompareSearching] = useState(false);
  const [compareData, setCompareData] = useState<
    Record<string, YearlyFinancial | null>
  >({});

  const financialsCacheRef = useRef<Map<string, YearlyFinancial[]>>(new Map());

  // PER Valuation Simulator state
  const [growthRate, setGrowthRate] = useState<number>(10);
  const [targetPer, setTargetPer] = useState<number>(15);
  const [sharesMillion, setSharesMillion] = useState<number>(5969);

  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const loadCompanyFinancials = useCallback(async (corp: CorpItem) => {
    setSelectedCorp(corp);
    setFinancialError(null);

    const cached = financialsCacheRef.current.get(corp.corp_code);
    if (cached) {
      setFinancials(cached);
      return;
    }

    setLoadingFinancials(true);
    try {
      const res = await fetch(
        `/api/companies/${encodeURIComponent(corp.corp_code)}/financials`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "재무정보를 불러오지 못했습니다.");
      }
      const list: YearlyFinancial[] = data.financials ?? [];
      financialsCacheRef.current.set(corp.corp_code, list);
      setFinancials(list);
    } catch (err) {
      setFinancialError(
        err instanceof Error ? err.message : "재무정보 조회 오류"
      );
      setFinancials([]);
    } finally {
      setLoadingFinancials(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(
      `/api/companies/${encodeURIComponent(RECOMMENDED_CORPS[0].corp_code)}/financials`
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "재무정보를 불러오지 못했습니다.");
        }
        return data;
      })
      .then((data) => {
        if (active) {
          const list: YearlyFinancial[] = data.financials ?? [];
          financialsCacheRef.current.set(RECOMMENDED_CORPS[0].corp_code, list);
          setFinancials(list);
        }
      })
      .catch((err) => {
        if (active) {
          setFinancialError(
            err instanceof Error ? err.message : "재무정보 조회 오류"
          );
        }
      });
    return () => {
      active = false;
    };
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

  useEffect(() => {
    if (!user) return;
    const raw = window.localStorage.getItem(`finsight_saved_${user.id}`);
    if (raw) {
      try {
        const parsed: CorpItem[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const id = requestAnimationFrame(() =>
            setBookmarkedCodes(parsed.map((c) => c.corp_code))
          );
          return () => cancelAnimationFrame(id);
        }
      } catch {
        // ignore invalid JSON
      }
    }
  }, [user]);

  function toggleBookmark(corp: CorpItem) {
    setBookmarkedCodes((prev) => {
      const exists = prev.includes(corp.corp_code);
      const nextCodes = exists
        ? prev.filter((c) => c !== corp.corp_code)
        : [...prev, corp.corp_code];

      if (user) {
        const key = `finsight_saved_${user.id}`;
        let currentList: CorpItem[] = [];
        try {
          const raw = window.localStorage.getItem(key);
          if (raw) currentList = JSON.parse(raw);
        } catch {
          currentList = [];
        }
        const nextList = exists
          ? currentList.filter((c) => c.corp_code !== corp.corp_code)
          : [
              ...currentList.filter((c) => c.corp_code !== corp.corp_code),
              corp,
            ];
        window.localStorage.setItem(key, JSON.stringify(nextList));
      }
      return nextCodes;
    });
  }

  function toggleCompareCorp(corp: CorpItem) {
    setCompareCorps((prev) => {
      const exists = prev.some((c) => c.corp_code === corp.corp_code);
      if (exists) {
        return prev.filter((c) => c.corp_code !== corp.corp_code);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), corp];
      }
      return [...prev, corp];
    });
  }

  async function handleCompareSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!compareQuery.trim()) return;
    setCompareSearching(true);
    try {
      const res = await fetch(
        `/api/companies/search?q=${encodeURIComponent(compareQuery.trim())}`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.results)) {
        setCompareSearchResults(data.results);
      }
    } finally {
      setCompareSearching(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function syncCompareFinancials() {
      const entries = await Promise.all(
        compareCorps.map(async (corp) => {
          let list = financialsCacheRef.current.get(corp.corp_code);
          if (!list) {
            try {
              const res = await fetch(
                `/api/companies/${encodeURIComponent(corp.corp_code)}/financials`
              );
              const data = await res.json();
              if (res.ok && Array.isArray(data.financials)) {
                list = data.financials;
                financialsCacheRef.current.set(corp.corp_code, list!);
              }
            } catch {
              list = undefined;
            }
          }
          const latest =
            list ? [...list].reverse().find((f) => f.fsDiv !== "NONE") ?? null : null;
          return [corp.corp_code, latest] as const;
        })
      );
      if (active) {
        setCompareData(Object.fromEntries(entries));
      }
    }
    syncCompareFinancials();
    return () => {
      active = false;
    };
  }, [compareCorps]);

  const latestValid =
    [...financials].reverse().find((f) => f.fsDiv !== "NONE") ?? null;

  const chartData = financials.map((f) => ({
    year: `${f.year}년`,
    매출액: f.revenue ? Math.round(f.revenue / 100_000_000) : 0,
    영업이익: f.operatingIncome
      ? Math.round(f.operatingIncome / 100_000_000)
      : 0,
  }));

  const baseNetIncome = latestValid?.netIncome ?? null;
  const estimatedNetIncome =
    baseNetIncome !== null ? baseNetIncome * (1 + growthRate / 100) : null;
  const fairMarketCap =
    estimatedNetIncome !== null ? estimatedNetIncome * targetPer : null;
  const fairPricePerShare =
    fairMarketCap !== null && sharesMillion > 0
      ? Math.round(fairMarketCap / (sharesMillion * 1_000_000))
      : null;

  const kpiCards = [
    {
      label: "매출액",
      value: latestValid?.revenue ?? null,
      type: "eok" as const,
      colorClass: "text-[#0F172A]",
    },
    {
      label: "영업이익",
      value: latestValid?.operatingIncome ?? null,
      type: "eok" as const,
      colorClass: "text-[#0F172A]",
    },
    {
      label: "영업이익률",
      value: latestValid?.operatingMargin ?? null,
      type: "ratio" as const,
      colorClass: "text-[#10B981]",
    },
    {
      label: "ROE",
      value: latestValid?.roe ?? null,
      type: "ratio" as const,
      colorClass: "text-[#2563EB]",
    },
    {
      label: "부채비율",
      value: latestValid?.debtRatio ?? null,
      type: "ratio" as const,
      colorClass: "text-[#0F172A]",
    },
  ];

  const isBookmarked = bookmarkedCodes.includes(selectedCorp.corp_code);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
        {/* [1. Header] */}
        <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
          <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-7 h-7 rounded-lg bg-[#0F172A] flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#10B981]" />
              </div>
              <span className="font-extrabold text-lg tracking-tight">
                <span className="text-[#0F172A]">FIN:</span>
                <span className="text-[#2563EB]">SIGHT</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#475569]">
              <a href="#analysis" className="hover:text-[#2563EB] transition-colors">
                재무분석
              </a>
              <Link href="/compare" className="hover:text-[#2563EB] transition-colors">
                기업 비교
              </Link>
              <a href="#valuation" className="hover:text-[#2563EB] transition-colors">
                기업가치 평가
              </a>
              <Link href="/ai-report" className="hover:text-[#2563EB] transition-colors">
                AI 리포트
              </Link>
              <Link href="/my-research" className="hover:text-[#2563EB] transition-colors">
                MY 리서치
              </Link>
            </nav>

            <HeaderAuthControl />
          </div>
          {/* Mobile Navigation Bar */}
          <nav className="md:hidden border-t border-[#E2E8F0] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-semibold text-[#475569] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <a href="#analysis" className="shrink-0 hover:text-[#2563EB]">
              재무분석
            </a>
            <Link href="/compare" className="shrink-0 hover:text-[#2563EB]">
              기업 비교
            </Link>
            <a href="#valuation" className="shrink-0 hover:text-[#2563EB]">
              기업가치 평가
            </a>
            <Link href="/ai-report" className="shrink-0 hover:text-[#2563EB]">
              AI 리포트
            </Link>
            <Link href="/my-research" className="shrink-0 hover:text-[#2563EB]">
              MY 리서치
            </Link>
          </nav>
        </header>

        {/* [0. Editorial Cover Landing Section] */}
        <section className="relative min-h-[540px] md:min-h-[620px] flex flex-col justify-between overflow-hidden bg-[#0F172A] text-white px-6 md:px-12 py-10 md:py-14">
          {/* Architectural / Geometric Glow Background with Motion */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ scale: [1, 1.08, 1], x: [0, 20, 0], y: [0, -14, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full bg-[#2563EB]/25 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1, 1.12, 1], x: [0, -18, 0], y: [0, 16, 0] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-1/3 right-1/4 w-[380px] h-[380px] rounded-full bg-[#10B981]/15 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1, 1.06, 1], y: [0, -20, 0] }}
              transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -bottom-32 -right-20 w-[520px] h-[520px] rounded-full bg-[#1E40AF]/30 blur-3xl"
            />
            <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(37,99,235,0.12)_0%,transparent_45%,rgba(16,185,129,0.08)_100%)]" />
          </div>

          {/* Top Row */}
          <div className="relative z-10 max-w-[1200px] w-full mx-auto flex items-start justify-between gap-4">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            >
              <h2 className="text-4xl sm:text-6xl md:text-[68px] font-extrabold tracking-tight leading-[1.05] text-white/95">
                FIN:SIGHT
                <br />
                <span className="text-[#60A5FA]">Research</span>
              </h2>
              <p className="mt-3 text-sm md:text-base text-[#94A3B8] font-medium tracking-wide">
                AI-Powered Korean Equity Financial Analysis
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
              className="flex flex-col items-end gap-6"
            >
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 backdrop-blur flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-[#10B981]" />
              </div>
              <span className="hidden sm:block text-[11px] tracking-[0.2em] text-[#94A3B8] uppercase [writing-mode:vertical-rl]">
                OpenDART · Gemini AI
              </span>
            </motion.div>
          </div>

          {/* Bottom Row */}
          <div className="relative z-10 max-w-[1200px] w-full mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-12">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="text-xs text-[#94A3B8] font-mono"
            >
              opendart.fss.or.kr · finsight.ai
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
              className="sm:text-right space-y-3"
            >
              <p className="text-xs md:text-sm text-[#94A3B8] font-medium">
                실시간 공시 데이터와 AI로 분석하는
              </p>
              <h3 className="text-2xl md:text-3xl font-bold leading-snug text-white">
                국내 상장기업 재무분석
                <br />
                기업가치 평가 플랫폼
              </h3>
              <div className="pt-1 inline-block">
                <motion.a
                  href="#search-hero"
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="inline-block"
                >
                  <Button className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-6 h-11 rounded-xl">
                    기업 검색하기
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </motion.a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* [2. Hero Section] */}
        <section id="search-hero" className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-[#F0F6FF]/60 to-white border-b border-[#E2E8F0] py-14 md:py-20">
          <motion.div
            className="max-w-[1200px] mx-auto px-6 text-center"
            variants={HERO_CONTAINER_VARIANTS}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={HERO_ITEM_VARIANTS}>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF0FF] text-[#002A78] text-xs font-semibold mb-5">
                <Sparkles className="w-3.5 h-3.5" />
                금융감독원 OpenDART · Google Gemini 기반
              </div>
            </motion.div>

            <motion.h1
              variants={HERO_ITEM_VARIANTS}
              className="text-3xl md:text-[52px] md:leading-[64px] font-extrabold tracking-tight text-[#0F172A] mb-4"
            >
              데이터로 읽는,{" "}
              <span className="text-[#2563EB]">기업의 가치</span>
            </motion.h1>

            <motion.p
              variants={HERO_ITEM_VARIANTS}
              className="text-sm md:text-lg text-[#475569] max-w-2xl mx-auto mb-8"
            >
              복잡한 재무제표부터 미래 실적 추정까지, AI와 함께하는 스마트한 기업분석
            </motion.p>

            {/* Search Form (680px x 64px) */}
            <motion.div variants={HERO_ITEM_VARIANTS}>
              <form
                onSubmit={handleSearch}
                className="max-w-[680px] min-h-[64px] mx-auto flex items-center gap-2 bg-white px-3 py-2 rounded-2xl border border-[#CBD5E1] shadow-sm focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15"
              >
                <Search className="w-5 h-5 text-[#64748B] ml-2 shrink-0" />
                <Input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="기업명 또는 종목코드 검색"
                  className="border-0 shadow-none focus-visible:ring-0 text-base h-12"
                />
                <Button
                  type="submit"
                  disabled={searching}
                  className="h-12 px-6 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold shrink-0"
                >
                  {searching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "기업분석"
                  )}
                </Button>
              </form>

              {searchResults.length > 0 && (
                <div className="max-w-[680px] mx-auto mt-2 bg-white border border-[#E2E8F0] rounded-xl shadow-md text-left overflow-hidden">
                  <div className="px-4 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                    검색 결과 ({searchResults.length}건)
                  </div>
                  <ul className="divide-y divide-[#E2E8F0] max-h-60 overflow-y-auto">
                    {searchResults.map((item) => (
                      <li key={item.corp_code}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchResults([]);
                            setQuery(item.corp_name);
                            loadCompanyFinancials(item);
                          }}
                          className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#F8FAFC] text-sm transition-colors"
                        >
                          <span className="font-semibold text-[#0F172A]">
                            {item.corp_name}
                          </span>
                          <span className="text-xs font-mono text-[#64748B]">
                            {item.stock_code}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>

            {/* Recommended Chips */}
            <motion.div
              variants={HERO_ITEM_VARIANTS}
              className="mt-5 flex flex-wrap items-center justify-center gap-2"
            >
              {RECOMMENDED_CORPS.map((corp) => {
                const active = selectedCorp.corp_code === corp.corp_code;
                return (
                  <button
                    key={corp.corp_code}
                    type="button"
                    onClick={() => loadCompanyFinancials(corp)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 hover:-translate-y-0.5 ${
                      active
                        ? "bg-[#0F172A] text-white border-[#0F172A] shadow-sm"
                        : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#2563EB]"
                    }`}
                  >
                    {corp.corp_name}
                  </button>
                );
              })}
            </motion.div>
          </motion.div>
        </section>

        {/* [3. 기업분석 미리보기 영역] */}
        <main id="analysis" className="max-w-[1200px] w-full mx-auto px-6 py-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center">
                <Building2 className="w-6 h-6 text-[#2563EB]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-[#0F172A]">
                    {selectedCorp.corp_name}
                  </h2>
                  {selectedCorp.stock_code && (
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">
                      {selectedCorp.stock_code}
                    </span>
                  )}
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#EEF0FF] text-[#002A78]">
                    KOSPI
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(selectedCorp)}
                    aria-label="관심 기업 등록"
                    className={`p-1.5 rounded-lg border transition-colors ${
                      isBookmarked
                        ? "bg-[#FEF3C7] border-[#F59E0B] text-[#D97706]"
                        : "bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <Bookmark className="w-4 h-4" fill={isBookmarked ? "currentColor" : "none"} />
                  </button>
                </div>
                <p className="text-xs text-[#64748B] mt-1">
                  재무정보 기준일:{" "}
                  {latestValid
                    ? `${latestValid.year}년 사업보고서 (${latestValid.fsDiv === "CFS" ? "연결" : "개별"})`
                    : "OpenDART 조회 중"}
                </p>
              </div>
            </div>
            {loadingFinancials && (
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB]">
                <Loader2 className="w-4 h-4 animate-spin" />
                OpenDART에서 재무제표를 불러오는 중...
              </div>
            )}
          </div>

          {financialError && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{financialError}</span>
            </div>
          )}

          {/* 상단 주요 지표 카드 5개 */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {kpiCards.map((kpi, idx) => (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.1,
                  ease: "easeOut",
                }}
              >
                <Card className="border-[#E2E8F0] transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:border-[#2563EB]">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs">{kpi.label}</CardDescription>
                    <CardTitle
                      className={`text-xl font-bold tabular-nums ${kpi.colorClass}`}
                    >
                      <AnimatedMetric value={kpi.value} type={kpi.type} />
                    </CardTitle>
                  </CardHeader>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* 좌측 복합 차트 + 우측 AI 기업분석 요약 카드 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-[#E2E8F0]">
              <CardHeader>
                <CardTitle className="text-lg">최근 3개년 매출액 및 영업이익 추이</CardTitle>
                <CardDescription>
                  매출액(막대) · 영업이익(선) 복합 차트 (단위: 억원, OpenDART 실제 실적)
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {isClient ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="year" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip
                        formatter={(val: unknown) =>
                          `${Number(val).toLocaleString("ko-KR")}억원`
                        }
                      />
                      <Legend />
                      <Bar
                        dataKey="매출액"
                        fill="#0F172A"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={true}
                        animationDuration={700}
                        animationEasing="ease-out"
                      />
                      <Line
                        type="monotone"
                        dataKey="영업이익"
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: "#2563EB" }}
                        isAnimationActive={true}
                        animationDuration={700}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#64748B]">
                    차트 로딩 중...
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-[#E2E8F0] flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#2563EB]" />
                    AI 기업분석 요약
                  </CardTitle>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#64748B]">
                    실제 재무 기반 요약
                  </span>
                </div>
                <CardDescription>
                  {selectedCorp.corp_name}의 핵심 재무지표를 바탕으로 한 요약 분석입니다.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="font-semibold text-[#0F172A]">성장성 분석: </span>
                  <span className="text-[#475569]">
                    최근 매출액 {formatEok(latestValid?.revenue ?? null)} 기록
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="font-semibold text-[#0F172A]">수익성 분석: </span>
                  <span className="text-[#475569]">
                    영업이익률 {formatRatio(latestValid?.operatingMargin ?? null)}, ROE{" "}
                    {formatRatio(latestValid?.roe ?? null)}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="font-semibold text-[#0F172A]">재무안정성 분석: </span>
                  <span className="text-[#475569]">
                    부채비율 {formatRatio(latestValid?.debtRatio ?? null)}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="font-semibold text-[#0F172A]">주요 리스크: </span>
                  <span className="text-[#475569]">
                    글로벌 거시경제 변동성 및 업황 사이클 점검 필요
                  </span>
                </div>
                <div className="pt-2">
                  <Link
                    href={`/ai-report?corpCode=${encodeURIComponent(selectedCorp.corp_code)}&name=${encodeURIComponent(selectedCorp.corp_name)}&stockCode=${encodeURIComponent(selectedCorp.stock_code)}`}
                  >
                    <Button className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white">
                      AI 리포트 자세히 보기
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* PER Valuation Simulator */}
          <Card id="valuation" className="border-[#E2E8F0]">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#2563EB]" />
                <CardTitle className="text-lg">PER 기반 기업가치 평가 시뮬레이터</CardTitle>
              </div>
              <CardDescription>
                최근 사업연도 당기순이익을 기준으로 예상 성장률과 목표 PER을 적용해 적정 기업가치를 추정합니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#475569] block mb-1">
                    예상 순이익 성장률 ({growthRate}%)
                  </label>
                  <input
                    type="range"
                    min={-30}
                    max={50}
                    value={growthRate}
                    onChange={(e) => setGrowthRate(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#475569] block mb-1">
                    목표 PER ({targetPer}배)
                  </label>
                  <input
                    type="range"
                    min={5}
                    max={40}
                    value={targetPer}
                    onChange={(e) => setTargetPer(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#475569] block mb-1">
                    발행주식수 (백만주)
                  </label>
                  <Input
                    type="number"
                    value={sharesMillion}
                    onChange={(e) => setSharesMillion(Number(e.target.value) || 0)}
                    className="h-9"
                  />
                </div>
              </div>

              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center bg-[#F8FAFC] p-5 rounded-xl border border-[#E2E8F0]">
                <div>
                  <p className="text-xs text-[#64748B]">예상 순이익</p>
                  <p className="text-xl font-bold mt-1 tabular-nums">
                    {formatEok(estimatedNetIncome)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">적정 시가총액</p>
                  <p className="text-xl font-bold text-[#2563EB] mt-1 tabular-nums">
                    {formatEok(fairMarketCap)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">추정 적정 주가</p>
                  <p className="text-2xl font-extrabold text-[#10B981] mt-1 tabular-nums">
                    {fairPricePerShare !== null
                      ? `${fairPricePerShare.toLocaleString("ko-KR")}원`
                      : "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>

        {/* [4. 데이터 신뢰성 영역] */}
        <section className="bg-[#F8FAFC] border-y border-[#E2E8F0] py-6">
          <div className="max-w-[1200px] mx-auto px-6 flex flex-wrap items-center justify-center gap-6 md:gap-12 text-xs md:text-sm font-semibold text-[#475569]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
              금융감독원 OpenDART 기반 재무정보
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2563EB]" />
              Google Gemini 기반 AI 분석
            </div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#10B981]" />
              국내 상장기업 재무분석 지원
            </div>
          </div>
        </section>

        {/* [5. Features & Benefits Section] */}
        <section id="my-research" className="max-w-[1200px] w-full mx-auto px-6 py-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl md:text-4xl font-bold text-[#0F172A] mb-3">
              기업분석에 필요한 모든 기능을 한곳에
            </h2>
            <p className="text-sm md:text-base text-[#475569]">
              기업 발굴부터 재무분석, 가치평가까지 하나의 플랫폼에서 경험하세요.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card
                  key={f.title}
                  className="border-[#E2E8F0] transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:border-[#2563EB]"
                >
                  <CardHeader>
                    <div className="w-10 h-10 rounded-xl bg-[#EEF0FF] text-[#2563EB] flex items-center justify-center mb-3">
                      <Icon className="w-5 h-5" />
                    </div>
                    <CardTitle className="text-lg">
                      {f.num} {f.title}
                    </CardTitle>
                    <CardDescription className="text-sm leading-relaxed pt-1">
                      {f.desc}
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </section>

        {/* [6. FAQ Section] */}
        <section className="bg-[#F8FAFC] border-t border-[#E2E8F0] py-16">
          <div className="max-w-[800px] mx-auto px-6">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-[#0F172A] mb-8">
              자주 묻는 질문
            </h2>
            <Accordion className="bg-white rounded-2xl border border-[#E2E8F0] px-6">
              {FAQS.map((item, idx) => (
                <AccordionItem key={item.q} value={`faq-${idx}`}>
                  <AccordionTrigger className="text-left font-semibold text-[#0F172A]">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-[#475569] leading-relaxed">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* [7. Final CTA Section] */}
        <section className="bg-[#0F172A] text-white py-16">
          <div className="max-w-[1200px] mx-auto px-6 text-center space-y-6">
            <h2 className="text-2xl md:text-4xl font-extrabold">
              당신의 첫 번째 기업 리서치를 시작하세요.
            </h2>
            <p className="text-sm md:text-base text-[#CBD5E1]">
              기업의 숫자 속에서 새로운 가능성을 발견해 보세요.
            </p>

            {/* 선호 기업별 비교 (총 3개까지 가능 - 전체 기업 검색 지원) */}
            <div className="max-w-3xl mx-auto bg-white/5 border border-white/10 rounded-2xl p-5 text-left space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#94A3B8]">
                  선호 기업별 비교 (총 3개까지 선택 가능 · 현재 {compareCorps.length}/3)
                </p>
                <form
                  onSubmit={handleCompareSearch}
                  className="flex items-center gap-1.5"
                >
                  <Input
                    type="text"
                    value={compareQuery}
                    onChange={(e) => setCompareQuery(e.target.value)}
                    placeholder="비교할 기업명/종목코드 검색"
                    className="h-8 w-52 bg-white/10 border-white/20 text-white placeholder:text-[#94A3B8] text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={compareSearching}
                    className="h-8 px-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs"
                  >
                    {compareSearching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      "검색"
                    )}
                  </Button>
                </form>
              </div>

              {compareSearchResults.length > 0 && (
                <div className="bg-[#1E293B] border border-white/10 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                  {compareSearchResults.map((item) => (
                    <button
                      key={item.corp_code}
                      type="button"
                      onClick={() => {
                        toggleCompareCorp(item);
                        setCompareSearchResults([]);
                        setCompareQuery("");
                      }}
                      className="w-full px-3 py-2 flex items-center justify-between text-xs text-white hover:bg-white/10 border-b border-white/5 last:border-0"
                    >
                      <span className="font-semibold">{item.corp_name}</span>
                      <span className="text-[#94A3B8] font-mono">
                        {item.stock_code} · 비교 추가
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {RECOMMENDED_CORPS.map((corp) => {
                  const selected = compareCorps.some(
                    (c) => c.corp_code === corp.corp_code
                  );
                  return (
                    <button
                      key={corp.corp_code}
                      type="button"
                      onClick={() => toggleCompareCorp(corp)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        selected
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-transparent text-[#CBD5E1] border-white/20 hover:border-white/50"
                      }`}
                    >
                      {corp.corp_name} {selected ? "✓" : "+"}
                    </button>
                  );
                })}
                {compareCorps
                  .filter(
                    (c) => !RECOMMENDED_CORPS.some((r) => r.corp_code === c.corp_code)
                  )
                  .map((corp) => (
                    <button
                      key={corp.corp_code}
                      type="button"
                      onClick={() => toggleCompareCorp(corp)}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold border bg-[#2563EB] text-white border-[#2563EB]"
                    >
                      {corp.corp_name} ✓
                    </button>
                  ))}
              </div>

              {compareCorps.length > 0 && (
                <div className="overflow-x-auto pt-2 border-t border-white/10">
                  <table className="w-full min-w-[480px] text-xs text-right">
                    <thead>
                      <tr className="text-[#94A3B8] border-b border-white/10">
                        <th className="py-2 pr-3 text-left font-semibold">기업명</th>
                        <th className="py-2 px-2.5 font-semibold">매출액</th>
                        <th className="py-2 px-2.5 font-semibold">영업이익</th>
                        <th className="py-2 px-2.5 font-semibold">영업이익률</th>
                        <th className="py-2 px-2.5 font-semibold">ROE</th>
                        <th className="py-2 pl-2.5 font-semibold">부채비율</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {compareCorps.map((corp) => {
                        const d = compareData[corp.corp_code];
                        return (
                          <tr key={corp.corp_code}>
                            <td className="py-2 pr-3 text-left font-semibold text-white whitespace-nowrap">
                              {corp.corp_name}
                            </td>
                            <td className="py-2 px-2.5 tabular-nums text-[#E2E8F0] whitespace-nowrap">
                              {formatEok(d?.revenue ?? null)}
                            </td>
                            <td className="py-2 px-2.5 tabular-nums text-[#E2E8F0] whitespace-nowrap">
                              {formatEok(d?.operatingIncome ?? null)}
                            </td>
                            <td className="py-2 px-2.5 tabular-nums text-[#10B981] whitespace-nowrap">
                              {formatRatio(d?.operatingMargin ?? null)}
                            </td>
                            <td className="py-2 px-2.5 tabular-nums text-[#60A5FA] whitespace-nowrap">
                              {formatRatio(d?.roe ?? null)}
                            </td>
                            <td className="py-2 pl-2.5 tabular-nums text-[#E2E8F0] whitespace-nowrap">
                              {formatRatio(d?.debtRatio ?? null)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <Link
                href={`/compare?corps=${encodeURIComponent(
                  compareCorps.map((c) => c.corp_code).join(",")
                )}&names=${encodeURIComponent(
                  compareCorps.map((c) => c.corp_name).join(",")
                )}`}
              >
                <Button
                  size="lg"
                  className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-8 h-12 rounded-xl"
                >
                  기업분석 시작하기
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* [8. Footer] */}
        <footer className="bg-white border-t border-[#E2E8F0] py-8">
          <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
            <div className="font-extrabold text-sm">
              <span className="text-[#0F172A]">FIN:</span>
              <span className="text-[#2563EB]">SIGHT</span>
            </div>
            <div className="text-center md:text-right space-y-1">
              <p>
                데이터 출처: 금융감독원 OpenDART · 투자 판단에 대한 책임은 이용자 본인에게 있습니다.
              </p>
              <p>
                FIN:SIGHT · 금융감독원 OpenDART API 및 Google Gemini API 기반 재무분석 서비스
              </p>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
