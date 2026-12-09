import {readFile} from "node:fs/promises";
import path from "node:path";
import index from "./bundled-data-index.json";
import {readLiveR2,readMatchingR2,validDataKey,type Index} from "./r2Transport";
export async function readSportsData(key:string):Promise<unknown> {
  if (!validDataKey(key)) throw new Error("Invalid sports data key");
  const remote=await readLiveR2(key) ?? await readMatchingR2(key,index as Index);
  if(remote) return JSON.parse(remote.toString("utf8"));
  return JSON.parse(await readFile(path.join(process.cwd(),"public","data",key),"utf8"));
}
export async function readSportsArray<T>(key:string):Promise<T[]> {
  try {const value=await readSportsData(key);return Array.isArray(value)?value as T[]:[];} catch {return [];}
}
