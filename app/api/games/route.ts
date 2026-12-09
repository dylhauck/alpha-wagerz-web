export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getAllGames } from "@/lib/data/modelData";

export async function GET() {
  return NextResponse.json({
    games: await getAllGames(),
  });
}