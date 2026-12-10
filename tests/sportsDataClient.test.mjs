import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const code=readFileSync(new URL("../public/sports-data-client.js",import.meta.url),"utf8");
const endpoint="https://alpha-wagerz-api.dylhauck2022.workers.dev";
function setup(fail=false){
 const calls=[];
 const window={location:{origin:"https://www.alphawagerz.com"},fetch:async(input,init)=>{
  calls.push([String(input),init]);
  if(String(input).startsWith(endpoint)){
   if(fail)throw Error("offline");
   return new Response("[]",{headers:{"x-alpha-data-source":"r2-edge","content-type":"application/json"}});
  }
  return new Response("[]");
 }};
 vm.runInNewContext(code,{window,URL,AbortController,setTimeout,clearTimeout});
 return {window,calls};
}
test("all 12 sports use standalone Worker",async()=>{
 const {window,calls}=setup();
 for(const path of ["nba/slate.json","nfl/slate.json","nhl/slate.json","game_projections.json","ufc/events.json","wnba/slate.json","mls/slate.json","ncaa/basketball/slate.json","ncaa/football/slate.json","ncaa/baseball/slate.json","international/baseball/feed.json","international/soccer/eng.1/current/slate.json"]){
  await window.fetch("/data/"+path,{cache:"no-store"});
  assert.equal(calls.at(-1)[0],endpoint+"/data/"+path);
  assert.equal(calls.at(-1)[1].credentials,"omit");
 }
});
test("Worker outage preserves original Vercel request",async()=>{const {window,calls}=setup(true);await window.fetch("/data/nba/slate.json",{cache:"no-store"});assert.deepEqual(calls.map(x=>x[0]),[endpoint+"/data/nba/slate.json","/data/nba/slate.json"]);assert.equal(calls[1][1].cache,"no-store")});
test("unrelated paths, fallback query and credentials remain untouched",async()=>{const {window,calls}=setup();for(const path of ["/api/nfl/player-props","/data/nba/slate.json?aw_local=1","https://other.example/data/nba/slate.json"])await window.fetch(path);await window.fetch("/data/nba/slate.json",{headers:{Authorization:"test"}});assert.equal(calls.some(x=>x[0].startsWith(endpoint)),false)});
test("future slate wrapper rewrites before transport",async()=>{const {window,calls}=setup();const original=window.fetch;window.fetch=(input,init)=>original(input.replace("/data/nba/","/data/nba/next/"),init);await window.fetch("/data/nba/slate.json");assert.equal(calls[0][0],endpoint+"/data/nba/next/slate.json")});
