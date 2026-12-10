import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {serve,sportForKey} from "./worker.mjs";
const path="nba/slate.json", body='{"games":[]}';
const bytes=new TextEncoder().encode(body);
const hash=createHash("sha256").update(bytes).digest("hex");
const objectKey=`objects/nba/${hash}/${path}`;
const manifest={version:1,sport:"nba",files:{[path]:{key:objectKey,bytes:bytes.length,sha256:hash}}};
const url="https://www.alphawagerz.com/data/"+path;
function fixture(){
  let calls=0,origins=0;
  const pending=[],stored=new Map();
  const env={SPORT_DATA:{async get(key){calls++;return key==="live/nba/manifest.json"?{size:200,json:async()=>manifest}:key===objectKey?{size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(0)}:null}}};
  const cache={async match(r){return stored.get(r.url)?.clone()},async put(r,v){stored.set(r.url,v)}};
  return {env,cache,ctx:{waitUntil:p=>pending.push(p)},pending,get calls(){return calls},get origins(){return origins},origin:async()=>{origins++;return new Response("origin",{headers:{"x-alpha-data-source":"bundled-fallback"}})}};
}
test("scope rejects unsafe and unrelated paths",()=>{assert.equal(sportForKey(path),"nba");assert.equal(sportForKey("ncaa/football/slate.json"),"ncaa-football");assert.equal(sportForKey("nba/../nfl/slate.json"),undefined);assert.equal(sportForKey("private/a.json"),undefined)});
test("valid objects bypass Vercel and use edge cache",async()=>{const f=fixture();const req=new Request(url);let r=await serve(req,f.env,f.ctx,f.cache,f.origin);assert.equal(await r.text(),body);assert.equal(r.headers.get("x-alpha-data-source"),"r2-edge");await Promise.all(f.pending);r=await serve(req,f.env,f.ctx,f.cache,f.origin);assert.equal(await r.text(),body);assert.equal(f.calls,2);assert.equal(f.origins,0)});
test("R2 outage falls through to origin",async()=>{const f=fixture();f.env.SPORT_DATA.get=async()=>{throw Error("R2 outage")};const r=await serve(new Request(url),f.env,f.ctx,f.cache,f.origin);assert.equal(await r.text(),"origin");assert.equal(f.origins,1);assert.equal(f.pending.length,0)});
test("corrupt object falls through without caching",async()=>{const f=fixture();const get=f.env.SPORT_DATA.get;f.env.SPORT_DATA.get=async key=>key===objectKey?{size:bytes.length,arrayBuffer:async()=>new Uint8Array(bytes.length).buffer}:get(key);const r=await serve(new Request(url),f.env,f.ctx,f.cache,f.origin);assert.equal(await r.text(),"origin");assert.equal(f.pending.length,0)});
test("bundled fallback query bypasses worker",async()=>{const f=fixture();await serve(new Request(url+"?aw_local=1"),f.env,f.ctx,f.cache,f.origin);assert.equal(f.calls,0);assert.equal(f.origins,1)});
test("verification query bypasses cache",async()=>{const f=fixture();const r=await serve(new Request(url+"?verify=1"),f.env,f.ctx,f.cache,f.origin);assert.equal(await r.text(),body);assert.equal(f.pending.length,0)});

test("public standalone endpoint includes CORS on verified data",async()=>{const f=fixture();const req=new Request("https://alpha-wagerz-api.dylhauck2022.workers.dev/data/"+path,{headers:{Origin:"https://www.alphawagerz.com"}});const r=await serve(req,f.env,f.ctx,f.cache,f.origin);assert.equal(r.headers.get("access-control-allow-origin"),"*");assert.match(r.headers.get("access-control-expose-headers"),/X-Alpha-Data-Source/);assert.equal(await r.text(),body)});
test("standalone outage returns 503 without recursive fetch",async()=>{const f=fixture();f.env.SPORT_DATA.get=async()=>{throw Error("offline")};const r=await serve(new Request("https://alpha-wagerz-api.dylhauck2022.workers.dev/data/"+path),f.env,f.ctx,f.cache,f.origin);assert.equal(r.status,503);assert.equal(f.origins,0);assert.equal(r.headers.get("access-control-allow-origin"),"*")});
