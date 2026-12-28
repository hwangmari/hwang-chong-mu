#!/usr/bin/env node
// 상하이 3박 4일 여행(travel_plans "상하이3박4일-ZMM5QU") 마지막 날(2026-11-17, 화)을 "숙소 걸어서 닿는 곳"으로 다시 짠다.
//   전: 장위엔(1.9km) → 정안사(2.9km) → 난징시루 쇼핑(2.8km) → 점심(2.8km) → 숙소 들르기 → 공항   ← 지하철 2정거장 거리를 왕복
//   후: 인민공원(0.1km) → 상하이박물관(0.7km) → 도시계획전시관(0.5km) → 황허루 브런치(0.1km) → 제일식품상점 기념품(0.5km) → 🏨 짐 찾기 → 공항
// 사용법: node scripts/travel-shanghai-day4-near-hotel.mjs [여행 id]
// .env.local 을 읽고 값은 출력하지 않는다. 4일차만 travel_plans_set_day 로 통째로 바꾸고 숙소(맨 위)는 그대로 둔다. (주인 요청 2026-09-17 "4일차 숙소에서 너무 먼 장소 아니야?")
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
const pl = (name, category, lat, lng, memo, address) => ({ id: randomUUID(), name, category, ...(address ? { address } : {}), lat, lng, memo, transitToNext: null });

const res = await fetch(`${URL_}/rest/v1/travel_plans?id=eq.${encodeURIComponent(ID)}&select=id,title,days`, { headers: H });
const rows = await res.json();
if (!Array.isArray(rows) || rows.length !== 1) { console.error("여행을 찾지 못했어요:", ID, res.status); process.exit(1); }
const plan = rows[0];
const index = plan.days.length - 1;
const day = plan.days[index];
if (!day || day.date !== "2026-11-17") { console.error("마지막 날이 2026-11-17 이 아니에요. 중단."); process.exit(1); }
const stay = day.places.find((p) => p.isStay);
if (!stay) { console.error("숙소가 없어요. 중단."); process.exit(1); }
// 한 번 적용한 뒤 다시 돌리면 그 사이 손으로 고친 내용이 통째로 사라진다 — 이미 적용됐으면 멈춘다 (리뷰 반영 2026-09-17)
if (day.places.some((p) => p.name === "인민공원 아침 산책")) { console.log("이미 적용된 일정이에요. 아무것도 하지 않음."); process.exit(0); }

const stayMemo = "⏰ 08:30 체크아웃 → 프런트에 캐리어 맡기고 몸만 나가요. 오늘은 전부 숙소에서 걸어서 10분 안. 12:30 짐 찾으러 돌아옵니다.";
const places = [
  { ...stay, memo: stayMemo, transitToNext: null },
  pl("인민공원 아침 산책", "outdoor", 31.2345, 121.473, "⏰ 09:00 · 숙소 바로 앞(100m). 아침 태극권·연 날리는 어르신들. 20분만 가볍게. (결혼 시장은 주말에만 열려요)"),
  pl("상하이박물관(인민광장관)", "sight", 31.229, 121.4757, "⏰ 09:30 · 개관 09:00, 무료지만 여권 실물 지참(입구 신분 확인). 청동기·도자기관만 골라 1시간. 화요일 개관 ✔ 줄이 길면 도시계획전시관으로 바로."),
  pl("상하이 도시계획전시관", "sight", 31.2318, 121.4778, "⏰ 10:45 · 박물관에서 300m. 상하이 전체 모형(3층)이 압권, 30분이면 충분. 입장 30元 안팎."),
  pl("브런치 · 황허루 먹자골목 (자자탕바오·샤오양셩젠)", "food", 31.235, 121.473, "⏰ 11:20 · 숙소 뒷골목(100m). 자자탕바오(佳家汤包)는 게살 탕바오, 샤오양셩젠(小杨生煎)은 바삭 군만두. 2인 60~80元, 45분."),
  pl("상하이 제일식품상점(第一食品商店) 난징동루점", "outdoor", 31.2352, 121.4785, "⏰ 12:05 · 1954년부터 난징동루 식품 백화점. 못 산 월병·차·과자 기념품 한 번에. 30분 안에 끝내기."),
  pl("숙소 들르기 (짐 맡기기·찾기)", "stay", stay.lat, stay.lng, `⏰ 12:30 · ${stay.name} 프런트에서 캐리어 찾기. 12:45 출발.`, stay.address),
  pl("푸동공항 · 인천행 OZ366 16:20", "airport", 31.1443, 121.8083, "🚇 12:45 2호선 인민광장→룽양루 25분 + 🚄 자기부상 7분 ≈ 45분(짐 많으면 디디 직행 약 50분, 180~250元). ⏰ 13:30 공항 도착 — 출발 2시간 50분 전, 택스리펀·수속 여유. 16:20 출발.", "Pudong International Airport"),
];
const next = { date: day.date, stayInRoute: false, places };
const r = await fetch(`${URL_}/rest/v1/rpc/travel_plans_set_day`, { method: "POST", headers: H, body: JSON.stringify({ p_id: ID, p_index: index, p_day: next }) });
if (!r.ok) { console.error("저장 실패:", r.status, (await r.text()).slice(0, 200)); process.exit(1); }
console.log(`DAY ${String(index + 1).padStart(2, "0")} ${day.date} 저장 · 숙소 1 + 장소 ${places.length - 1}곳 (전부 숙소 700m 안, 마지막 복귀 끔)`);
