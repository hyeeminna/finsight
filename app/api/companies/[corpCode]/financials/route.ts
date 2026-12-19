import { NextRequest, NextResponse } from "next/server";
import { getCompanyFinancials, getCorpList } from "@/lib/dart";
import { mapYear, storedYears } from "@/lib/supabase/finance";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ corpCode: string }> }
) {
  const id=(await context.params).corpCode.toUpperCase();
  if(!/^(?:[A-Z0-9]{6}|[0-9]{8})$/.test(id))
    return NextResponse.json({error:"기업 코드를 확인하세요."},{status:400});
  try {
    const stored=await storedYears(id).catch(()=>null);
    const company=stored?.company??(await getCorpList()).find(c=>c.corp_code===id||c.stock_code===id);
    if(!company)return NextResponse.json({error:"기업을 찾을 수 없습니다."},{status:404});
    const sources:Record<string,string>={};
    const financials=await Promise.all(["2023","2024","2025"].map(async year=>{
      const row=stored?.rows.find(r=>String(r.year)===year);
      if(row&&row.scope&&row.report_status!=="NO_DATA"){
        sources[year]=row.balance_check==="REVIEW"?"review":row.currency!=="KRW"?"non_krw":"supabase";
        return mapYear(row);
      }
      try {
        const [result]=await getCompanyFinancials(company.corp_code,[year]);
        sources[year]=result.fsDiv==="NONE"?"unavailable":"dart";
        return result;
      } catch {
        sources[year]="error";
        return null;
      }
    }));
    if(financials.every(v=>!v))return NextResponse.json({error:"재무정보를 불러오지 못했습니다."},{status:502});
    return NextResponse.json({company,financials:financials.filter(Boolean),sources});
  } catch {
    return NextResponse.json({error:"재무정보 조회 중 오류가 발생했습니다."},{status:502});
  }
}
