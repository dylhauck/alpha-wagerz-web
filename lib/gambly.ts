// Only structured selections are sent to the text-to-slip API.
export const sports = ["nba","wnba","nfl","nhl","mlb","ufc","mls"] as const;
export type GamblyLeg = {game:string;pick:string;date?:string;marketType:string;odds:number};
export type GamblyTicket = {sport:string;legs:GamblyLeg[]};
export type MatchedBook = {book:string;matched:number;requested:number;selections:string[]};
export type GamblyResult = {url:string;books:MatchedBook[];fullBooks:number;legCount:number};

const markets = new Set(["moneyline","spread","total","player_prop","ko","submission","decision","distance","round"]);
const clean = (x: unknown, n:number) => typeof x==="string" && x.trim().length>0 && x.length<=n && /^[\p{L}\p{N}\p{M} .,'’+/@()&:·–\-]+$/u.test(x) ? x.trim():null;
const localDay = () => new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
export function validateTicket(value:unknown):GamblyTicket|null {
  if (!value || typeof value!=="object") return null;
  const v=value as Record<string,unknown>;
  if (typeof v.sport!=="string" || !(sports as readonly string[]).includes(v.sport) || !Array.isArray(v.legs) || v.legs.length<1 || v.legs.length>20) return null;
  const legs:GamblyLeg[]=[];
  for(const item of v.legs){
    if (!item || typeof item!=="object") return null;
    const game=clean(item.game,160),pick=clean(item.pick,180),date=item.date;
    if (!game || !game.includes(" @ ") || game.includes("?") || !pick || typeof date!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date<localDay() || Number.isNaN(Date.parse(date))) return null;
    if(typeof item.marketType!=="string" || !markets.has(item.marketType) || typeof item.odds!=="number" || !Number.isInteger(item.odds) || Math.abs(item.odds)<100 || Math.abs(item.odds)>100000) return null;
    legs.push({game,pick,date,marketType:item.marketType,odds:item.odds});
  }
  if(new Set(legs.map(l=>JSON.stringify([l.date,l.game,l.pick]))).size!==legs.length)return null;
  return {sport:v.sport,legs};
}
export function ticketText(ticket:GamblyTicket):string {
  const labels:Record<string,string>={pts:"points",reb:"rebounds",ast:"assists",fg3m:"three-pointers made",pra:"points + rebounds + assists",pr:"points + rebounds",pa:"points + assists",ra:"rebounds + assists",stl:"steals",blk:"blocks",tov:"turnovers"};
  return [ticket.sport.toUpperCase()+" "+(ticket.legs.length===1?"straight bet":ticket.legs.length+"-leg parlay")+". Match only these exact pregame selections, lines and event dates; no substitutions or extra legs.",
    ...ticket.legs.map((leg,i)=>{
      let pick=leg.pick.replace(/ ML$/i," moneyline");
      if(leg.marketType==="player_prop" && ["nba","wnba"].includes(ticket.sport))pick=pick.replace(/\b(pts|reb|ast|fg3m|pra|pr|pa|ra|stl|blk|tov)$/i,x=>labels[x.toLowerCase()]);
      return (i+1)+". "+leg.date+" (Central Time) | "+leg.game+" | "+pick;
    })].join("\n");
}
export function safeShareUrl(value:unknown):string|null {
  if(typeof value!=="string")return null;
  try{const u=new URL(value);return u.protocol==="https:" && !u.username && !u.password && !u.port && (u.hostname==="gambly.com" || u.hostname.endsWith(".gambly.com")) ? value:null;}catch{return null;}
}
// Provider match counts alone do not prove semantic identity. Return the
// actual selections for review and only expose the shared link if at least
// one sportsbook matched every requested leg. Never construct a book URL.
export function parseCompleted(value:unknown, count:number):GamblyResult|null {
  if(!value || typeof value!=="object")return null;
  const data=value as Record<string,unknown>;
  const url=safeShareUrl(data.shareUrl);
  if(!url || String(data.status).toLowerCase()!=="complete" || !Array.isArray(data.betSlips))return null;
  const books:MatchedBook[]=[];
  for(const slip of data.betSlips){
    if(!slip || typeof slip.book!=="string" || slip.legsRequested!==count || !Number.isInteger(slip.legsMatched) || slip.legsMatched<0 || slip.legsMatched>count || !Array.isArray(slip.betslipBets) || slip.betslipBets.length!==slip.legsMatched)continue;
    const selections:string[]=slip.betslipBets.map((b: any)=>{
      if(!b || b.isLive===true || typeof b.event!=="string" || typeof b.betType!=="string" || !b.odds || typeof b.odds.type!=="string")return "";
      return [b.event,b.player,b.betType,b.periodType,b.odds.type,b.odds.points,b.odds.value].filter(x=>typeof x==="string" && x.trim()).join(" · ").slice(0,500);
    });
    if(selections.some(x=>!x))continue;
    books.push({book:slip.book.slice(0,100),matched:slip.legsMatched,requested:count,selections});
  }
  const fullBooks=books.filter(b=>b.matched===count).length;
  return fullBooks?{url,books,fullBooks,legCount:count}:null;
}
