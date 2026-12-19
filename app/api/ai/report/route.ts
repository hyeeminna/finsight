import { NextRequest, NextResponse } from "next/server";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";

const RequestSchema = z.object({
  companyName: z.string().min(1),
  stockCode: z.string().optional(),
  financials: z.array(
    z.object({
      year: z.string(),
      fsDiv: z.string(),
      revenue: z.number().nullable(),
      operatingIncome: z.number().nullable(),
      netIncome: z.number().nullable(),
      totalAssets: z.number().nullable(),
      totalLiabilities: z.number().nullable(),
      totalEquity: z.number().nullable(),
      operatingMargin: z.number().nullable(),
      netMargin: z.number().nullable(),
      debtRatio: z.number().nullable(),
      roe: z.number().nullable(),
      roa: z.number().nullable(),
    })
  ),
});

export async function POST(request: NextRequest) {
  try {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return NextResponse.json(
        { error: "GOOGLE_GENERATIVE_AI_API_KEY 환경변수가 설정되어 있지 않습니다." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "잘못된 요청 데이터입니다." },
        { status: 400 }
      );
    }

    const { companyName, stockCode, financials } = parsed.data;

    const prompt = `당신은 한국 상장기업 전문 애널리스트입니다.
아래는 금융감독원 OpenDART에서 조회한 ${companyName}${stockCode ? ` (${stockCode})` : ""}의 실제 재무 데이터(단위: 원, 비율: %)입니다.

${JSON.stringify(financials, null, 2)}

위 실제 데이터와 기업 정보를 바탕으로, 아래 4가지 목차를 갖춘 **마크다운(Markdown) 문서 형식**의 기업분석 리포트를 한국어로 작성해 주세요.
데이터가 없는 연도나 항목은 추측하지 말고 '데이터 없음'으로 명시하세요.

## 1. 기업개요 및 설명
- 핵심 사업 영역, 시장 내 위치 및 비즈니스 모델 요약

## 2. 매출액·영업이익 및 재무 건전성·자본 효율성
- 최근 연도별 매출액, 영업이익, 당기순이익, 영업이익률 추이 분석
- 부채비율, ROE, ROA 등 재무 건전성 및 자본 효율성 평가

## 3. 핵심 강점 및 투자 포인트
- 경쟁 우위 요소 및 최소 2가지 이상의 구체적인 투자 포인트 제시

## 4. 국내외 변화, 향후 기대 가능성 및 유의해야 할 리스크 요인
- 글로벌/국내 산업 및 거시경제 환경 변화와 향후 성장 기대 요인
- 투자 시 반드시 유의해야 할 핵심 리스크 요인`;

    const { text } = await generateText({
      model: google("gemini-3.5-flash-lite"),
      prompt,
    });

    return NextResponse.json({ report: text });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "AI 리포트 생성 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
