export function excludedCompetition(value:unknown):boolean {
 const s=String(value??"");
 const n=s.toLowerCase().replace(/[^a-z0-9]/g,"");
 return !n||n.startsWith("usa")||n.startsWith("unitedstates")||/\b(?:u[- ]?\d{1,2}|under[- ]?\d{1,2}|youth|junior[s]?|juvenil|cadet[s]?|academy|amateur|school|college|university|ncaa|reserve[s]?|development|3x3|3-on-3)\b/i.test(s)||["virtual","esports","simulated","ebasketball","ebaseball","nbagleague"].some(x=>n.includes(x))||["nba","wnba","nbaplayoffs","wnbaplayoffs"].includes(n);
}
export function competitionName(value:unknown):string {
 let s=String(value??"").trim();
 const phase=/(?:,\s*|\s+-\s+|\s+)(?:group\s+[a-z0-9]+|gr\.?\s+[a-z0-9]+|conference\s+.+|play[- ]?offs?\b.*|knockout\b.*|placement\b.*|qualification\b.*|qualifying\b.*|pre[- ]?qualif\w*\b.*|main round\b.*|regular season\b.*|championship round\b.*|relegation round\b.*|climax series\b.*|finals?\b.*|semi[- ]?finals?\b.*|quarter[- ]?finals?\b.*)$/i;
 while(true){const next=s.replace(phase,"").replace(/^[ ,-]+|[ ,-]+$/g,"");if(!next||next===s)return s;s=next;}
}
export function basketballGender(name:unknown,slug:unknown="",declared:unknown=""):"Men"|"Women" {
 return declared==="Women"||/women|female|femen|femin|frauen|damen|ladies|wcba|wkbl|wnbl|wleague|w-league|w-basketball|\bwbb\b/i.test(String(name??"")+" "+String(slug??""))?"Women":"Men";
}
