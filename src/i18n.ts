import type { Category, Kind, Tier } from "@/data/restaurants";

export type Lang = 0 | 1; // 0 = Thai, 1 = English

export const T = {
  title: ["กินไรดี?", "What to eat?"],
  sub: ["หมุนวงล้อหาร้านที่ True Digital Park", "Spin for lunch at True Digital Park"],
  spin: ["หมุน!", "Spin"],
  kind: ["อยากกิน", "Craving"],
  cat: ["ประเภทอาหาร", "Cuisine"],
  budget: ["งบต่อคน", "Budget per person"],
  zone: ["อาคาร", "Building"],
  any: ["ทั้งหมด", "Any"],
  all: ["ร้านทั้งหมด (ติ๊กออก = ไม่เอาขึ้นวงล้อ)", "All restaurants (untick to keep off the wheel)"],
  none: ["ไม่มีร้านที่ตรงกับตัวกรอง ลองเอาตัวกรองออกบางอัน", "No restaurant matches these filters. Clear one to refill the wheel."],
  lead: ["วันนี้ไปกิน…", "Today you're eating at…"],
  where: ["อยู่ที่", "Where"],
  price: ["งบ", "Budget"],
  hours: ["เวลาเปิด", "Open"],
  eaten: ["กินไปแล้ว เอาออกจากวงล้อ", "Ate here already, take it off the wheel"],
  again: ["หมุนอีกรอบ", "Spin again"],
  close: ["ปิด", "Close"],
  soundOn: ["ปิดเสียง", "Mute"],
  soundOff: ["เปิดเสียง", "Unmute"],
  onWheel: ["ร้านบนวงล้อ", "on the wheel"],
  takenOff: ["ร้านที่เอาออก", "taken off"],
  putBack: ["เอากลับมา", "Put them back"],
  source: ["รายชื่อร้าน ณ", "Shop list as of"],
  from: ["จาก", "from"],
  caveat: [
    "งบเป็นค่าประมาณ ร้านอาจเปลี่ยน เช็กก่อนเดินไปนะ",
    "Budgets are estimates and shops change, so check before you walk over.",
  ],
} as const satisfies Record<string, readonly [string, string]>;

export const CAT_TH: Record<Category, string> = {
  Thai: "ไทย",
  Japanese: "ญี่ปุ่น",
  Korean: "เกาหลี",
  Chinese: "จีน",
  Western: "ตะวันตก",
  "Coffee & Cafe": "กาแฟ & คาเฟ่",
  "Desserts & Bakery": "ของหวาน & เบเกอรี่",
  Other: "อื่น ๆ",
};

export const KIND_NAME: Record<Kind, readonly [string, string]> = {
  meal: ["มื้อหลัก", "Meal"],
  sweet: ["ของหวาน & เครื่องดื่ม", "Dessert & drinks"],
};

export const TIER_NAME: Record<Tier, readonly [string, string]> = {
  1: ["ประหยัด", "Budget"],
  2: ["สบายกระเป๋า", "Easy"],
  3: ["กลาง ๆ", "Mid"],
  4: ["จัดเต็ม", "Treat"],
};

export const TIER_RANGE: Record<Tier, readonly [string, string]> = {
  1: ["ต่ำกว่า 100฿", "under 100฿"],
  2: ["100–200฿", "100–200฿"],
  3: ["200–400฿", "200–400฿"],
  4: ["400฿ ขึ้นไป", "400฿+"],
};
