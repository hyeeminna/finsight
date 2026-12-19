import { NextRequest, NextResponse } from "next/server";
import { searchCorps } from "@/lib/dart";
import { searchStored } from "@/lib/supabase/finance";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q || q.length>100) return NextResponse.json({ results: [] });
  const results = await searchStored(q).catch(()=>[]);
  if (results.length) return NextResponse.json({results,source:"supabase"});
  try {
    return NextResponse.json({results:await searchCorps(q),source:"dart"});
  } catch {
    return NextResponse.json({error:"기업 검색 중 오류가 발생했습니다."},{status:502});
  }
}
