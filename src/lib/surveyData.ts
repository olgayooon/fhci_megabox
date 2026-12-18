/**
 * 설문 문항 (설계서 7장). 7.1의 진행 방식대로 "화면별 평가"는 화면 1·화면
 * 2에 대해 각각 한 번씩(문항 순서는 세션마다 한 번 무작위로 섞어 두 화면에
 * 동일하게 적용), "비교 문항"은 두 화면을 모두 겪은 뒤 한 번만 묻는다.
 */

/** 같은 섹션의 다른 문항 답에 따라 이 문항을 보여줄지 정한다 — 예: "메가박스로 예매해 본 적 없음"이면 뒤의 관련 문항은 건너뛴다. equals는 "이 값일 때만", notEquals는 "이 값이 아닐 때만"(예: "차이 없음"을 고른 경우는 제외) 보여준다. */
export type ShowIf = { questionId: string; equals?: Answer; notEquals?: Answer };

export type Likert7Question = {
  id: string;
  type: "likert7";
  text: string;
  lowLabel: string;
  highLabel: string;
  tag?: string;
  showIf?: ShowIf;
};
export type YesNoQuestion = { id: string; type: "yesno"; text: string; tag?: string; showIf?: ShowIf };
export type ChoiceQuestion = { id: string; type: "choice"; text: string; options: string[]; tag?: string; showIf?: ShowIf };
/** 복수 선택(체크박스) — 답은 "옵션1; 옵션2" 형태의 문자열로 저장한다. */
export type MultiChoiceQuestion = { id: string; type: "multiChoice"; text: string; options: string[]; tag?: string; showIf?: ShowIf };
/** required가 true인 주관식만 답을 채워야 다음으로 넘어간다 — 그 외 주관식(소감 등)은 전부 선택 응답. */
export type TextQuestion = { id: string; type: "text"; text: string; required?: boolean; tag?: string; showIf?: ShowIf };
/** "어느 화면이 더 편했나요?" 류 — 참가자에게는 "화면 1"/"화면 2"만 보여준다. */
export type PreferenceQuestion = {
  id: string;
  type: "preference";
  text: string;
  options: ["화면 1", "화면 2"] | ["화면 1", "화면 2", "차이 없음"];
  tag?: string;
  showIf?: ShowIf;
};
/** Likert 문항 + 선택적 이유 서술(주관식)을 한 쌍으로 묻는다. */
export type LikertWithReasonQuestion = {
  id: string;
  type: "likertWithReason";
  text: string;
  lowLabel: string;
  highLabel: string;
  reasonPrompt: string;
  tag?: string;
  showIf?: ShowIf;
};

export type SurveyQuestion =
  | Likert7Question
  | YesNoQuestion
  | ChoiceQuestion
  | MultiChoiceQuestion
  | TextQuestion
  | PreferenceQuestion
  | LikertWithReasonQuestion;

export type Answer = string | number;

// ---------------------------------------------------------------------------
// 7.2 참가자 정보 (시작 페이지에서 한 번만)
// ---------------------------------------------------------------------------
export const INTAKE_QUESTIONS: SurveyQuestion[] = [
  { id: "contact", type: "text", text: "참여자 식별을 위해 이메일 또는 전화번호를 입력해 주세요.", required: true },
  { id: "booking_frequency", type: "choice", text: "모바일로 영화 예매를 얼마나 자주 하나요?", options: ["거의 안 함", "분기 1회", "월 1회", "월 2회 이상"] },
  { id: "megabox_experience", type: "yesno", text: "메가박스 앱이나 모바일웹으로 예매해 본 적이 있나요?" },
  {
    id: "preferred_theater_usage",
    type: "choice",
    text: "메가박스 앱에서 선호극장을 설정해 쓰나요? 몇 개 설정해 쓰나요?",
    options: ["안 씀", "1~2개", "3~4개", "5개"],
    showIf: { questionId: "megabox_experience", equals: "예" },
  },
  {
    id: "cancel_ticket_search",
    type: "yesno",
    text: "취소표를 찾으려고 날짜별 회차를 반복해서 확인해 본 적이 있나요?",
    showIf: { questionId: "megabox_experience", equals: "예" },
  },
  {
    id: "guide_popup_reading",
    type: "choice",
    text: "예매 중 뜨는 예매안내 팝업을 평소에 읽나요?",
    options: ["항상 읽음", "가끔 읽음", "거의 안 읽음"],
    showIf: { questionId: "megabox_experience", equals: "예" },
  },
  {
    id: "multi_showtime_check",
    type: "yesno",
    text: "원하는 좌석이 없어서 다른 회차를 여러 개 눌러 본 적이 있나요?",
    showIf: { questionId: "megabox_experience", equals: "예" },
  },
];

// ---------------------------------------------------------------------------
// 공용 문구
// ---------------------------------------------------------------------------
const EASE_LOW = "매우 어려웠다";
const EASE_HIGH = "매우 쉬웠다";
const EFFORT_LOW = "전혀 필요하지 않았다";
const EFFORT_HIGH = "매우 많이 필요했다";
const FRUSTRATION_LOW = "전혀 느끼지 않았다";
const FRUSTRATION_HIGH = "매우 많이 느꼈다";
const AGREE_LOW = "전혀 그렇지 않다";
const AGREE_HIGH = "매우 그렇다";
const PREF_OPTIONS = ["화면 1", "화면 2", "차이 없음"] as const;

export type ExperimentSurveySchema = {
  /** 화면 1·화면 2에 대해 각각 묻는 문항 — 순서는 세션마다 한 번 무작위로 섞는다. */
  perScreen: SurveyQuestion[];
  /** 실험 3 전용: 과제(T1/T2)마다 화면별로 한 번씩 더 묻는 문항. */
  perScreenPerTask?: SurveyQuestion[];
  /** 두 화면을 모두 겪은 뒤 한 번만 묻는다. */
  comparison: SurveyQuestion[];
};

// ---------------------------------------------------------------------------
// 7.3 실험 1. 토글 개선
// ---------------------------------------------------------------------------
const EXP1_LIKED_OPTIONS = [
  "필요한 회차를 찾는 데 누르는 횟수가 적었다",
  "회차가 한눈에 들어왔다",
  "날짜를 바꿔도 토글을 다시 펼칠 필요가 없었다",
  "여러 극장의 회차를 보려고 극장을 하나씩 열지 않아도 됐다",
  "기타",
];
const EXP1_DISLIKED_OPTIONS = [
  "필요한 회차를 찾으려고 클릭해야 하는 횟수가 많았다",
  "회차가 한눈에 들어오지 않았다",
  "날짜를 바꿀 때마다 토글을 다시 펼쳐야 했다",
  "여러 극장의 회차를 보려고 극장을 하나씩 열기 번거로웠다",
  "기타",
];

export const EXP1_SURVEY: ExperimentSurveySchema = {
  perScreen: [
    { id: "ease", type: "likert7", text: "이 과제는 얼마나 쉬웠나요?", lowLabel: EASE_LOW, highLabel: EASE_HIGH, tag: "난이도 체감" },
    { id: "intuitive_search", type: "likert7", text: "원하는 극장·날짜의 회차를 찾는 과정이 직관적이었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "탐색의 직관성" },
    { id: "mental_effort", type: "likert7", text: "과제를 하면서 얼마나 정신적 노력(화면 탐색, 집중)이 필요했나요?", lowLabel: EFFORT_LOW, highLabel: EFFORT_HIGH, tag: "인지 부담" },
    { id: "frustration", type: "likert7", text: "과제를 하면서 답답함이나 피로감을 느꼈나요?", lowLabel: FRUSTRATION_LOW, highLabel: FRUSTRATION_HIGH, tag: "좌절감" },
    { id: "repeat_check_burden", type: "likert7", text: "날짜를 바꾼 뒤 다른 극장의 회차를 다시 확인하는 과정이 번거로웠다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "반복 조작 부담, 핵심 문항" },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "어느 화면이 더 편했나요?", options: [...PREF_OPTIONS] },
    {
      id: "liked_reasons",
      type: "multiChoice",
      text: "편했던 화면이 더 편했던 이유는 무엇인가요? (해당하는 것을 모두 선택)",
      options: EXP1_LIKED_OPTIONS,
    },
    {
      id: "disliked_reasons",
      type: "multiChoice",
      text: "다른 화면에서 불편했던 점은 무엇인가요? (해당하는 것을 모두 선택)",
      options: EXP1_DISLIKED_OPTIONS,
    },
    {
      id: "toggle_screen_burden",
      type: "likert7",
      text: "극장을 눌러 열고 닫아야 하는 화면은 원하는 회차를 찾기 번거로웠다.",
      lowLabel: AGREE_LOW,
      highLabel: AGREE_HIGH,
    },
    {
      id: "five_theaters_too_long",
      type: "likertWithReason",
      text: "선호극장이 5개일 때 화면이 길어서 원하는 회차를 찾기 어려웠다.",
      lowLabel: AGREE_LOW,
      highLabel: AGREE_HIGH,
      reasonPrompt: "그렇게 느낀 이유가 있다면 적어 주세요.",
    },
    { id: "other_feedback", type: "text", text: "그 밖에 불편했던 점이나 개선했으면 하는 점이 있나요?" },
  ],
};

// ---------------------------------------------------------------------------
// 7.4 실험 2. 예매안내 순서 개선
// ---------------------------------------------------------------------------
export const EXP2_SURVEY: ExperimentSurveySchema = {
  perScreen: [
    { id: "ease", type: "likert7", text: "이 과제는 얼마나 쉬웠나요?", lowLabel: EASE_LOW, highLabel: EASE_HIGH, tag: "난이도 체감" },
    { id: "intuitive_search", type: "likert7", text: "원하는 좌석이 있는 회차를 찾는 과정이 직관적이었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "탐색의 직관성" },
    { id: "mental_effort", type: "likert7", text: "과제를 하면서 정신적 노력이 얼마나 필요했나요?", lowLabel: EFFORT_LOW, highLabel: EFFORT_HIGH, tag: "인지 부담" },
    { id: "frustration", type: "likert7", text: "과제를 하면서 답답함이나 피로감을 느꼈나요?", lowLabel: FRUSTRATION_LOW, highLabel: FRUSTRATION_HIGH, tag: "좌절감" },
    { id: "unnecessary_steps", type: "likert7", text: "좌석을 확인하는 과정에서 불필요한 단계를 거친다고 느꼈다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "불필요한 단계 체감, 핵심 문항" },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "어느 화면이 더 편했나요?", options: [...PREF_OPTIONS] },
    {
      id: "liked_reasons",
      type: "multiChoice",
      text: "편했던 화면이 더 편했던 이유는 무엇인가요? (해당하는 것을 모두 선택)",
      options: ["좌석표를 보기까지 누르는 횟수가 적었다", "여러 회차를 빠르게 넘겨 볼 수 있었다", "필요한 안내를 필요한 때에 볼 수 있었다", "기타"],
      showIf: { questionId: "preferred_screen", notEquals: "차이 없음" },
    },
    {
      id: "disliked_reasons",
      type: "multiChoice",
      text: "다른 화면에서 불편했던 점은 무엇인가요? (해당하는 것을 모두 선택)",
      options: ["좌석표를 보기까지 누르는 횟수가 많았다", "같은 팝업이 반복되어 흐름이 끊겼다", "안내가 필요하지 않은 때에 떠서 방해되었다", "기타"],
      showIf: { questionId: "preferred_screen", notEquals: "차이 없음" },
    },
    { id: "guide_before_seat_appropriate", type: "likert7", text: "예매안내가 좌석표 확인 전에 나오는 것이 적절했다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH },
    { id: "guide_before_payment_appropriate", type: "likert7", text: "예매안내가 결제 직전에 나오는 것이 적절했다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH },
    {
      id: "most_improvement_needed",
      type: "choice",
      text: "가장 개선이 필요하다고 느낀 부분은 무엇인가요?",
      options: ["예매안내가 뜨는 시점", "좌석표를 보기까지 거치는 단계 수", "예매안내 내용의 분량", "좌석 선택 화면", "기타"],
    },
  ],
};

// ---------------------------------------------------------------------------
// 7.5 실험 3. 좌석 위치 4x4 격자 — 과제(T1/T2)별 2문항 + 화면당 2문항 + 비교
// ---------------------------------------------------------------------------
export const EXP3_SURVEY: ExperimentSurveySchema = {
  perScreen: [
    {
      id: "target_seat_findability",
      type: "likert7",
      text: "과제로 제시된 좌석이 상영관 전체에서 어디쯤 있는지 쉽게 찾을 수 있었다.",
      lowLabel: AGREE_LOW,
      highLabel: AGREE_HIGH,
      tag: "과제 좌석 위치 파악 용이성",
    },
    {
      id: "chosen_seat_confidence",
      type: "likert7",
      text: "내가 선택한 좌석이 상영관 전체에서 어디쯤 있는지 확실히 알 수 있었다.",
      lowLabel: AGREE_LOW,
      highLabel: AGREE_HIGH,
      tag: "선택 좌석 위치 확신",
    },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "조금이라도 더 편했던 화면을 골라주세요.", options: [...PREF_OPTIONS] },
    {
      id: "preferred_screen_reasons",
      type: "multiChoice",
      text: "그 화면이 편했던 이유를 모두 골라주세요.",
      options: [
        "지금 보고 있는 부분이 전체 중 어디인지 알기 쉬웠다.",
        "좌석의 예매 상태(선택 가능 / 이미 예매됨)를 구분하기 쉬웠다.",
        "미니맵을 보고 원하는 좌석을 찾기 쉬웠다.",
        "탐색 중인 자리가 상영관에서 어느 쪽(앞뒤, 좌우)인지 알기 쉬웠다.",
        "기타",
      ],
      showIf: { questionId: "preferred_screen", notEquals: "차이 없음" },
    },
    {
      id: "other_screen_discomforts",
      type: "multiChoice",
      text: "다른 화면에서 불편했던 점을 모두 골라주세요.",
      options: [
        "화면이 복잡해 보였다.",
        "원하는 좌석을 찾느라 화면을 많이 움직였다.",
        "미니맵 표기가 무슨 뜻인지 헷갈렸다.",
        "화면을 움직일 때마다 미니맵을 다시 확인해야 했다.",
        "전체 뷰의 표시와 실제로 보이는 좌석 위치가 잘 맞지 않았다.",
        "특별히 불편한 점은 없었다.",
        "기타",
      ],
      showIf: { questionId: "preferred_screen", notEquals: "차이 없음" },
    },
  ],
};

// ---------------------------------------------------------------------------
// 7.6 실험 4. 간편결제
// ---------------------------------------------------------------------------
export const EXP4_SURVEY: ExperimentSurveySchema = {
  // 팀 설계서(H0: A/B 간 성능·만족도 차이 없음) 반영. exp4는 화면당 과제가
  // 하나뿐이라 "매 과제 직후"와 "블록 후 설문"을 구분하지 않고 화면당 한
  // 번에 묻는다.
  perScreen: [
    { id: "found_method_quickly", type: "likert7", text: "원하는 결제 수단을 바로 찾을 수 있었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH },
    { id: "button_where_expected", type: "yesno", text: "예상한 곳에 버튼이 있었다." },
    {
      id: "confusing_part",
      type: "multiChoice",
      text: "과제 중 헷갈린 부분이 있었다면 적어 주세요.",
      options: [
        "간편 결제를 눌러야 결제 수단이 나온다는 것을 몰랐다.",
        "결제 수단 선택 창이 눈에 잘 띄지 않았다",
        "결제 수단을 제대로 선택했는지 확신이 들지 않았다",
        "기타",
      ],
    },
    // Findable
    { id: "findable_expected_location", type: "likert7", text: "원하는 간편결제 수단을 쉽게 찾을 수 있었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Findable" },
    { id: "findable_searched_around", type: "likert7", text: "결제 수단을 찾기 위해 화면을 여기저기 살펴봤다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Findable" },
    // Usable
    { id: "usable_interaction_appropriate", type: "likert7", text: "선택하는 데 필요한 조작(탭/손가락 이동)이 적절했다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Usable" },
    { id: "usable_no_discomfort", type: "likert7", text: "결제 수단을 선택하는 데 불편함을 느끼지 않았다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Usable" },
    // Desirable
    { id: "desirable_reuse", type: "likert7", text: "이 결제 화면을 다시 사용하고 싶다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Desirable" },
    { id: "desirable_fast", type: "likert7", text: "결제 과정이 빠르게 느껴졌다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Desirable" },
    {
      id: "most_comfortable_point",
      type: "multiChoice",
      text: "이 화면에서 가장 편했던 점은 무엇입니까?",
      options: ["편했던 점이 없었다", "많은 탭을 요구하지 않았다", "화면 구성이 깔끔했다", "선택한 수단을 명확히 알 수 있었다", "기타"],
      tag: "Desirable",
    },
    {
      id: "most_uncomfortable_point",
      type: "multiChoice",
      text: "이 화면에서 가장 불편했던 점은 무엇입니까?",
      options: [
        "불편했던 점이 없었다",
        "결제 수단이 예상하지 못한 위치에 나타났다",
        "결제를 위해 탭이 많이 필요했다",
        "간편 결제 버튼을 찾기 힘들었다.",
        "간편 결제 방식을 찾기 힘들었다.",
      ],
      tag: "Desirable",
    },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "두 화면 중 어느 쪽을 실제로 사용하고 싶습니까?", options: [...PREF_OPTIONS] },
    {
      id: "preference_reason",
      type: "choice",
      text: "그렇게 선택한 이유는 무엇입니까?",
      options: ["원하는 결제 수단을 더 빨리 찾을 수 있어서", "결제 수단이 더 예상하기 쉬운 곳에 위치해 있어서", "손가락을 덜 움직여도 돼서"],
      showIf: { questionId: "preferred_screen", notEquals: "차이 없음" },
    },
    {
      id: "usual_payment_method",
      type: "choice",
      text: "평소 영화 예매 시 주로 쓰는 결제 수단은 무엇입니까?",
      options: ["신용/체크카드", "네이버페이", "카카오페이", "KB Pay", "기타 간편결제", "잘 모름"],
    },
  ],
};

// ---------------------------------------------------------------------------
// 마무리 설문 — 설계서 0.2/3단계 "마무리: 전체 소감, 인터뷰 안내, 완료 확인".
// 구체적인 문항은 팀 원본 문서에 없어, 이 범위에 맞춰 최소한으로 둔다.
// ---------------------------------------------------------------------------
export const FINAL_SURVEY_QUESTIONS: SurveyQuestion[] = [
  { id: "overall_thoughts", type: "text", text: "오늘 실험에 대한 전체적인 소감이나 의견을 자유롭게 남겨 주세요." },
  {
    id: "interview_willingness",
    type: "yesno",
    text: "결과 보완을 위한 추가 인터뷰에 참여하실 의향이 있으신가요?\n참여해주시는 3분께 BHC 쿠폰을 드립니다.\n- 비대면/대면 모두 가능하며 일정은 조정할 수 있습니다.\n- 인터뷰 대상자로 선정되면 앞서 입력해 주신 연락처로 연락드리겠습니다.",
  },
];

export function surveyFor(experiment: "exp1" | "exp2" | "exp3" | "exp4"): ExperimentSurveySchema {
  switch (experiment) {
    case "exp1":
      return EXP1_SURVEY;
    case "exp2":
      return EXP2_SURVEY;
    case "exp3":
      return EXP3_SURVEY;
    case "exp4":
      return EXP4_SURVEY;
  }
}

/** 설계서 7.1 "무작위 순서는 세션마다 저장해 둔다" — 참가자별로 한 번만 섞는다. */
export function shuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed || 1;
  const next = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
