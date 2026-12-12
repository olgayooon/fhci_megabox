/**
 * Experiment 1 (설계서 1.4) 회차 데이터, 세트 X/Y. 두 세트는 화면이 같고
 * 데이터만 다르다 — 참가자가 A/B를 모두 수행할 때 외워서 풀지 못하게 하는
 * 카운터밸런싱용(0.4).
 */

export type Showtime = { time: string; remaining: number | "soldout" };
export type Theater = { name: string; auditorium: string; totalSeats: number; d16: Showtime[]; d17: Showtime[] };
export type Dataset = "X" | "Y";

const DATASET_X: Theater[] = [
  {
    name: "광명AK플라자",
    auditorium: "컴포트 6관",
    totalSeats: 171,
    d16: [{ time: "10:20", remaining: 63 }, { time: "14:10", remaining: 52 }, { time: "17:30", remaining: 6 }, { time: "20:00", remaining: "soldout" }, { time: "22:40", remaining: 31 }],
    d17: [{ time: "10:20", remaining: 80 }, { time: "14:10", remaining: 66 }, { time: "17:30", remaining: 9 }, { time: "20:00", remaining: 8 }, { time: "22:40", remaining: 38 }],
  },
  {
    name: "광명소하",
    auditorium: "컴포트 2관",
    totalSeats: 148,
    d16: [{ time: "11:00", remaining: 40 }, { time: "15:40", remaining: 22 }, { time: "18:20", remaining: 9 }, { time: "20:50", remaining: 3 }, { time: "23:10", remaining: 27 }],
    d17: [{ time: "11:00", remaining: 52 }, { time: "15:40", remaining: 30 }, { time: "18:20", remaining: "soldout" }, { time: "20:50", remaining: 6 }, { time: "23:10", remaining: 33 }],
  },
  {
    name: "금정AK플라자",
    auditorium: "컴포트 3관",
    totalSeats: 120,
    d16: [{ time: "09:50", remaining: 35 }, { time: "13:30", remaining: 18 }, { time: "17:10", remaining: "soldout" }, { time: "19:40", remaining: 4 }, { time: "22:20", remaining: 15 }],
    d17: [{ time: "09:50", remaining: 41 }, { time: "13:30", remaining: 25 }, { time: "17:10", remaining: 7 }, { time: "19:40", remaining: "soldout" }, { time: "22:20", remaining: 12 }],
  },
  {
    name: "극장 4",
    auditorium: "컴포트 1관",
    totalSeats: 200,
    d16: [{ time: "10:40", remaining: 71 }, { time: "14:50", remaining: 44 }, { time: "17:45", remaining: 8 }, { time: "20:15", remaining: 7 }, { time: "22:50", remaining: 29 }],
    d17: [{ time: "10:40", remaining: 77 }, { time: "14:50", remaining: 58 }, { time: "17:45", remaining: 9 }, { time: "19:40", remaining: 23 }, { time: "22:10", remaining: 14 }],
  },
  {
    name: "극장 5",
    auditorium: "컴포트 5관",
    totalSeats: 96,
    d16: [{ time: "11:30", remaining: 30 }, { time: "16:10", remaining: 21 }, { time: "18:40", remaining: "soldout" }, { time: "21:00", remaining: 5 }, { time: "23:20", remaining: 19 }],
    d17: [{ time: "11:30", remaining: 36 }, { time: "16:10", remaining: 29 }, { time: "18:40", remaining: 4 }, { time: "21:00", remaining: "soldout" }, { time: "23:20", remaining: 24 }],
  },
];

const DATASET_Y: Theater[] = [
  {
    name: "광명AK플라자",
    auditorium: "컴포트 6관",
    totalSeats: 171,
    d16: [{ time: "10:50", remaining: 58 }, { time: "14:40", remaining: 47 }, { time: "17:55", remaining: "soldout" }, { time: "20:25", remaining: 7 }, { time: "22:55", remaining: 26 }],
    d17: [{ time: "10:50", remaining: 64 }, { time: "14:40", remaining: 55 }, { time: "17:55", remaining: 8 }, { time: "20:25", remaining: "soldout" }, { time: "22:55", remaining: 34 }],
  },
  {
    name: "광명소하",
    auditorium: "컴포트 2관",
    totalSeats: 148,
    d16: [{ time: "11:20", remaining: 36 }, { time: "15:10", remaining: 19 }, { time: "17:40", remaining: 5 }, { time: "20:10", remaining: 8 }, { time: "22:30", remaining: 21 }],
    d17: [{ time: "11:20", remaining: 41 }, { time: "15:10", remaining: 27 }, { time: "17:40", remaining: 9 }, { time: "20:10", remaining: 4 }, { time: "22:30", remaining: 18 }],
  },
  {
    name: "금정AK플라자",
    auditorium: "컴포트 3관",
    totalSeats: 120,
    d16: [{ time: "10:10", remaining: 28 }, { time: "13:50", remaining: 16 }, { time: "18:00", remaining: 6 }, { time: "20:30", remaining: "soldout" }, { time: "22:40", remaining: 13 }],
    d17: [{ time: "10:10", remaining: 32 }, { time: "13:50", remaining: 20 }, { time: "18:00", remaining: "soldout" }, { time: "20:30", remaining: 6 }, { time: "22:40", remaining: 10 }],
  },
  {
    name: "극장 4",
    auditorium: "컴포트 1관",
    totalSeats: 200,
    d16: [{ time: "09:40", remaining: 66 }, { time: "13:20", remaining: 50 }, { time: "17:20", remaining: "soldout" }, { time: "19:50", remaining: 9 }, { time: "22:30", remaining: 31 }],
    d17: [{ time: "09:40", remaining: 72 }, { time: "13:20", remaining: 61 }, { time: "17:20", remaining: 7 }, { time: "19:50", remaining: "soldout" }, { time: "22:30", remaining: 26 }],
  },
  {
    name: "극장 5",
    auditorium: "컴포트 5관",
    totalSeats: 96,
    d16: [{ time: "12:00", remaining: 33 }, { time: "16:30", remaining: 24 }, { time: "18:50", remaining: 3 }, { time: "21:20", remaining: "soldout" }, { time: "23:30", remaining: 17 }],
    d17: [{ time: "12:00", remaining: 39 }, { time: "16:30", remaining: 31 }, { time: "18:50", remaining: 9 }, { time: "20:30", remaining: 18 }, { time: "23:30", remaining: 22 }],
  },
];

export function theatersFor(dataset: Dataset): Theater[] {
  return dataset === "Y" ? DATASET_Y : DATASET_X;
}

function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function isEvening(time: string) {
  const mins = toMinutes(time);
  return mins >= 17 * 60 && mins <= 22 * 60;
}

/** The one 12/17 저녁 회차 with remaining >= 10 seats — the task's answer. */
export function answerFor(dataset: Dataset): { theaterIndex: number; time: string } {
  const theaters = theatersFor(dataset);
  for (let i = 0; i < theaters.length; i++) {
    const hit = theaters[i].d17.find((s) => isEvening(s.time) && typeof s.remaining === "number" && s.remaining >= 10);
    if (hit) return { theaterIndex: i, time: hit.time };
  }
  throw new Error("no answer showtime found in dataset");
}
