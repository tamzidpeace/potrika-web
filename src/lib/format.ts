// Bangla formatting (spec §11): Bengali numerals, relative times, the
// dual-calendar dateline (Gregorian + Bangla, Asia/Dhaka), twelve-hour clock.
// The Bangla calendar here is the traditional Bangladesh reckoning the app and
// the approved mockups use: Boishakh–Ashwin 31 days, Kartik–Choitro 30,
// Falgun 29 (30 in a Gregorian leap year); 1 Boishakh = 14 April.

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function toBnDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

const DHAKA = "Asia/Dhaka";

function dhakaParts(d: Date): { y: number; m: number; day: number; hh: number; mm: number } {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(d).map((p) => [p.type, p.value]),
  );
  const hh = Number(parts.hour === "24" ? "0" : parts.hour);
  return {
    y: Number(parts.year), m: Number(parts.month) - 1, day: Number(parts.day),
    hh, mm: Number(parts.minute),
  };
}

const BN_MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];

const BN_WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];

const BN_CAL_MONTHS = [
  "বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন",
  "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র",
];

const gregorianIsLeap = (y: number): boolean =>
  (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// Traditional (pre-2019) Bangladesh reckoning — the one the approved mockup
// dateline uses (২৮ নভেম্বর ২০২৬ = অগ্রহায়ণ ১৪): Boishakh–Bhadro 31, Ashwin
// 30, Kartik–Magh 30, Falgun 29 (30 when the span holds 29 February),
// Choitro 30; 1 Boishakh = 14 April.
const calLengths = (gy: number): number[] => {
  const lengths = [31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29, 30];
  if (gregorianIsLeap(gy)) lengths[10] = 30;
  return lengths;
};

export function toBanglaCalendar(g: { y: number; m: number; d: number }): {
  month: string; day: number; year: number;
} {
  const anchor = Date.UTC(g.y, 3, 14); // 1 Boishakh = 14 April
  const target = Date.UTC(g.y, g.m, g.d);
  let doy = Math.round((target - anchor) / 86_400_000);
  let year = g.y - 593;
  let lengths = calLengths(g.y);
  if (doy < 0) {
    // before 1 Boishakh: the previous Bangla year is still running
    const prevStart = Date.UTC(g.y - 1, 3, 14);
    doy = Math.round((target - prevStart) / 86_400_000);
    year = g.y - 594;
    lengths = calLengths(g.y - 1);
  }
  let monthIndex = 0;
  while (doy >= lengths[monthIndex]) {
    doy -= lengths[monthIndex];
    monthIndex += 1;
  }
  return { month: BN_CAL_MONTHS[monthIndex], day: doy + 1, year };
}

export function dhakaDateParts(d: Date): { gregorian: string; bangla: string; weekday: string } {
  const p = dhakaParts(d);
  const gregorian = toBnDigits(`${p.day} ${BN_MONTHS[p.m]} ${p.y}`);
  const weekday = BN_WEEKDAYS[new Date(Date.UTC(p.y, p.m, p.day)).getUTCDay()];
  const cal = toBanglaCalendar({ y: p.y, m: p.m, d: p.day });
  const bangla = `${cal.month} ${toBnDigits(cal.day)}, ${toBnDigits(cal.year)}`;
  return { gregorian: `${weekday}, ${gregorian}`, bangla, weekday };
}

const periodOf = (hh: number): string => {
  if (hh < 4) return "রাত";
  if (hh < 6) return "ভোর";
  if (hh < 12) return "সকাল";
  if (hh < 16) return "অপরাহ্ন";
  if (hh < 18) return "বিকাল";
  if (hh < 20) return "সন্ধ্যা";
  return "রাত";
};

export function banglaClockTime(d: Date): string {
  const { hh, mm } = dhakaParts(d);
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${toBnDigits(h12)}:${toBnDigits(String(mm).padStart(2, "0"))} ${periodOf(hh)}`;
}

export function relativeTimeBn(iso: string | null, now: Date): string | null {
  if (!iso) return null;
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return null;
  const diffMin = Math.max(0, Math.round((now.getTime() - then.getTime()) / 60_000));
  if (diffMin < 1) return "এইমাত্র";
  if (diffMin < 60) return `${toBnDigits(diffMin)} মিনিট আগে`;
  if (diffMin < 24 * 60) {
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    return m === 0
      ? `${toBnDigits(h)} ঘণ্টা আগে`
      : `${toBnDigits(h)} ঘণ্টা ${toBnDigits(m)} মিনিট আগে`;
  }
  const thenParts = dhakaParts(then);
  const nowParts = dhakaParts(now);
  const dayDiff = Math.round(
    (Date.UTC(nowParts.y, nowParts.m, nowParts.day) -
      Date.UTC(thenParts.y, thenParts.m, thenParts.day)) / 86_400_000,
  );
  const clock = `${toBnDigits(thenParts.hh)}:${toBnDigits(String(thenParts.mm).padStart(2, "0"))}`;
  if (dayDiff === 1) return `গতকাল ${clock}`;
  return `${toBnDigits(thenParts.day)} ${BN_MONTHS[thenParts.m]}`;
}
