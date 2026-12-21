// Public sports JSON endpoint; private R2 credentials never leave the Worker.
// The existing Vercel origin remains the fallback. No public bucket or credentials.
const SPORTS=new Set(["nba","nfl","nhl","mlb","ufc","wnba","mls","ncaa-basketball","ncaa-football","ncaa-baseball","international-baseball","international-soccer","international-basketball","international-boxing","international-hockey"]);
const MLB=new Set(["all_games.json","weather.json","rankings.json","game_projections.json","market_lines.json"]);
const MAX_BYTES=12*1024*1024;
export function sportForKey(key){
  if(key.length>512||!key.endsWith(".json")||!key.split("/").every(p=>/^[A-Za-z0-9_.-]+$/.test(p)&&p!=="."&&p!==".."))return;
  const parts=key.split("/");
  if(parts[0]==="previous")return parts.length>2&&SPORTS.has(parts[1])?parts[1]:undefined;
  if(parts[0]==="ncaa"||parts[0]==="international"){
    const sport=parts.slice(0,2).join("-");
    return parts.length>2&&SPORTS.has(sport)?sport:undefined;
  }
  if(parts.length>1&&parts[0]!=="mlb"&&SPORTS.has(parts[0]))return parts[0];
  if(MLB.has(key)||["hr_targets.json","injury_report.json"].includes(key)||(parts.length===2&&parts[0]==="tomorrow"&&MLB.has(parts[1])))return "mlb";
}
const sha256=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
export async function serve(request,env,ctx,cache,origin=fetch){
  const url=new URL(request.url);
  const standalone=url.hostname==="alpha-wagerz-api.dylhauck2022.workers.dev";
  const cors={"Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"X-Alpha-Data-Source","Cache-Control":"no-store"};
  const fallback=()=>standalone?new Response("Data unavailable",{status:503,headers:cors}):origin(request);
  if(standalone&&request.method==="OPTIONS")return new Response(null,{status:204,headers:{...cors,"Access-Control-Allow-Methods":"GET, OPTIONS"}});
  // Don't intercept authenticated/conditional/range requests, fallback URLs, or non-JSON paths.
  if(request.method!=="GET"||request.headers.has("authorization")||request.headers.has("range")||request.headers.has("if-none-match")||request.headers.has("if-modified-since")||!url.pathname.startsWith("/data/"))return fallback();
  if(url.search&&!(url.searchParams.size===1&&url.searchParams.has("verify")))return fallback();
  const key=url.pathname.slice(6);
  const sport=sportForKey(key);
  if(!sport||!env.SPORT_DATA)return fallback();
  const bypass=url.searchParams.has("verify")||/no-cache|no-store/i.test(request.headers.get("cache-control")??"");
  const cacheKey=new Request(url.origin+url.pathname);
  try{
    if(!bypass&&cache){
      const hit=await cache.match(cacheKey);
      if(hit)return hit;
    }
    const object=await env.SPORT_DATA.get("live/"+sport+"/manifest.json");
    if(!object||object.size>2_000_000)throw Error("Manifest unavailable");
    const manifest=await object.json();
    if(manifest.version!==1||manifest.sport!==sport||!manifest.files||!Object.hasOwn(manifest.files,key))throw Error("Invalid manifest");
    const entry=manifest.files[key];
    if(!entry||!/^[a-f0-9]{64}$/.test(entry.sha256)||!Number.isSafeInteger(entry.bytes)||entry.bytes<=0||entry.bytes>MAX_BYTES||entry.key!==`objects/${sport}/${entry.sha256}/${key}`)throw Error("Invalid object entry");
    const value=await env.SPORT_DATA.get(entry.key);
    if(!value||value.size!==entry.bytes)throw Error("Object size mismatch");
    const bytes=await value.arrayBuffer();
    if(bytes.byteLength!==entry.bytes||await sha256(bytes)!==entry.sha256)throw Error("Object integrity mismatch");
    JSON.parse(new TextDecoder().decode(bytes));
    const response=new Response(bytes,{headers:{
      "Content-Type":"application/json; charset=utf-8",
      "Cache-Control":"public, max-age=0, s-maxage=60",
      "X-Alpha-Data-Source":"r2-edge",
      "Access-Control-Allow-Origin":"*",
      "Access-Control-Expose-Headers":"X-Alpha-Data-Source"
    }});
    if(!bypass&&cache)ctx.waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));
    return response;
  }catch{
    // Do not cache an error or replace live data. A route's fetch goes to its origin.
    return fallback();
  }
}
export default {fetch(request,env,ctx){return serve(request,env,ctx,caches.default);}};
