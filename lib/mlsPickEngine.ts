type Pick={game_id:string;matchup:string;category:string;label:string;odds:number;probability:number};
const moneyProb=(p:number)=>p>0?100/(100+p):-p/(100-p);
const dec=(p:number)=>p>0?1+p/100:1+100/-p;
const american=(d:number)=>d>=2?Math.round((d-1)*100):Math.round(-100/(d-1));
const cats=["Moneylines","Spreads","Over / Unders","Player Props","Combos","Anytime Goal Scorer"];
type Ticket={legs:Pick[];d:number;p:number};
function compatibleMLS(a:Pick,b:Pick):boolean {
  if(a.game_id!==b.game_id)return true;
  if(a.label===b.label)return false;
  // Never combine opposing outcomes, alternative totals, or overlapping result markets.
  const result=(p:Pick)=>p.category==="Moneylines"||p.category==="Spreads";
  if(result(a)&&result(b))return false;
  if(a.category===b.category)return a.category==="Anytime Goal Scorer";
  // Player props need their own compatibility rules before being combined.
  if(a.category==="Player Props"||b.category==="Player Props")return false;
  return true;
}
export function buildTickets(picks:Pick[],category:string,mode:string):Ticket[]{
  const unique=new Map<string,Pick>();
  for(const p of picks){
    if(!cats.includes(p.category)||p.category==="Combos"||(category!=="Combos"&&p.category!==category)||
       !Number.isFinite(p.probability)||p.probability<=0||p.probability>1||!Number.isFinite(p.odds)||
       Math.abs(p.odds)<100||!Number.isInteger(p.odds)||Math.abs(p.odds)>100000||
       (p.category!=="Anytime Goal Scorer"&&p.probability<=moneyProb(p.odds)))continue;
    const key=JSON.stringify([p.game_id,p.category,p.label]);
    const prior=unique.get(key);
    if(!prior||p.odds>prior.odds)unique.set(key,p);
  }
  const pool=[...unique.values()].sort((a,b)=>b.probability-a.probability);
  if(mode==="Straight Bets")return pool.filter(p=>p.odds>=-150).slice(0,6).map(p=>({legs:[p],d:dec(p.odds),p:p.probability}));
  // Keep a bounded beam by leg count and retain distinct high-price alternatives.
  // Product of marginal estimates is only a search heuristic for correlated legs;
  // the shared PickCard suppresses same-match joint probability and labels odds indicative.
  let beam:Ticket[]=[{legs:[],d:1,p:1}];
  for(const p of pool){
    const next=[...beam];
    for(const t of beam){
      if(t.legs.length>=20||!t.legs.every(l=>compatibleMLS(l,p)))continue;
      next.push({legs:[...t.legs,p],d:t.d*dec(p.odds),p:t.p*p.probability});
    }
    const buckets=new Map<number,Ticket[]>();
    for(const t of next){const l=buckets.get(t.legs.length)??[];l.push(t);buckets.set(t.legs.length,l);}
    beam=[...buckets.values()].flatMap(l=>{
      const ranked=[...l].sort((a,b)=>b.p-a.p);
      const priced=[...l].sort((a,b)=>b.d-a.d);
      return [...new Set([...ranked.slice(0,80),...priced.slice(0,40)])];
    });
  }
  const eligible=beam.filter(t=>t.legs.length>=3&&t.d>=(mode==="Lottos"?101:6)&&
    (category!=="Combos"||new Set(t.legs.map(p=>p.category)).size>=2))
    .sort((a,b)=>b.p-a.p);
  const selected:Ticket[]=[];
  for(const t of eligible){
    if(selected.some(prior=>{
      const overlap=t.legs.filter(p=>prior.legs.includes(p)).length;
      return overlap/Math.max(t.legs.length,prior.legs.length)>=.8;
    }))continue;
    selected.push(t);
    if(selected.length===6)break;
  }
  return selected;
}

export { cats, american };
