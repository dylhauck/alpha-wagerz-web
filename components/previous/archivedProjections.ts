import {normalOutcomeProbability} from "@/components/projections/MostConfidentBet";

type Row=Record<string,any>;
export type ArchivedGame={id:string;away:string;home:string;projection?:Row;feeds:Row;result?:{away_score:number;home_score:number;periods?:Record<string,[number,number]>;facts?:Row}};
export type Outcome={label:string;probability:number|null;odds:number|null;marketProbability:number|null;status:string;selected:boolean;confidenceProbability?:number|null};
export type Market={key:string;name:string;category:string;rows:Outcome[];metrics:[string,string][];pick?:string};
export type ArchivedPeriod={key:string;label:string;away:number|null;home:number|null;total:number|null;awayWin:number|null;homeWin:number|null;draw:number|null;final:[number,number]|null;markets:Market[];available:boolean;mostConfident?:Outcome};

const rec=(v:unknown):Row=>v&&typeof v==="object"&&!Array.isArray(v)?v as Row:{};
const num=(...values:unknown[]):number|null=>{for(const v of values)if(typeof v==="number"&&Number.isFinite(v))return v;return null};
const prob=(...v:unknown[])=>{const p=num(...v);return p===null||p<0||p>100?null:p>1?p/100:p};
const price=(...v:unknown[])=>{const p=num(...v);return p!==null&&Math.abs(p)>=100?p:null};
const implied=(p:number|null)=>p===null?null:p>0?100/(100+p):-p/(100-p);
const sum=(a:number|null,b:number|null)=>a===null||b===null?null:a+b;
const minus=(a:number|null,b:number|null)=>a===null||b===null?null:a-b;
const neg=(a:number|null)=>a===null?null:-a;
export const fmt=(v:number|null|undefined)=>v==null?"—":v.toFixed(1).replace(/\.0$/,"");
export const signed=(v:number|null|undefined)=>v==null?"—":(v>0?"+":"")+fmt(v);
export const percent=(v:number|null|undefined)=>v==null?"—":(v*100).toFixed(1)+"%";
const labelKey=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases:Record<string,string>={fullgame:"Full Game",full:"Full Game",game:"Full Game",q1:"Q1",q2:"Q2",q3:"Q3",q4:"Q4","1stquarter":"Q1","2ndquarter":"Q2","3rdquarter":"Q3","4thquarter":"Q4",firstquarter:"Q1",secondquarter:"Q2",thirdquarter:"Q3",fourthquarter:"Q4","1h":"1H","2h":"2H","1sthalf":"1H","2ndhalf":"2H",firsthalf:"1H",secondhalf:"2H",p1:"P1",p2:"P2",p3:"P3","1stperiod":"P1","2ndperiod":"P2","3rdperiod":"P3"};
const periodKey=(s:string)=>aliases[labelKey(s)]??s;
const periodLabel:Record<string,string>={"Full Game":"Full Game",Q1:"1st Quarter",Q2:"2nd Quarter",Q3:"3rd Quarter",Q4:"4th Quarter","1H":"1st Half","2H":"2nd Half",P1:"1st Period",P2:"2nd Period",P3:"3rd Period"};
function feed(g:ArchivedGame,name:string):Row{
 const payload=g.feeds?.[name];
 const rows=Array.isArray(payload)?payload:payload?.games;
 return rec(Array.isArray(rows)?rows.find((r:Row)=>String(r.game_id??r.id)===g.id):undefined);
}
function atPeriod(row:Row,key:string):Row{
 const item=Object.entries(rec(row)).find(([k])=>periodKey(k)===key);
 return rec(item?.[1]);
}
function finalScore(g:ArchivedGame,key:string):[number,number]|null{
 const p=key==="Full Game"?[g.result?.away_score,g.result?.home_score]:Object.entries(g.result?.periods??{}).find(([k])=>periodKey(k)===key)?.[1];
 if(!Array.isArray(p)||p.length!==2)return null;
 const [away,home]=p;
 if(typeof away!=="number"||typeof home!=="number"||!Number.isFinite(away)||!Number.isFinite(home))return null;
 return [away,home];
}
const grade=(x:number|null)=>x===null?"pending":Math.abs(x)<1e-8?"push":x>0?"win":"loss";
function distribution(raw:unknown,condition:(i:number)=>boolean):number|null{
 if(!Array.isArray(raw)||!raw.length||!raw.every(x=>typeof x==="number"&&Number.isFinite(x)&&x>=0))return null;
 return Math.max(0,Math.min(1,raw.reduce((s,p,i)=>s+(condition(i)?p:0),0)));
}
function source(g:ArchivedGame,sport:string,key:string):{model:Row;market:Row}{
 const root=rec(g.projection??g.feeds?.projection),full=key==="Full Game";
 const basket=["nba","wnba","ncaa-basketball"].includes(sport);
 const football=["nfl","ncaa-football"].includes(sport);
 const live=feed(g,"live_team_markets.json");
 if(basket){
  const p=feed(g,"betting_projections.json"),team=feed(g,"team_projections.json");
  return {model:full?rec(p.model??root.model):atPeriod(team.periods??root.periods,key),market:full?rec(live.full_game):atPeriod(live.periods,key)};
 }
 if(football){
  const p=feed(g,"game_projections.json"),m=feed(g,"market.json");
  const periods=feed(g,"period_projections.json"),quotes=feed(g,"period_markets.json");
  return {model:full?(Object.keys(p).length?p:root):atPeriod(periods.periods,key),market:full?m:atPeriod(quotes.periods,key)};
 }
 if(sport==="nhl"){
  const p=feed(g,"projections.json"),periods=feed(g,"period_projections.json");
  return {model:full?(Object.keys(p).length?p:root):atPeriod(periods.periods,key),market:full?rec(live.full_game):atPeriod(live.periods,key)};
 }
 if(sport==="mls"){
  return {model:atPeriod(root.projections,key),market:atPeriod(root.markets,key)};
 }
 if(sport==="mlb")return {model:root,market:rec(root.market)};
 if(sport==="ncaa-baseball")return {model:rec(root.model??root),market:rec(live.full_game??root.market??root.markets)};
 return {model:{},market:{}};
}
function period(g:ArchivedGame,sport:string,key:string):ArchivedPeriod{
 const {model:m,market:q}=source(g,sport,key),full=key==="Full Game",nhl=sport==="nhl",soccer=sport==="mls",ncaa=sport.startsWith("ncaa-"),football=["nfl","ncaa-football"].includes(sport),basket=["nba","wnba","ncaa-basketball"].includes(sport);
 const away=num(m.away_score,m.away_points,m.away_goals,m.away_projected_runs,m.projected_score?.away,m.away_projection?.projected_points,m.away_projected_points,m.projected_away_points);
 const home=num(m.home_score,m.home_points,m.home_goals,m.home_projected_runs,m.projected_score?.home,m.home_projection?.projected_points,m.home_projected_points,m.projected_home_points);
 const total=num(m.projected_total,sum(away,home)),margin=num(m.home_margin,m.expected_margin,m.projected_margin,minus(home,away));
 const aWin=prob(m.probabilities?.away_win_probability,m.win_probability?.away,m.away_win_probability),hWin=prob(m.probabilities?.home_win_probability,m.win_probability?.home,m.home_win_probability),draw=prob(m.draw_probability,m.probabilities?.tie_probability);
 const final=finalScore(g,key),fa=final?.[0]??null,fh=final?.[1]??null,fd=minus(fh,fa),ft=sum(fa,fh);
 const ml=rec(q.moneyline),sp=rec(q.spread),tot=rec(q.total),team=rec(q.team_totals),pp=rec(m.probabilities);
 const ap=price(ml.away),hp=price(ml.home),dp=price(ml.draw),ai=implied(ap),hi=implied(hp);
 const pair=ai!==null&&hi!==null?ai+hi:null;
 const noVig=football||sport==="ncaa-basketball";
 const aMarket=noVig?prob(ml.away_no_vig_probability,pair?ai!/pair:null):ai,hMarket=noVig?prob(ml.home_no_vig_probability,pair?hi!/pair:null):hi;
 const am=nhl&&!full?prob(pp.away_moneyline_probability):aWin,hm=nhl&&!full?prob(pp.home_moneyline_probability):hWin;
 
 let chosenML:string|undefined;
 if(nhl&&!full){
  const edges=[{side:"away",e:am!==null&&ai!==null?am-ai:null},{side:"home",e:hm!==null&&hi!==null?hm-hi:null}].filter(x=>x.e!==null&&x.e>0).sort((a,b)=>b.e!-a.e!);
  chosenML=edges[0]?.side;
 }else if(aWin!==null&&hWin!==null&&(!ncaa||full)&&(!football||ap!==null&&hp!==null)&&(!nhl||ap!==null&&hp!==null)&&(!ncaa||!basket||pair!==null)){
  if(aWin!==hWin||basket||nhl)chosenML=soccer&&draw!==null&&draw>Math.max(aWin,hWin)?"draw":aWin>=hWin?"away":"home";
 }
 const mlGrade=(s:"away"|"home"|"draw")=>(s==="away"?am===null&&ap===null:s==="home"?hm===null&&hp===null:draw===null&&dp===null)||fd===null?"pending":s==="draw"?(fd===0?"win":"loss"):fd===0?soccer?"loss":nhl&&!full?"push":!full?"pending":"push":grade(s==="home"?fd:-fd);
 const row=(label:string,p:number|null,o:number|null,status:string,selected=false,mp?:number|null,confidenceProbability?:number|null):Outcome=>({label,probability:p,odds:o,marketProbability:mp===undefined?implied(o):mp,status,selected,confidenceProbability});
 const mlRows=[row(g.away+" ML",am,ap,mlGrade("away"),chosenML==="away",aMarket,nhl&&!full?(ap!==null?aWin:null):!full&&ncaa?null:aWin),row(g.home+" ML",hm,hp,mlGrade("home"),chosenML==="home",hMarket,nhl&&!full?(hp!==null?hWin:null):!full&&ncaa?null:hWin)];
 if(soccer)mlRows.push(row("Draw ML",draw,dp,mlGrade("draw"),chosenML==="draw"));
 const al=num(sp.away_line,!soccer?sp.away:null,soccer?neg(num(sp.line)):null),hl=num(sp.home_line,!soccer?sp.home:null,soccer?sp.line:null);
 const aPrice=price(sp.away_odds,sp.away_price,soccer?sp.away:null),hPrice=price(sp.home_odds,sp.home_price,soccer?sp.home:null);
 const edge=sum(margin,hl),sd=num(m.margin_sd),diffMin=num(pp.goal_difference_min);
 const cover=(side:"away"|"home",line:number|null)=>{
  if(line===null)return null;
  if(nhl&&full)return side==="away"&&line===1.5?prob(pp.away_puck_line_plus_1_5_probability):side==="home"&&line===-1.5?prob(pp.home_puck_line_minus_1_5_probability):null;
  if(nhl&&!full&&diffMin!==null)return distribution(pp.goal_difference_probabilities,i=>(side==="away"?1:-1)*(i+diffMin)+line>0);
  return normalOutcomeProbability(side==="home"?margin:neg(margin),-line,sd);
 };
 const lineGrade=(value:number|null,line:number|null)=>value===null||line===null||soccer&&Math.abs(line%1)!==.5?"pending":grade(value+line);
 const spreadRows=[row(g.away+" "+signed(al),cover("away",al),aPrice,lineGrade(neg(fd),al),al!==null&&edge!==null&&edge<0),row(g.home+" "+signed(hl),cover("home",hl),hPrice,lineGrade(fd,hl),hl!==null&&edge!==null&&(football?edge>0:edge>=0))];
 const tl=num(tot.line,typeof q.total==="number"?q.total:null,q.game_total),tsd=num(m.total_sd),delta=minus(total,tl);
 const totalP=(over:boolean)=>tl===null?null:nhl&&!full?distribution(pp.total_goal_probabilities,i=>over?i>tl:i<tl):nhl?null:normalOutcomeProbability(over?total:tl,over?tl:total,tsd);
 const totalGrade=(actual:number|null,line:number|null,over:boolean)=>actual===null||line===null||soccer&&Math.abs(line%1)!==.5?"pending":grade((actual-line)*(over?1:-1));
 const totalRows=[row("Over "+fmt(tl),totalP(true),price(tot.over_odds,tot.over_price,tot.over,q.game_total_prices?.over),totalGrade(ft,tl,true),tl!==null&&delta!==null&&(football?delta>0:delta>=0)),row("Under "+fmt(tl),totalP(false),price(tot.under_odds,tot.under_price,tot.under,q.game_total_prices?.under),totalGrade(ft,tl,false),tl!==null&&delta!==null&&delta<0)];
 const make=(key:string,name:string,category:string,rows:Outcome[],metrics:[string,string][]=[]):Market=>({key,name,category,rows,metrics,pick:rows.find(r=>r.selected)?.label});
 const prefix=full?"":["nba","nfl","wnba","ncaa-football"].includes(sport)?"Quarter / Half ":["ncaa-basketball","mls"].includes(sport)?"Half ":"Period ";
 const markets:Market[]=[
  make("moneyline","Moneyline",prefix+"Moneylines",mlRows),
  make("spread",nhl?"Puck Line / Spread":sport.includes("baseball")||sport==="mlb"?"Run Line":"Spread",prefix+"Spreads",spreadRows,[["Alpha Score",g.away+" "+fmt(away)+" · "+g.home+" "+fmt(home)],["Alpha Margin",signed(margin)],["Market Margin",signed(neg(hl))],["Margin Edge",signed(edge)]]),
  make("total","Over / Under",full?"Over / Unders":prefix+"Totals",totalRows,[["Sportsbook Line",fmt(tl)],["Alpha Projection",fmt(total)],["Difference",signed(delta)],["Final Total",fmt(ft)]])
 ];
 if(!soccer&&sport!=="ncaa-baseball")for(const side of ["away","home"] as const){
  const line=num(team[side],team[side]?.line,q.posted_team_totals?.[side]?.line),projected=side==="away"?away:home,actual=side==="away"?fa:fh,d=minus(projected,line),dev=num(m[side+"_runs_sd"]);
  const prices=rec(q.posted_team_totals?.[side]??team[side]);
  const rows=[row(g[side]+" Over "+fmt(line),normalOutcomeProbability(projected,line,dev),price(prices.over_odds,prices.over_price,prices.over),totalGrade(actual,line,true),line!==null&&d!==null&&(football?d>0:d>=0)),row(g[side]+" Under "+fmt(line),normalOutcomeProbability(line,projected,dev),price(prices.under_odds,prices.under_price,prices.under),totalGrade(actual,line,false),line!==null&&d!==null&&d<0)];
  markets.push(make("team-"+side,g[side]+" Team Total",prefix+"Team Totals",rows,[["Sportsbook Line",fmt(line)],["Alpha Projection",fmt(projected)],["Difference",signed(d)],["Final Score",fmt(actual)]]));
 }
 if(sport==="mlb"&&full)for(const side of ["away","home"] as const){
  const name=m[side+"_pitcher"],line=num(m[side+"_pitcher_k_line"]),projection=num(m[side+"_projected_ks"]);
  if(typeof name!=="string"||!name)continue;
  const facts=rec(g.result?.facts?.players?.[labelKey(name)]),actual=num(facts.pitchingk,facts.pitchingso,facts.strikeouts),d=minus(projection,line);
  const rows=[row(name+" Over "+fmt(line)+" Strikeouts",null,null,totalGrade(actual,line,true),d!==null&&d>0),row(name+" Under "+fmt(line)+" Strikeouts",null,null,totalGrade(actual,line,false),d!==null&&d<0)];
  markets.push(make("starter-"+side,name+" · Starter K Projections","Pitcher Strikeouts",rows,[["Sportsbook Line",fmt(line)],["Alpha Projection",fmt(projection)],["Final Strikeouts",fmt(actual)]]));
 }
 // No simulated probabilities are manufactured for markets without the archived model inputs.
 const candidates=markets.flatMap(x=>x.rows).filter(x=>x.confidenceProbability!==null&&x.probability!==null&&(!x.label.includes("—")));
 const mostConfident=candidates.sort((a,b)=>(b.confidenceProbability??b.probability??-1)-(a.confidenceProbability??a.probability??-1))[0];
 return {key,label:(sport==="nba"||sport==="nfl")&&/^Q[1-4]$/.test(key)?key:periodLabel[key]??key,away,home,total,awayWin:aWin,homeWin:hWin,draw,final,markets,available:Object.keys(m).length>0||Object.keys(q).length>0,mostConfident};
}
export function archivedPeriods(g:ArchivedGame,sport:string):ArchivedPeriod[]{
 if(sport==="ufc"||sport==="boxing")return [];
 const keys=["Full Game",...(["nba","nfl"].includes(sport)?["Q1","Q2","1H","Q3","Q4","2H"]:["wnba","ncaa-football"].includes(sport)?["1H","2H","Q1","Q2","Q3","Q4"]:["ncaa-basketball","mls"].includes(sport)?["1H","2H"]:sport==="nhl"?["P1","P2","P3"]:[])];
 return keys.map(k=>period(g,sport,k));
}
export function archivedGrades(g:ArchivedGame,sport:string){
 return archivedPeriods(g,sport).filter(p=>p.available).flatMap(p=>p.markets.flatMap(m=>m.rows.filter(r=>r.selected).map(r=>({category:m.category,status:r.status}))));
}
