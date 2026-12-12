"use client";

import { useState, type ReactNode } from "react";

import type { Answer, SurveyQuestion } from "@/lib/surveyData";

type Section = { label: string; questions: SurveyQuestion[] };

// 파일럿 테스트 피드백: 7점 → 5점 척도로 전체 변경.
const LIKERT_VALUES = [1, 2, 3, 4, 5];

function isAnswered(q: SurveyQuestion, value: unknown): boolean {
  if (q.type === "text") return q.required ? typeof value === "string" && value.trim().length > 0 : true; // required가 아니면 선택 응답
  if (q.type === "multiChoice") return true; // 복수 선택 문항은 선택 응답
  if (q.type === "likertWithReason") return typeof value === "object" && value !== null && "score" in (value as object);
  return value !== undefined && value !== "";
}

function QuestionBlock({
  question,
  value,
  onChange,
}: {
  question: SurveyQuestion;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  return (
    <div className="border-b border-[#eee] py-[16px]">
      <p className="whitespace-pre-line text-[13.5px] leading-[19px] text-[#111]">{question.text}</p>

      {question.type === "likert7" ? (
        <div className="mt-[12px]">
          <div className="flex justify-between gap-[4px]">
            {LIKERT_VALUES.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChange(n)}
                className={`flex h-[34px] flex-1 items-center justify-center rounded-[8px] border text-[13px] font-medium ${
                  value === n ? "border-[#6519dc] bg-[#6519dc] text-white" : "border-[#dcdce0] text-[#666]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-[6px] flex justify-between text-[10.5px] text-[#999]">
            <span>{question.lowLabel}</span>
            <span>{question.highLabel}</span>
          </div>
        </div>
      ) : null}

      {question.type === "yesno" ? (
        <div className="mt-[12px] flex gap-[8px]">
          {(["예", "아니오"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(opt)}
              className={`h-[38px] flex-1 rounded-[8px] border text-[13px] ${
                value === opt ? "border-[#6519dc] bg-[#f3e9ff] text-[#6519dc] font-medium" : "border-[#dcdce0] text-[#666]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      ) : null}

      {question.type === "choice" || question.type === "preference" ? (
        <div className="mt-[12px] flex flex-col gap-[8px]">
          {question.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(opt)}
              className={`rounded-[8px] border px-[14px] py-[10px] text-left text-[13px] ${
                value === opt ? "border-[#6519dc] bg-[#f3e9ff] text-[#6519dc] font-medium" : "border-[#dcdce0] text-[#666]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      ) : null}

      {question.type === "multiChoice" ? (
        <div className="mt-[12px] flex flex-col gap-[8px]">
          {question.options.map((opt) => {
            const multi = (value ?? {}) as { options?: string[]; otherText?: string };
            const options = Array.isArray(multi.options) ? multi.options : [];
            const selected = options.includes(opt);
            return (
              <div key={opt} className="flex flex-col gap-[8px]">
                <button
                  type="button"
                  onClick={() => {
                    const next = selected ? options.filter((v) => v !== opt) : [...options, opt];
                    onChange({ options: next, otherText: multi.otherText });
                  }}
                  className={`flex items-center gap-[8px] rounded-[8px] border px-[14px] py-[10px] text-left text-[13px] ${
                    selected ? "border-[#6519dc] bg-[#f3e9ff] text-[#6519dc] font-medium" : "border-[#dcdce0] text-[#666]"
                  }`}
                >
                  <span
                    className={`flex size-[16px] shrink-0 items-center justify-center rounded-[3px] border ${
                      selected ? "border-[#6519dc] bg-[#6519dc] text-white" : "border-[#cfcfd3]"
                    }`}
                  >
                    {selected ? "✓" : ""}
                  </span>
                  {opt}
                </button>
                {opt === "기타" && selected ? (
                  <input
                    type="text"
                    value={multi.otherText ?? ""}
                    onChange={(e) => onChange({ options, otherText: e.target.value })}
                    placeholder="내용을 입력해 주세요"
                    className="h-[38px] rounded-[8px] border border-[#dcdce0] px-[12px] text-[13px] outline-none focus:border-[#6519dc]"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {question.type === "text" && question.required ? (
        <input
          type="text"
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="이메일 또는 전화번호"
          className="mt-[12px] h-[44px] w-full rounded-[8px] border border-[#dcdce0] px-[12px] text-[13px] text-[#111] outline-none focus:border-[#6519dc]"
        />
      ) : question.type === "text" ? (
        <textarea
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="자유롭게 적어 주세요 (선택)"
          className="mt-[12px] h-[72px] w-full resize-none rounded-[8px] border border-[#dcdce0] p-[10px] text-[13px] text-[#111] outline-none focus:border-[#6519dc]"
        />
      ) : null}

      {question.type === "likertWithReason" ? (
        <div className="mt-[12px]">
          <div className="flex justify-between gap-[4px]">
            {LIKERT_VALUES.map((n) => {
              const current = value as { score?: number; reason?: string } | undefined;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChange({ score: n, reason: current?.reason ?? "" })}
                  className={`flex h-[34px] flex-1 items-center justify-center rounded-[8px] border text-[13px] font-medium ${
                    current?.score === n ? "border-[#6519dc] bg-[#6519dc] text-white" : "border-[#dcdce0] text-[#666]"
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <div className="mt-[6px] flex justify-between text-[10.5px] text-[#999]">
            <span>{question.lowLabel}</span>
            <span>{question.highLabel}</span>
          </div>
          <textarea
            value={(value as { score?: number; reason?: string } | undefined)?.reason ?? ""}
            onChange={(e) => onChange({ score: (value as { score?: number } | undefined)?.score, reason: e.target.value })}
            placeholder={question.reasonPrompt}
            className="mt-[10px] h-[60px] w-full resize-none rounded-[8px] border border-[#dcdce0] p-[10px] text-[13px] text-[#111] outline-none focus:border-[#6519dc]"
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * 설계서 7장 설문 문항의 공용 렌더러. `sections`는 "화면 1 평가" / "화면 2
 * 평가" / "비교 문항" 등 한 페이지 안에서 순서대로 보여줄 묶음이다. 섹션
 * 인덱스 + 문항 id로 답을 구분해서, 같은 문항이 여러 섹션(화면 1/화면 2,
 * 실험 3의 T1/T2)에 반복돼도 서로 덮어쓰지 않는다.
 */
export default function SurveyScreen({
  title,
  intro,
  sections,
  submitLabel = "다음",
  onSubmit,
}: {
  title: string;
  intro?: ReactNode;
  sections: Section[];
  submitLabel?: string;
  onSubmit: (answers: Record<string, Answer | { score?: number; reason?: string }>) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  const keyFor = (sectionIndex: number, questionId: string) => `s${sectionIndex}.${questionId}`;

  const isVisible = (section: Section, sectionIndex: number, q: SurveyQuestion) => {
    if (!q.showIf) return true;
    const dependentValue = answers[keyFor(sectionIndex, q.showIf.questionId)];
    if (q.showIf.equals !== undefined) return dependentValue === q.showIf.equals;
    if (q.showIf.notEquals !== undefined) return dependentValue !== q.showIf.notEquals;
    return true;
  };

  const allRequiredAnswered = sections.every((section, si) =>
    section.questions.every((q) => !isVisible(section, si, q) || isAnswered(q, answers[keyFor(si, q.id)])),
  );

  return (
    <div className="flex h-dvh w-full flex-col bg-white">
      <div className="shrink-0 border-b border-[#eee] px-[18.15px] py-[16px]">
        <p className="text-[16.039px] font-bold text-[#111]">{title}</p>
        {intro ? <p className="mt-[6px] text-left text-[12.5px] leading-[19px] text-[#666]">{intro}</p> : null}
      </div>
      <div className="flex-1 overflow-y-auto px-[18.15px] pb-[100px]">
        {sections.map((section, si) => (
          <div key={si}>
            <p className="mt-[18px] text-[13.5px] font-bold text-[#6519dc]">{section.label}</p>
            {section.questions
              .filter((q) => isVisible(section, si, q))
              .map((q) => (
                <QuestionBlock
                  key={`${si}.${q.id}`}
                  question={q}
                  value={answers[keyFor(si, q.id)]}
                  onChange={(v) => setAnswers((prev) => ({ ...prev, [keyFor(si, q.id)]: v }))}
                />
              ))}
          </div>
        ))}
      </div>
      <div className="shrink-0 border-t border-[#eee] bg-white px-[18.15px] py-[14px]">
        <button
          type="button"
          disabled={!allRequiredAnswered}
          onClick={() => onSubmit(answers as Record<string, Answer | { score?: number; reason?: string }>)}
          className={`flex h-[49px] w-full items-center justify-center rounded-full text-[16.039px] font-bold text-white ${
            allRequiredAnswered ? "bg-[#6519dc]" : "bg-[#cdcdd2]"
          }`}
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
