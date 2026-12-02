import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { validateTicket, ticketText, parseCompleted, type GamblyResult } from "@/lib/gambly";
export const runtime="nodejs";
export const maxDuration=60;
const BASE="https://data.unabated.com";
const cache=new Map<string,{expires:number;result:GamblyResult}>();
const pending=new Map<string,Promise<GamblyResult|null>>();
const rates=new Map<string,{start:number;count:number}>();
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
function allow(id:string,max:number,now:number){
  let r=rates.get(id);
  if(!r || now-r.start>=60000){r={start:now,count:0};rates.set(id,r);}
  if(r.count>=max)return false;
  r.count++;return true;
}
async function generate(prompt:string,key:string):Promise<GamblyResult|null>{
  const deadline=Date.now()+40000;
  async function call(path:string,body?:unknown){
    const remaining=deadline-Date.now();
    if(remaining<=0)throw Error("timeout");
    const res=await fetch(BASE+path,{method:body?"POST":"GET",headers:{"X-Api-Key":key,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(Math.min(12000,remaining))});
    if(!res.ok)throw Error("provider_http_"+res.status);
    return res.json();
  }
  const submitted=await call("/api/v1/bet/generate",{type:"text",generateMobileLinks:true,content:{text:prompt}});
  if(String(submitted.status).toLowerCase()==="error" || typeof submitted.requestId!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(submitted.requestId))throw Error("not_accepted");
  const count=prompt.split("\n").length-1;
  while(Date.now()+2000<deadline){
    await new Promise(resolve=>setTimeout(resolve,2000));
    const result=await call("/api/v1/bet/status/"+submitted.requestId);
    const status=String(result.status).toLowerCase();
    if(status==="complete")return parseCompleted(result,count);
    if(status!=="processing" && status!=="pending")throw Error("provider_status");
  }
  throw Error("timeout");
}
export async function POST(req:Request){
  const key=process.env.UNABATED_API_KEY;
  // Explicit opt-in: provision the key and distributed rate limiting before enabling.
  if(!key || process.env.GAMBLY_ENABLED!=="1")return json({error:"Gambly is not configured yet."},503);
  try{
    const origin=req.headers.get("origin");
    if(!origin || new URL(origin).host!==new URL(req.url).host || (req.headers.get("sec-fetch-site") && req.headers.get("sec-fetch-site")!=="same-origin"))return json({error:"Invalid request origin."},403);
  }catch{return json({error:"Invalid request origin."},403);}
  if(!req.headers.get("content-type")?.startsWith("application/json"))return json({error:"Invalid ticket."},400);
  let ticket;
  try{
    const reader=req.body?.getReader();
    if(!reader)return json({error:"Invalid ticket."},400);
    const chunks:Uint8Array[]=[];let size=0;
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();return json({error:"Ticket too large."},413);}chunks.push(value);}
    ticket=validateTicket(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  }catch{return json({error:"Invalid ticket."},400);}
  if(!ticket)return json({error:"Ticket dates or selections are unavailable."},400);
  const now=Date.now();
  for(const [k,v] of cache)if(v.expires<=now)cache.delete(k);
  for(const [k,v] of rates)if(now-v.start>=60000)rates.delete(k);
  const prompt=ticketText(ticket);
  const id=createHash("sha256").update(prompt).digest("hex");
  const cached=cache.get(id);if(cached)return json(cached.result);
  const ip=(req.headers.get("x-vercel-forwarded-for")??"unknown").split(",")[0].trim().slice(0,100);
  if(!allow("ip:"+ip,5,now))return json({error:"Too many requests. Try again shortly."},429);
  let work=pending.get(id);
  if(!work){
    if(pending.size>=3 || !allow("global",20,now))return json({error:"Gambly is busy. Try again shortly."},429);
    work=generate(prompt,key);pending.set(id,work);
  }
  try{
    const result=await work;
    if(!result)return json({error:"Gambly could not return a shared slip with every leg matched at a sportsbook."},422);
    if(cache.size>=100){const first=cache.keys().next().value;if(first)cache.delete(first);}
    cache.set(id,{expires:Date.now()+120000,result});
    return json(result);
  }catch(e){
    // Do not log provider bodies, private keys, or returned link tokens.
    console.warn("Gambly request failed",e instanceof Error && /^(provider_http_\d+|timeout|not_accepted|provider_status)$/.test(e.message)?e.message:"request_failed");
    return json({error:"Gambly could not complete this ticket. Try again later."},502);
  }finally{if(pending.get(id)===work)pending.delete(id);}
}
