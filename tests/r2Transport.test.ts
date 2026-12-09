import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash} from "node:crypto";
import {validDataKey, snapshotEntry, signedGet, credentials, chunkedBytes, sportsDataResponse, SEED_COMMIT, type Manifest} from "../lib/data/r2Transport.ts";
const key="nba/slate.json", bytes=2, sha256=createHash("sha256").update("[]").digest("hex");
const manifest:Manifest={version:1,website_commit:SEED_COMMIT,files:{[key]:{key:`snapshots/${SEED_COMMIT}/data/${key}`,bytes,sha256}}};
test("reject unsafe keys",()=>{for(const k of ["../a.json","/a.json","x//a.json","x/%2e%2e/a.json",".\\a.json","a.txt"])assert.equal(validDataKey(k),false);assert.equal(validDataKey(key),true)});
test("accept matching manifest entry",()=>assert.equal(snapshotEntry(manifest,key,{bytes,sha256})?.bytes,2));
test("do not serve stale seed",()=>assert.equal(snapshotEntry(manifest,key,{bytes,sha256:"a".repeat(64)}),null));
test("reject wrong bucket object prefix",()=>assert.equal(snapshotEntry({...manifest,files:{[key]:{...manifest.files[key],key:"private/other.json"}}},key,{bytes,sha256}),null));
test("missing credentials fail closed",()=>assert.equal(credentials({}),null));
test("sign fixed GET without secret in URL",()=>{const c={endpoint:"https://"+"a".repeat(32)+".r2.cloudflarestorage.com",access:"example-access",secret:"example-secret",bucket:"alpha-wagerz-data"};const a=signedGet(c,"snapshots/x/data/a.json",new Date("2026-12-09T12:00:00Z"));assert.equal(a.url.pathname,"/alpha-wagerz-data/snapshots/x/data/a.json");assert.equal(a.url.search,"");assert.match(a.headers.authorization,/Credential=example-access\/20261209\/auto\/s3\/aws4_request/);assert.equal(a.headers['x-amz-date'],"20261209T120000Z");assert.ok(!a.headers.authorization.includes(c.secret))});
test("stream large payload in bounded chunks",async()=>{const raw=new Uint8Array(5_000_000).fill(7);const reader=chunkedBytes(raw).getReader();let size=0;for(;;){const {done,value}=await reader.read();if(done)break;assert.ok(value.byteLength<=65536);size+=value.byteLength;}assert.equal(size,raw.length)});

test("live data wins and remains cacheable",async()=>{
  const r=await sportsDataResponse(new Request("https://example.com/data/nba/slate.json"),key,{},async()=>Buffer.from("[]"),async()=>{throw Error("unexpected seed read")});
  assert.equal(r.status,200);assert.equal(await r.text(),"[]");assert.equal(r.headers.get("x-alpha-data-source"),"r2-live");assert.match(r.headers.get("vercel-cdn-cache-control")??"",/s-maxage=60/);
});
test("live outage falls back to verified seed with short TTL",async()=>{
  const r=await sportsDataResponse(new Request("https://example.com/data/nba/slate.json"),key,{},async()=>{throw Error("offline")},async()=>Buffer.from("[]"));
  assert.equal(r.status,200);assert.equal(await r.text(),"[]");assert.equal(r.headers.get("x-alpha-data-source"),"r2-seed");assert.match(r.headers.get("vercel-cdn-cache-control")??"",/s-maxage=15/);
});
test("complete R2 outage redirects to uncached bundled data",async()=>{
  const unavailable=async()=>{throw Error("offline")};
  const r=await sportsDataResponse(new Request("https://example.com/data/nba/slate.json"),key,{},unavailable,unavailable);
  assert.equal(r.status,307);assert.equal(r.headers.get("location"),"/data/nba/slate.json?aw_local=1");assert.equal(r.headers.get("cache-control"),"no-store");
});
