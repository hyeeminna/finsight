import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";

export interface CorpItem {
  corp_code: string;
  corp_name: string;
  stock_code: string;
}

export interface YearlyFinancial {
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

interface DartAccountRow {
  currency?: string;
  sj_div?: string;
  account_nm?: string;
  thstrm_amount?: string;
}

let cachedCorps: CorpItem[] | null = null;
let cachedAt = 0;
const CORP_CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getDartApiKey(): string {
  const key = process.env.DART_API_KEY;
  if (!key) {
    throw new Error("DART_API_KEY 환경변수가 설정되어 있지 않습니다.");
  }
  return key;
}

export async function getCorpList(): Promise<CorpItem[]> {
  if (cachedCorps && Date.now() - cachedAt < CORP_CACHE_TTL_MS) {
    return cachedCorps;
  }

  const key = getDartApiKey();
  const res = await fetch(
    `https://opendart.fss.or.kr/api/corpCode.xml?crtfc_key=${encodeURIComponent(key)}`,
    { cache: "no-store" }
  );

  if (!res.ok) {
    throw new Error(`OpenDART 고유번호 조회 실패 (HTTP ${res.status})`);
  }

  const arrayBuffer = await res.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const xmlFile = zip.file("CORPCODE.xml");
  if (!xmlFile) {
    throw new Error("CORPCODE.xml 파일을 찾을 수 없습니다.");
  }

  const xmlText = await xmlFile.async("text");
  const parser = new XMLParser({
    ignoreAttributes: true,
    parseTagValue: false,
  });
  const parsed = parser.parse(xmlText);
  const list = parsed?.result?.list;

  if (!Array.isArray(list)) {
    throw new Error("OpenDART 기업 목록 파싱에 실패했습니다.");
  }

  const listed: CorpItem[] = [];
  for (const item of list) {
    const stockCode = String(item.stock_code ?? "").trim();
    const corpCode = String(item.corp_code ?? "").trim();
    const corpName = String(item.corp_name ?? "").trim();
    if (stockCode.length === 6 && corpCode && corpName) {
      listed.push({
        corp_code: corpCode,
        corp_name: corpName,
        stock_code: stockCode,
      });
    }
  }

  cachedCorps = listed;
  cachedAt = Date.now();
  return listed;
}

export async function searchCorps(query: string): Promise<CorpItem[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const corps = await getCorpList();
  return corps
    .filter(
      (c) =>
        c.corp_name.toLowerCase().includes(q) ||
        c.stock_code.includes(q)
    )
    .slice(0, 15);
}

function parseAmount(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned || cleaned === "-") return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function findAccountAmount(
  rows: DartAccountRow[],
  sjDivs: string[],
  names: string[]
): number | null {
  for (const sj of sjDivs) {
    for (const name of names) {
      const exact = rows.find(
        (r) => r.sj_div === sj && r.account_nm?.trim() === name
      );
      if (exact) {
        const val = parseAmount(exact.thstrm_amount);
        if (val !== null) return val;
      }
    }
  }
  for (const name of names) {
    const fallback = rows.find((r) => r.account_nm?.trim() === name);
    if (fallback) {
      const val = parseAmount(fallback.thstrm_amount);
      if (val !== null) return val;
    }
  }
  return null;
}

async function fetchSingleYear(
  corpCode: string,
  year: string,
  fsDiv: "CFS" | "OFS"
): Promise<{ status: string; list: DartAccountRow[] }> {
  const key = getDartApiKey();
  const params = new URLSearchParams({
    crtfc_key: key,
    corp_code: corpCode,
    bsns_year: year,
    reprt_code: "11011",
    fs_div: fsDiv,
  });

  const res = await fetch(
    `https://opendart.fss.or.kr/api/fnlttSinglAcntAll.json?${params.toString()}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(`OpenDART 재무제표 조회 실패 (HTTP ${res.status})`);
  }
  const data = await res.json();
  return {
    status: String(data.status ?? ""),
    list: Array.isArray(data.list) ? data.list : [],
  };
}

function roundRatio(num: number | null, den: number | null): number | null {
  if (num === null || den === null || den === 0) return null;
  return Math.round((num / den) * 1000) / 10;
}

export async function getCompanyFinancials(
  corpCode: string,
  years: string[] = ["2023", "2024", "2025"]
): Promise<YearlyFinancial[]> {
  const results = await Promise.all(
    years.map(async (year): Promise<YearlyFinancial> => {
      let fsDiv: "CFS" | "OFS" | "NONE" = "CFS";
      let resp = await fetchSingleYear(corpCode, year, "CFS");

      if (resp.status === "013") {
        fsDiv = "OFS";
        resp = await fetchSingleYear(corpCode, year, "OFS");
      }

      if (!["000","013"].includes(resp.status)) throw new Error("DART 조회 실패");
      if (resp.status !== "000" || !resp.list.length || resp.list.some(r=>r.currency && r.currency !== "KRW")) {
        return {
          year,
          fsDiv: "NONE",
          revenue: null,
          operatingIncome: null,
          netIncome: null,
          totalAssets: null,
          totalLiabilities: null,
          totalEquity: null,
          operatingMargin: null,
          netMargin: null,
          debtRatio: null,
          roe: null,
          roa: null,
        };
      }

      const rows = resp.list;
      const revenue = findAccountAmount(rows, ["IS", "CIS"], [
        "매출액",
        "수익(매출액)",
        "영업수익",
      ]);
      const operatingIncome = findAccountAmount(rows, ["IS", "CIS"], [
        "영업이익",
        "영업이익(손실)",
      ]);
      const netIncome = findAccountAmount(rows, ["IS", "CIS"], [
        "당기순이익",
        "당기순이익(손실)",
        "지배기업의 소유주에게 귀속되는 당기순이익",
      ]);
      const totalAssets = findAccountAmount(rows, ["BS"], ["자산총계"]);
      const totalLiabilities = findAccountAmount(rows, ["BS"], ["부채총계"]);
      const totalEquity = findAccountAmount(rows, ["BS"], [
        "자본총계",
        "지배기업 소유주지분",
      ]);

      return {
        year,
        fsDiv,
        revenue,
        operatingIncome,
        netIncome,
        totalAssets,
        totalLiabilities,
        totalEquity,
        operatingMargin: roundRatio(operatingIncome, revenue),
        netMargin: roundRatio(netIncome, revenue),
        debtRatio: roundRatio(totalLiabilities, totalEquity),
        roe: roundRatio(netIncome, totalEquity),
        roa: roundRatio(netIncome, totalAssets),
      };
    })
  );

  return results;
}
