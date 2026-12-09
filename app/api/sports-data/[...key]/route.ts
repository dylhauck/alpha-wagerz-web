import index from "@/lib/data/bundled-data-index.json";
import {sportsDataResponse,type Index} from "@/lib/data/r2Transport";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{key:string[]}>}) {
  return sportsDataResponse(request,(await params).key.join("/"),index as Index);
}
