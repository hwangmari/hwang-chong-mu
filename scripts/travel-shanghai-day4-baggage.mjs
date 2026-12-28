#!/usr/bin/env node
// 상하이 3박 4일 여행(travel_plans "상하이3박4일-ZMM5QU") 마지막 날 동선을 "놀다가 숙소에서 짐 찾고 공항"으로 고친다.
//   전: 🏨 → 장위엔 → 정안사 → 쇼핑 → 점심 → 공항 → 🏨(복귀)   ← 공항 뒤에 숙소로 돌아가는 구간이 붙어 있었다
//   후: 🏨 → 장위엔 → 정안사 → 쇼핑 → 점심 → 🏨 숙소 들르기(짐 찾기) → 공항, 마지막 숙소 복귀는 끔
// 사용법: node scripts/travel-shanghai-day4-baggage.mjs [여행 id]
// .env.local 을 읽고 값은 출력하지 않는다. 4일차만 travel_plans_set_day 로 바꾸고, 이미 "숙소 들르기"가 있으면 아무것도 하지 않는다. (주인 요청 2026-09-17)
import { readFileSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";

for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!URL_ || !KEY) { console.error("환경변수(.env.local)를 찾지 못했어요."); process.exit(1); }
const ID = process.argv[2] || "상하이3박4일-ZMM5QU";
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const STOP_NAME = "숙소 들르기 (짐 맡기기·찾기)";

const res = await fetch(`${URL_}/rest/v1/travel_plans?id=eq.${encodeURIComponent(ID)}&select=id,title,days`, { headers: H });
const rows = await res.json();
if (!Array.isArray(rows) || rows.length !== 1) { console.error("여행을 찾지 못했어요:", ID, res.status); process.exit(1); }
const plan = rows[0];
const index = plan.days.length - 1;
const day = plan.days[index];
if (!day || day.date !== "2026-11-17") { console.error("마지막 날이 2026-11-17 이 아니에요. 중단."); process.exit(1); }
if (day.places.some((p) => p.name === STOP_NAME)) { console.log("이미 숙소 들르기가 있어요. 아무것도 하지 않음."); process.exit(0); }

const stay = day.places.find((p) => p.isStay);
const last = day.places[day.places.length - 1];
if (!stay || last?.category !== "airport") { console.error("숙소가 없거나 마지막 장소가 공항이 아니에요. 중단."); process.exit(1); }

const stop = {
  id: randomUUID(),
  name: STOP_NAME,
  category: "stay",
  address: stay.address,
  lat: stay.lat,
  lng: stay.lng,
  memo: `${stay.name} · 프런트에 맡긴 캐리어 찾기. ⏰ 12:40 회수 → 13:00 지하철 출발`,
  transitToNext: null,
};
const before = day.places.slice(0, -1).map((p, i, arr) => (i === arr.length - 1 ? { ...p, transitToNext: null } : p));
const next = { date: day.date, stayInRoute: false, places: [...before, stop, { ...last, transitToNext: null }] };

const r = await fetch(`${URL_}/rest/v1/rpc/travel_plans_set_day`, { method: "POST", headers: H, body: JSON.stringify({ p_id: ID, p_index: index, p_day: next }) });
if (!r.ok) { console.error("저장 실패:", r.status, (await r.text()).slice(0, 200)); process.exit(1); }
console.log(`DAY ${String(index + 1).padStart(2, "0")} ${day.date} 저장 · ${next.places.length}곳 (숙소 들르기 → 공항, 마지막 복귀 끔)`);
