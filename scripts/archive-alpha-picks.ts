// Run with Node 22+ type stripping, using the same engine as the website.
import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {join} from "node:path";
import {buildCandidates,touchdownLegs,makeBasketLegs,selectTickets,list,key,gameDate,injuryKey,injuryStatus,isUnavailable,isUncertain,isBasketball,isFootball,type Sport,type PickTab,type MainTab,type Ticket} from "../lib/alphaPickEngine.ts";
import {buildTickets,cats,american} from "../lib/mlsPickEngine.ts";
const [sportArg,root]=process.argv.slice(2);
const sport=sportArg.replace("ncaa-","ncaa/") as Sport;
const path=join(root,"previous",sportArg,"archive.json");
if(!existsSync(path))process.exit(0);
const archive=JSON.parse(readFileSync(path,"utf8"));
const now=Date.now();
const modes:MainTab[]=["parlay","straight","lotto"];
const read=(base:string,name:string)=>{const p=join(base,name);return existsSync(p)?JSON.parse(readFileSync(p,"utf8")):{};};
archive.tickets??={};
for(const next of [false,true]){
  const base=join(root,sport,next?"next":"");
  const projName=({nba:"betting_projections.json",wnba:"betting_projections.json",nfl:"game_projections.json",nhl:"projections.json",mlb:"game_projections.json",ufc:"game_projections.json",mls:"slate.json","ncaa/basketball":"betting_projections.json","ncaa/football":"betting_projections.json","ncaa/baseball":"betting_projections.json"})[sport];
  const marketName= sport==="nfl"||sport==="ufc"?"market.json":sport==="mlb"?"market_lines.json":"live_team_markets.json";
  const projection=read(base,projName),market=read(base,marketName),slate=read(base,"slate.json");
  const games=list(projection).map(g=>({...g,game_date:gameDate(g)??gameDate(list(slate).find(r=>key(r)===key(g)))??projection.slate_date}));
  if(!games.length)continue;
  const ids=games.map(key);
  // Require every input match to be archived and still pregame. Never archive
  // regenerated tickets after any participating match has begun.
  const matching=Object.entries(archive.days as Record<string,Record<string,any>>).filter(([,g])=>ids.every(id=>g[id]&&Date.parse(g[id].start)>now));
  if(matching.length!==1)continue;
  const [day,archived]=matching[0];
  const slot=next?"next":"current";
  archive.tickets[day]??={};
  if(archive.tickets[day][slot])continue;
  const groups:{mode:MainTab;category:string;tickets:Ticket[]}[]=[];
  if(sport==="mls"){
    for(const mode of modes)for(const category of cats){
      const ts=buildTickets(games.flatMap(g=>g.picks??[]),category,mode==="straight"?"Straight Bets":mode==="parlay"?"Parlays":"Lottos");
      groups.push({mode,category,tickets:ts.map(t=>({odds:american(t.d),probability:t.p,legs:t.legs.map(p=>({id:p.game_id+":"+p.category+":"+p.label,game:p.matchup,pick:p.label,odds:p.odds,probability:p.probability,source:"MLS",marketType:p.category==="Moneylines"?"moneyline":p.category==="Spreads"?"spread":p.category==="Over / Unders"?"total":"player_prop",date:day}))}))});
    }
  }else{
    const injuries=read(base,"injuries.json").injuries??[];
    const props=read(base,isFootball(sport)?"player_props.json":"player_prop_markets.json");
    const candidates=buildCandidates(sport,games,list(market),props.props??[],injuries,sport==="nfl"?read(base,"player_projections.json").players??[]:sport==="nhl"?read(base,"anytime_goals.json").games??[]:[]);
    if(isFootball(sport))candidates.push(...touchdownLegs(sport,games,props.props??[],read(base,"touchdown_projections.json").players??[],injuries));
    const injuryLookup=new Map(injuries.filter((r:any)=>r.team).map((r:any)=>[injuryKey(r.team)+":"+injuryKey(r.player_name??r.player??r.name),injuryStatus(r)]));
    const baskets=list(read(base,"first_basket.json")).map(g=>({...g,game_date:gameDate(g)??gameDate(games.find(r=>key(r)===key(g))),players:(g.players??[]).filter((p:any)=>{const st=injuryLookup.get(injuryKey(p.team)+":"+injuryKey(p.player_name)) as string|undefined;return !st||(!isUnavailable(st)&&!isUncertain(st));})}));
    const basketLegs=makeBasketLegs(baskets,read(base,"first_basket_markets.json").props??[]);
    const categories:PickTab[]=["moneyline","spread","total","combos",...(sport==="ufc"?["ko","submission","decision","distance","round"] as PickTab[]:["player_prop"] as PickTab[]),...(isBasketball(sport)?["first_basket"] as PickTab[]:[]),...(isFootball(sport)?["anytime_td"] as PickTab[]:[])];
    for(const mode of modes)for(const category of categories)groups.push({mode,category,tickets:selectTickets(sport,candidates,basketLegs,games.length,mode,category)});
  }
  archive.tickets[day][slot]={captured_at:new Date(now).toISOString(),groups};
}
for(const d of Object.keys(archive.tickets))if(!archive.days[d])delete archive.tickets[d];
writeFileSync(path,JSON.stringify(archive));
