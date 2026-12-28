// 여행 플랜 ↔ 여행 경비(정산 계산기) 이어 주기.
// 여행 화면에서 계산기의 합계만 "읽어 와" 보여 주고, 고치는 일은 전부 /calc 화면에서 한다.
// 그래서 여기서는 읽기(GET)만 한다 — 새 방 만들기(createCalcRoomForTrip) 하나만 예외. (2026-09-16)
import { supabase } from "@/lib/supabase";
import { createShortCode, isUuid, parseShortCode, toSlug } from "@/lib/slug";
import { linkRoomToAccount } from "@/lib/roomServices";

export type CalcRoomSummary = {
  /** /calc/<id> 주소에 그대로 쓰는 값("<slug>-<코드>"). 여행 저장본(extras.calcRoomId)에 이 값을 담는다. */
  roomId: string;
  roomName: string;
  memberCount: number;
  /** 지출 금액을 다 더한 값 */
  total: number;
  /** 사람 수로 나눈 값. 사람이 0명이면 0 */
  perPerson: number;
  expenseCount: number;
};

type CalcRoomRow = {
  id: string;
  room_name: string | null;
  slug: string | null;
  short_code: string | null;
};

/** 주소에 쓰는 이름을 고른다. 예전 방은 slug/코드가 비어 있을 수 있어 그때는 원래 id(uuid)를 쓴다. */
function roomKey(row: CalcRoomRow): string {
  return row.slug && row.short_code ? `${row.slug}-${row.short_code}` : row.id;
}

/**
 * 계산기 방 하나를 찾아 합계를 읽어 온다. 없으면 null.
 * 방 찾는 규칙은 계산기 화면(hooks/useCalcPersistence.ts)과 같다 — uuid 면 id로, 아니면 뒤 6자리 코드로 찾는다.
 */
export async function fetchCalcRoomSummary(
  roomIdOrCode: string,
): Promise<CalcRoomSummary | null> {
  const key = (roomIdOrCode ?? "").trim();
  if (!key) return null;

  let roomQuery = supabase.from("calc_rooms").select("id, room_name, slug, short_code");
  if (isUuid(key)) {
    roomQuery = roomQuery.eq("id", key);
  } else {
    const parsed = parseShortCode(key);
    // 뒤에 "-코드"가 안 붙은 글자는 코드 6자리만 적어 온 경우로 본다
    const code = parsed ? parsed.code : key;
    if (!/^[A-Za-z0-9]{6}$/.test(code)) return null;
    roomQuery = roomQuery.eq("short_code", code);
  }

  const { data: room, error } = await roomQuery.maybeSingle();
  if (error || !room) return null;

  const row = room as CalcRoomRow;

  const [{ data: members }, { data: expenses }] = await Promise.all([
    supabase.from("calc_members").select("name").eq("room_id", row.id),
    supabase.from("calc_expenses").select("amount, type").eq("room_id", row.id),
  ]);

  const memberCount = members?.length ?? 0;
  const rows = (expenses ?? []) as { amount: number | string | null }[];
  const total = rows.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  return {
    roomId: roomKey(row),
    roomName: row.room_name ?? "이름 없는 계산기",
    memberCount,
    total,
    perPerson: memberCount > 0 ? Math.round(total / memberCount) : 0,
    expenseCount: rows.length,
  };
}

/**
 * 이 여행 이름으로 새 계산기 방을 만든다. 만드는 방식은 계산기 화면(useCalcPersistence.createRoom)과 똑같이 —
 * 코드가 겹치면(23505) 다른 코드로 최대 5번까지 다시 만든다. 돌려주는 값은 /calc/<id> 주소에 쓰는 이름.
 */
export async function createCalcRoomForTrip(title: string): Promise<string> {
  const roomName = (title ?? "").trim() || "여행 경비";
  const slug = toSlug(roomName);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const shortCode = createShortCode(6);
    const { data, error } = await supabase
      .from("calc_rooms")
      .insert([{ room_name: roomName, slug, short_code: shortCode }])
      .select("id, room_name, slug, short_code")
      .single();

    if (error) {
      if (error.code === "23505") continue;
      throw error;
    }

    const id = roomKey(data as CalcRoomRow);
    // 로그인한 사람이면 "내 방"에도 같이 담아 둔다(비로그인은 서버가 막고 조용히 지나간다)
    linkRoomToAccount("calc", id, roomName);
    return id;
  }

  throw new Error("계산기 방 만들기에 실패했습니다.");
}
