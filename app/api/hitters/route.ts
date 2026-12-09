export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getTopHitters } from "@/lib/data/modelData";

export async function GET() {
  return NextResponse.json({
    hitters: await getTopHitters(100),
  });
}