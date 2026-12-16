import assert from "node:assert/strict";
import {selectTickets, type Leg} from "../lib/alphaPickEngine.ts";

// Synthetic regression fixture: several dominant players, many viable
// alternatives, and multiple stat markets per player.
const legs:Leg[]=Array.from({length:24},(_,i)=>["PTS","REB","AST","PRA"].map((stat,j)=>({
  id:i+":"+stat,game:"Game "+Math.floor(i/4),date:"2026-12-16",
  pick:"Player "+i+" Over 10.5 "+stat,odds:-110,
  probability:(i<3?0.88:0.72-(i-3)*0.002)-j*0.012,
  source:"synthetic regression fixture",marketType:"player_prop" as const,
}))).flat();
const player=(leg:Leg)=>leg.pick.split(" Over ")[0];
for(const mode of ["parlay","lotto"] as const){
  const tickets=selectTickets("nba",legs,[],6,mode,"player_prop");
  assert.ok(tickets.length>0);
  if(mode==="parlay")assert.equal(tickets.length,9);
  const uses=new Map<string,number>();
  for(const t of tickets){
    assert.ok(t.odds >= (mode==="lotto"?10000:500));
    assert.ok(t.legs.length>=3&&t.legs.length<=20);
    assert.equal(new Set(t.legs.map(player)).size,t.legs.length);
    for(const l of t.legs){
      assert.ok(legs.includes(l));
      const name=player(l);uses.set(name,(uses.get(name)??0)+1);
    }
  }
  assert.ok(Math.max(...uses.values())<= (mode==="parlay"?2:3));
  assert.ok(uses.size>=12);
}
const scarce=selectTickets("nba",legs.filter(l=>["Player 0","Player 1","Player 2"].includes(player(l))),[],1,"parlay","player_prop");
assert.ok(scarce.length<=1);
const straights=selectTickets("nba",legs,[],6,"straight","player_prop");
assert.equal(new Set(straights.map(t=>player(t.legs[0]))).size,straights.length);
console.log("NBA player prop diversity regression checks passed");
