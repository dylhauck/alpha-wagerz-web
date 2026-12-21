import { createHash, createHmac } from "node:crypto";

export type Entry = { bytes: number; sha256: string };
export type Index = Record<string, Entry>;
export type Manifest = { version: 1; website_commit: string; files: Record<string, Entry & { key: string }> };
export const SEED_COMMIT = "53d24bd406b79447554fa75ea1954d70314d1d1b";
const BUCKET = "alpha-wagerz-data";
const hash = (data: string | Uint8Array) => createHash("sha256").update(data).digest("hex");
const hmac = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data).digest();
export function validDataKey(key: string) {
  return key.length <= 512 && key.split("/").every(s => /^[A-Za-z0-9_.-]+$/.test(s) && s !== "." && s !== "..") && key.endsWith(".json");
}
export function snapshotEntry(manifest: Manifest, key: string, expected: Entry | undefined) {
  if (!expected || !validDataKey(key) || !Object.hasOwn(manifest.files, key)) return null;
  const entry = manifest.files[key];
  if (!entry || entry.key !== `snapshots/${manifest.website_commit}/data/${key}` || entry.bytes !== expected.bytes || entry.sha256 !== expected.sha256 || !/^[a-f0-9]{64}$/.test(entry.sha256)) return null;
  return entry;
}
export type Credentials = { endpoint: string; access: string; secret: string; bucket: string };
export function credentials(env = process.env): Credentials | null {
  const endpoint = env.R2_DATA_ENDPOINT_URL?.trim().replace(/\/$/, "");
  const access = env.R2_DATA_ACCESS_KEY_ID;
  const secret = env.R2_DATA_SECRET_ACCESS_KEY;
  const bucket = env.R2_DATA_BUCKET;
  if (env.R2_DATA_READ_ENABLED === "false" || !endpoint || !access || !secret || bucket !== BUCKET || !/^https:\/\/[a-f0-9]{32}\.r2\.cloudflarestorage\.com$/i.test(endpoint)) return null;
  return {endpoint, access, secret, bucket};
}
// Sign only GET requests to the explicitly configured private data bucket. No signed URL leaves the server.
export function signedGet(c: Credentials, key: string, now = new Date()) {
  const path = "/" + [c.bucket, ...key.split("/")].map(encodeURIComponent).join("/");
  const url = new URL(path, c.endpoint);
  const date = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = date.slice(0,8);
  const payloadHash = hash("");
  const signed = "host;x-amz-content-sha256;x-amz-date";
  const canonical = ["GET", path, "", `host:${url.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${date}\n`, signed, payloadHash].join("\n");
  const scope = `${day}/auto/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256",date,scope,hash(canonical)].join("\n");
  const signing = hmac(hmac(hmac(hmac("AWS4"+c.secret,day),"auto"),"s3"),"aws4_request");
  const signature = hmac(signing,stringToSign).toString("hex");
  return {url, headers: {"x-amz-content-sha256":payloadHash,"x-amz-date":date,authorization:`AWS4-HMAC-SHA256 Credential=${c.access}/${scope}, SignedHeaders=${signed}, Signature=${signature}`}};
}
async function getObject(c: Credentials, key: string, maxBytes: number) {
  const {url,headers} = signedGet(c,key);
  const r = await fetch(url,{headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(25_000)});
  if (!r.ok || !r.body) throw new Error("R2 object unavailable");
  const reader = r.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) throw new Error("R2 object exceeded expected size");
      chunks.push(value);
    }
  } catch (error) { await reader.cancel().catch(()=>{}); throw error; }
  finally {reader.releaseLock();}
  return Buffer.concat(chunks,length);
}
let cached: {expires: number; promise: Promise<Manifest>} | undefined;
async function getManifest(c: Credentials) {
  if (cached && cached.expires > Date.now()) return cached.promise;
  const promise = (async () => {
    const raw = await getObject(c,`snapshots/${SEED_COMMIT}/manifest.json`,2_000_000);
    const m = JSON.parse(raw.toString("utf8")) as Manifest;
    if (m.version !== 1 || m.website_commit !== SEED_COMMIT || !m.files || typeof m.files !== "object" || Array.isArray(m.files)) throw new Error("Invalid seed manifest");
    return m;
  })();
  cached = {expires:Date.now()+300_000,promise};
  try { return await promise; } catch(error) { if(cached?.promise === promise) cached = undefined; throw error; }
}

const sports = ["nba","nfl","nhl","mlb","ufc","wnba","mls","ncaa-basketball","ncaa-football","ncaa-baseball","international-baseball","international-soccer","international-basketball","international-boxing","international-hockey"];
export function sportForKey(key: string): string | undefined {
  if (!validDataKey(key)) return undefined;
  const parts = key.split("/");
  if (parts[0] === "previous") return sports.includes(parts[1]) ? parts[1] : undefined;
  if (parts[0] === "ncaa" || parts[0] === "international") {
    const sport = parts.slice(0,2).join("-");
    return sports.includes(sport) ? sport : undefined;
  }
  if (parts.length > 1 && parts[0] !== "mlb" && sports.includes(parts[0])) return parts[0];
  const mlb = ["all_games.json","weather.json","rankings.json","game_projections.json","market_lines.json"];
  if (mlb.includes(key) || ["hr_targets.json","injury_report.json"].includes(key) || (parts.length === 2 && parts[0] === "tomorrow" && mlb.includes(parts[1]))) return "mlb";
}
type LiveManifest = {version: number; sport: string; files: Record<string, Entry & {key:string}>};
const liveCache = new Map<string,{expires:number; promise:Promise<LiveManifest>}>();
async function liveManifest(c: Credentials, sport: string) {
  const cached = liveCache.get(sport);
  if (cached && cached.expires > Date.now()) return cached.promise;
  const promise = (async () => {
    const m = JSON.parse((await getObject(c,`live/${sport}/manifest.json`,2_000_000)).toString("utf8")) as LiveManifest;
    if (m.version !== 1 || m.sport !== sport || !m.files || typeof m.files !== "object" || Array.isArray(m.files)) throw new Error("Invalid live manifest");
    return m;
  })();
  liveCache.set(sport,{expires:Date.now()+60_000,promise});
  try { return await promise; } catch(error) {
    if(liveCache.get(sport)?.promise===promise) liveCache.delete(sport);
    throw error;
  }
}
export async function readLiveR2(key:string):Promise<Buffer|null> {
  const c = credentials(), sport = sportForKey(key);
  if (!c || !sport) return null;
  try {
    const m = await liveManifest(c,sport);
    if (!Object.hasOwn(m.files,key)) return null;
    const e = m.files[key];
    if (!e || !/^[a-f0-9]{64}$/.test(e.sha256) || !Number.isSafeInteger(e.bytes) || e.bytes <= 0 || e.bytes > 100_000_000 || e.key !== `objects/${sport}/${e.sha256}/${key}`) return null;
    const raw = await getObject(c,e.key,e.bytes);
    if (raw.length !== e.bytes || hash(raw) !== e.sha256) return null;
    JSON.parse(raw.toString("utf8"));
    return raw;
  } catch { return null; }
}

// Phase 2 deliberately refuses stale seed objects if the deployed GitHub data has changed.
export async function readMatchingR2(key: string, index: Index): Promise<Buffer | null> {
  const c = credentials();
  if (!c || !validDataKey(key) || !Object.hasOwn(index,key)) return null;
  try {
    const m = await getManifest(c);
    const entry = snapshotEntry(m,key,index[key]);
    if (!entry || entry.bytes < 0 || entry.bytes > 100_000_000) return null;
    const raw = await getObject(c,entry.key,entry.bytes);
    if (raw.length !== entry.bytes || hash(raw) !== entry.sha256) return null;
    return raw;
  } catch { return null; }
}
export function chunkedBytes(raw: Uint8Array) {
  let offset = 0;
  return new ReadableStream<Uint8Array>({pull(controller) {
    if (offset >= raw.byteLength) { controller.close(); return; }
    const end = Math.min(offset+65536,raw.byteLength);
    controller.enqueue(raw.subarray(offset,end));
    offset=end;
  }});
}

/** Serve only verified data. Keep fallback redirects uncached so recovery is immediate. */
export async function sportsDataResponse(request:Request,key:string,index:Index,
  liveReader=readLiveR2,seedReader=readMatchingR2) {
  if(!validDataKey(key)) return new Response("Not found",{status:404});
  const live=await liveReader(key).catch(()=>null);
  const data=live ?? await seedReader(key,index).catch(()=>null);
  if(data) return new Response(chunkedBytes(data),{headers:{
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"public, max-age=0, s-maxage="+(live?"60":"15"),
    "Vercel-CDN-Cache-Control":"public, s-maxage="+(live?"60":"15"),
    "X-Alpha-Data-Source":live?"r2-live":"r2-seed"}});
  const local=new URL("/data/"+key.split("/").map(encodeURIComponent).join("/"),request.url);
  local.searchParams.set("aw_local","1");
  return new Response(null,{status:307,headers:{Location:local.pathname+local.search,
    "Cache-Control":"no-store","Vercel-CDN-Cache-Control":"no-store",
    "X-Alpha-Data-Source":"bundled-fallback"}});
}
