/* Public sports data transport. Install before hydration so existing future-slate wrappers
 * can rewrite paths before they reach this transport. Non-data requests are untouched. */
(function(){
  "use strict";
  if(typeof window==="undefined"||window.__alphaSportsDataInstalled)return;
  const nativeFetch=window.fetch.bind(window);
  const endpoint="https://alpha-wagerz-api.dylhauck2022.workers.dev";
  const sports=new Set(["nba","nfl","nhl","ufc","wnba","mls"]);
  const nested=new Set(["ncaa/basketball","ncaa/football","ncaa/baseball","international/baseball","international/soccer","international/basketball","international/boxing","international/hockey"]);
  const previous=new Set([...sports,"mlb","ncaa-basketball","ncaa-football","ncaa-baseball","international-baseball","international-soccer","international-basketball","international-boxing","international-hockey"]);
  const mlb=new Set(["all_games.json","weather.json","rankings.json","game_projections.json","market_lines.json"]);
  function eligible(path){
    if(!path.startsWith("/data/"))return false;
    const key=path.slice(6),p=key.split("/");
    if(key.length>512||!key.endsWith(".json")||!p.every(x=>/^[A-Za-z0-9_.-]+$/.test(x)&&x!=="."&&x!==".."))return false;
    return (p.length>1&&sports.has(p[0]))||(p.length>2&&nested.has(p.slice(0,2).join("/")))||
      (p.length>2&&p[0]==="previous"&&previous.has(p[1]))||
      mlb.has(key)||["hr_targets.json","injury_report.json"].includes(key)||
      (p.length===2&&p[0]==="tomorrow"&&mlb.has(p[1]));
  }
  window.fetch=async function(input,init){
    // Preserve Request semantics and any custom/authenticated request untouched.
    if(typeof input!=="string"&&!(input instanceof URL))return nativeFetch(input,init);
    let url;
    try{url=new URL(input,window.location.origin);}catch{return nativeFetch(input,init);}
    if(url.origin!==window.location.origin||url.search||!eligible(url.pathname)||
      (init?.method&&init.method.toUpperCase()!=="GET")||init?.body||init?.headers||
      (init?.credentials&&init.credentials!=="same-origin")||init?.mode==="no-cors"||
      init?.integrity||init?.redirect==="manual")return nativeFetch(input,init);
    const callerSignal=init?.signal;
    if(callerSignal?.aborted)return nativeFetch(input,init);
    const controller=new AbortController();
    const abort=()=>controller.abort(callerSignal?.reason);
    callerSignal?.addEventListener("abort",abort,{once:true});
    const timeout=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await nativeFetch(endpoint+url.pathname,{
        method:"GET",mode:"cors",credentials:"omit",cache:"default",redirect:"error",signal:controller.signal
      });
      if(response.ok&&response.headers.get("x-alpha-data-source")==="r2-edge"&&
        (response.headers.get("content-type")||"").includes("application/json"))return response;
      if(response.body)await response.body.cancel().catch(()=>{});
    }catch{/* Worker unavailable: preserve the original Vercel data path. */}
    finally{clearTimeout(timeout);callerSignal?.removeEventListener("abort",abort);}
    return nativeFetch(input,init);
  };
  window.__alphaSportsDataInstalled=true;
})();
