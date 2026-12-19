import type { CorpItem, YearlyFinancial } from "@/lib/dart";
import { createSupabaseServerClient } from "./server";

type Company = {name:string;code:string;corp_code:string};
type Row = Company & {
  year:number; scope:"CFS"|"OFS"|null; currency:string|null;
  report_status:string; balance_check:string|null;
  revenue:number|null; operating_profit:number|null; net_income:number|null;
  assets:number|null; liabilities:number|null; equity:number|null;
  op_margin_pct:number|null; debt_pct:number|null; roe_total_pct:number|null; roa_pct:number|null;
};
function company(r:Company):CorpItem {
  return {corp_name:r.name,corp_code:r.corp_code,stock_code:r.code};
}
export async function searchStored(q:string) {
  const term=q.trim().replace(/[%_\\]/g,"");
  if(!term)return [];
  const db=createSupabaseServerClient();
  // One row per issuer in the 2025 snapshot, including issuers without reports.
  const find=(col:string)=>db.from("finsight_import").select("name,code,corp_code")
    .eq("year",2025).ilike(col,"%"+term+"%").order("name").limit(15);
  const pages=await Promise.all([find("name"),find("code")]);
  if(pages.some(p=>p.error))return [];
  const unique=new Map<string,CorpItem>();
  for(const page of pages)for(const r of page.data??[])unique.set(r.corp_code,company(r));
  const exact=(c:CorpItem)=>Number([c.corp_name,c.stock_code].some(x=>x.toLowerCase()===term.toLowerCase()));
  return [...unique.values()].sort((a,b)=>exact(b)-exact(a)).slice(0,15);
}
export async function storedYears(id:string) {
  const {data,error}=await createSupabaseServerClient().from("finsight_import")
    .select("name,code,corp_code,year,scope,currency,report_status,balance_check,revenue,operating_profit,net_income,assets,liabilities,equity,op_margin_pct,debt_pct,roe_total_pct,roa_pct")
    .eq(id.length===6?"code":"corp_code",id).in("year",[2023,2024,2025]).returns<Row[]>();
  if(error||!data?.length)return null;
  return {company:company(data[0]),rows:data};
}
export function mapYear(r:Row):YearlyFinancial {
  const pct=(v:number|null)=>v===null?null:Math.round(v*10)/10;
  const ok=r.currency==="KRW"&&r.balance_check!=="REVIEW";
  return {
    year:String(r.year),fsDiv:r.scope??"NONE",
    revenue:ok?r.revenue:null,operatingIncome:ok?r.operating_profit:null,
    netIncome:ok?r.net_income:null,totalAssets:ok?r.assets:null,
    totalLiabilities:ok?r.liabilities:null,totalEquity:ok?r.equity:null,
    operatingMargin:ok?pct(r.op_margin_pct):null,
    netMargin:ok&&r.net_income!==null&&r.revenue!==null&&r.revenue>0
      ?pct(100*r.net_income/r.revenue):null,
    debtRatio:ok?pct(r.debt_pct):null,roe:ok?pct(r.roe_total_pct):null,roa:ok?pct(r.roa_pct):null
  };
}
