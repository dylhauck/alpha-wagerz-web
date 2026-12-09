import index from "@/lib/data/bundled-data-index.json";
import {chunkedBytes,readLiveR2,readMatchingR2,validDataKey,type Index} from "@/lib/data/r2Transport";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{key:string[]}>}) {
  const key=(await params).key.join("/");
  if(!validDataKey(key)) return new Response("Not found",{status:404});
  const live=await readLiveR2(key);
  const data=live ?? await readMatchingR2(key,index as Index);
  if(data) return new Response(chunkedBytes(data),{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=0, s-maxage=60","X-Alpha-Data-Source":live ? "r2-live" : "r2-seed"}});
  // The beforeFiles rewrite excludes this query parameter; use the original
  // Vercel static file rather than packaging 232MB of fallbacks into a function.
  const local=new URL("/data/"+key.split("/").map(encodeURIComponent).join("/"),request.url);
  local.searchParams.set("aw_local","1");
  return new Response(null,{status:307,headers:{Location:local.pathname+local.search,"Cache-Control":"no-store","X-Alpha-Data-Source":"bundled-fallback"}});
}
