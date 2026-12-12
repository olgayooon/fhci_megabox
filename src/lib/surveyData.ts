/**
 * 설문 문항 (설계서 7장). 7.1의 진행 방식대로 "화면별 평가"는 화면 1·화면
 * 2에 대해 각각 한 번씩(문항 순서는 세션마다 한 번 무작위로 섞어 두 화면에
 * 동일하게 적용), "비교 문항"은 두 화면을 모두 겪은 뒤 한 번만 묻는다.
 */

/** 같은 섹션의 다른 문항 답에 따라 이 문항을 보여줄지 정한다 — 예: "메가박스로 예매해 본 적 없음"이면 뒤의 관련 문항은 건너뛴다. */
export type ShowIf = { questionId: string; equals: Answer };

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
export const EXP1_SURVEY: ExperimentSurveySchema = {
  perScreen: [
    { id: "ease", type: "likert7", text: "이 과제는 얼마나 쉬웠나요?", lowLabel: EASE_LOW, highLabel: EASE_HIGH, tag: "난이도 체감" },
    { id: "intuitive_search", type: "likert7", text: "원하는 극장·날짜의 회차를 찾는 과정이 직관적이었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "탐색의 직관성" },
    { id: "mental_effort", type: "likert7", text: "과제를 하면서 얼마나 정신적 노력(화면 탐색, 집중)이 필요했나요?", lowLabel: EFFORT_LOW, highLabel: EFFORT_HIGH, tag: "인지 부담" },
    { id: "frustration", type: "likert7", text: "과제를 하면서 답답함이나 피로감을 느꼈나요?", lowLabel: EFFORT_LOW, highLabel: EFFORT_HIGH, tag: "좌절감" },
    { id: "repeat_check_burden", type: "likert7", text: "날짜를 바꾼 뒤 다른 극장의 회차를 다시 확인하는 과정이 번거로웠다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "반복 조작 부담, 핵심 문항" },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "어느 화면이 더 편했나요?", options: [...PREF_OPTIONS] },
    { id: "uncomfortable_moment", type: "text", text: "더 불편했던 화면에서 답답했던 순간과 이유를 적어 주세요." },
    { id: "liked_most", type: "text", text: "더 편했던 화면에서 가장 마음에 든 점을 적어 주세요." },
    {
      id: "five_theaters_too_long",
      type: "likertWithReason",
      text: "선호극장이 5개일 때 화면이 길어서 원하는 회차를 찾기 어려웠다. (전체 극장이 펼쳐져 있던 화면 기준)",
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
    { id: "frustration", type: "likert7", text: "과제를 하면서 답답함이나 피로감을 느꼈나요?", lowLabel: EFFORT_LOW, highLabel: EFFORT_HIGH, tag: "좌절감" },
    { id: "unnecessary_steps", type: "likert7", text: "좌석을 확인하는 과정에서 불필요한 단계를 거친다고 느꼈다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "불필요한 단계 체감, 핵심 문항" },
    {
      id: "guide_recall",
      type: "choice",
      text: "예매안내 팝업에 나온 내용으로 맞는 것은?",
      options: [
        "영화 러닝타임과 상관없이 최대 3시간까지 무료 주차할 수 있다",
        "무료 주차는 최대 1시간까지만 가능하다",
        "주차 미등록으로 생긴 요금도 극장에서 보상해 준다",
        "평일에 특히 주차장이 혼잡하니 대중교통을 이용해야 한다",
        "모르겠음",
      ],
      tag: "예매안내 인지",
    },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "어느 화면이 더 편했나요?", options: [...PREF_OPTIONS] },
    { id: "uncomfortable_moment", type: "text", text: "더 불편했던 화면에서 답답했던 순간과 이유를 적어 주세요." },
    { id: "liked_most", type: "text", text: "더 편했던 화면에서 가장 마음에 든 점을 적어 주세요." },
    {
      id: "guide_before_payment_appropriate",
      type: "likertWithReason",
      text: "예매안내가 결제 직전에 나오는 것이 적절했다. (좌석선택 뒤 예매안내가 떴던 화면 기준)",
      lowLabel: AGREE_LOW,
      highLabel: AGREE_HIGH,
      reasonPrompt: "그렇게 느낀 이유가 있다면 적어 주세요.",
    },
    { id: "other_feedback", type: "text", text: "그 밖에 불편했던 점이나 개선했으면 하는 점이 있나요?" },
  ],
};

// ---------------------------------------------------------------------------
// 7.5 실험 3. 좌석 위치 4x4 격자 — 과제(T1/T2)별 2문항 + 화면당 2문항 + 비교
// ---------------------------------------------------------------------------
export const EXP3_SURVEY: ExperimentSurveySchema = {
  perScreenPerTask: [
    { id: "ease", type: "likert7", text: "이 과제는 얼마나 쉬웠나요?", lowLabel: EASE_LOW, highLabel: EASE_HIGH, tag: "난이도 체감" },
    { id: "location_confidence", type: "likert7", text: "고른 좌석이 관 안에서 어디쯤인지 확신했다.", lowLabel: "전혀 아니다", highLabel: "매우 그렇다", tag: "위치 파악 확신" },
  ],
  perScreen: [
    { id: "overall_location_clarity", type: "likert7", text: "지금 화면에 보이는 좌석이 관 전체에서 어디인지 알기 쉬웠다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "위치 파악 용이성" },
    { id: "minimap_helpfulness", type: "likert7", text: "왼쪽 위 전체 뷰가 자리를 찾는 데 도움이 됐다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "전체 뷰의 유용성" },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "어느 화면이 더 편했나요?", options: [...PREF_OPTIONS] },
    { id: "other_feedback", type: "text", text: "불편했던 점이나 이유를 자유롭게 적어 주세요." },
  ],
};

// ---------------------------------------------------------------------------
// 7.6 실험 4. 간편결제
// ---------------------------------------------------------------------------
export const EXP4_SURVEY: ExperimentSurveySchema = {
  perScreen: [
    // 과제 내용
    { id: "task_ease", type: "likert7", text: "과제는 쉬웠다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH },
    { id: "found_method_quickly", type: "likert7", text: "원하는 결제 수단을 바로 찾을 수 있었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH },
    { id: "button_where_expected", type: "yesno", text: "예상한 곳에 버튼이 있었다." },
    { id: "confusing_part", type: "text", text: "과제 중 헷갈린 부분이 있었다면 적어 주세요." },
    // Findable
    { id: "findable_easy", type: "likert7", text: "원하는 간편결제 수단을 쉽게 찾을 수 있었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Findable" },
    { id: "findable_expected_location", type: "likert7", text: "간편결제 수단의 위치가 예상한 곳에 있었다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Findable" },
    { id: "findable_searched_around", type: "likert7", text: "결제 수단을 찾기 위해 화면을 여기저기 살펴봤다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Findable" },
    // Usable
    { id: "usable_simple", type: "likert7", text: "간편결제 수단을 선택하는 과정이 간단했다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Usable" },
    { id: "usable_interaction_appropriate", type: "likert7", text: "선택하는 데 필요한 조작(탭, 손가락 이동)이 적절했다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Usable" },
    { id: "usable_no_discomfort", type: "likert7", text: "결제 수단을 선택하는 데 불편함을 느끼지 않았다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Usable" },
    // Desirable
    { id: "desirable_reuse", type: "likert7", text: "이 결제 화면을 다시 사용하고 싶다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Desirable" },
    { id: "desirable_fast", type: "likert7", text: "결제 과정이 빠르게 느껴졌다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Desirable" },
    { id: "desirable_overall_satisfaction", type: "likert7", text: "전반적으로 이 결제 화면에 만족한다.", lowLabel: AGREE_LOW, highLabel: AGREE_HIGH, tag: "Desirable" },
    { id: "most_comfortable_point", type: "text", text: "이 화면에서 가장 편했던 점은 무엇입니까?" },
    { id: "most_uncomfortable_point", type: "text", text: "이 화면에서 가장 불편했던 점은 무엇입니까?" },
  ],
  comparison: [
    { id: "preferred_screen", type: "preference", text: "두 화면 중 어느 쪽을 실제로 사용하고 싶습니까?", options: ["화면 1", "화면 2"] },
    { id: "preference_strength", type: "likert7", text: "그 선호는 얼마나 강합니까?", lowLabel: "매우 약하다", highLabel: "매우 강하다" },
    { id: "preference_reason", type: "text", text: "그렇게 선택한 이유는 무엇입니까?" },
    {
      id: "usual_payment_method",
      type: "choice",
      text: "평소 영화 예매 시 주로 쓰는 결제 수단은 무엇입니까?",
      options: ["신용/체크카드", "네이버페이", "카카오페이", "KB Pay", "기타 간편결제", "잘 모름"],
    },
    {
      id: "all_options_visible_complex",
      type: "likert7",
      text: "결제 수단이 한 화면에 모두 보이는 것이 복잡하게 느껴졌습니까? (3개 타일이 바로 보이던 화면 기준)",
      lowLabel: AGREE_LOW,
      highLabel: AGREE_HIGH,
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
    text: "결과 보완을 위한 추가 인터뷰에 참여하실 의향이 있으신가요? (참여 의향이 있으시면, 필요한 경우 앞서 입력해 주신 연락처로 연락드리겠습니다.)",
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
