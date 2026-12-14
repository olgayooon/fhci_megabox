"use client";

/**
 * Central session runner, per 설계서 0.4 "세션 구조와 카운터밸런싱" / "전체
 * 세션 흐름": one link (/session) takes a participant through 시작 →
 * 참가자 정보 설문 → 실험1→2→3→4(각각 두 버전 + 설문) → 마무리 설문, with
 * group assignment, per-experiment version order, and dataset-by-attempt-
 * order all handled automatically instead of hand-built per-experiment URLs.
 *
 * Survey content (7장)는 src/lib/surveyData.ts에 있고, SurveyScreen이
 * 렌더링한다 — 화면별 평가는 화면 1·화면 2에 각각 한 번씩(문항 순서는
 * 참가자마다 한 번 무작위로 섞어 두 화면에 동일하게 적용), 비교 문항은 두
 * 화면을 모두 겪은 뒤 한 페이지에서 함께 묻는다(7.1).
 */

import { useEffect, useMemo, useState, type ReactNode } from "react";

import PhoneFrame from "@/components/phone/PhoneFrame";
import TheaterToggleTask from "@/components/experiments/TheaterToggleTask";
import BookingGuideTask from "@/components/experiments/BookingGuideTask";
import SeatGridTask from "@/components/experiments/SeatGridTask";
import PaymentMethodTask from "@/components/experiments/PaymentMethodTask";
import SurveyScreen from "@/components/experiments/SurveyScreen";
import { logEvent } from "@/lib/experimentLog";
import {
  assignParticipant,
  clearStoredIdentity,
  datasetForAttempt,
  loadProgress,
  saveProgress,
  versionsFor,
  viewportTag,
  type ExperimentKey,
} from "@/lib/sessionAssignment";
import { INTAKE_QUESTIONS, FINAL_SURVEY_QUESTIONS, surveyFor, shuffle, type Answer } from "@/lib/surveyData";

type TaskId = "T1" | "T2" | "T3";

const EXPERIMENTS: { key: ExperimentKey; title: string; tasks: TaskId[]; hasDataset: boolean; roundLabels?: string[] }[] = [
  { key: "exp1", title: "실험 1 · 선호극장", tasks: ["T1"], hasDataset: true },
  { key: "exp2", title: "실험 2 · 예매안내", tasks: ["T1"], hasDataset: true },
  { key: "exp3", title: "실험 3 · 좌석선택", tasks: ["T1", "T2"], hasDataset: true, roundLabels: ["소형관", "대형관"] },
  { key: "exp4", title: "실험 4 · 간편결제", tasks: ["T1"], hasDataset: false },
];

type Phase =
  | "start"
  | "intake"
  | "intro"
  | "task"
  | "transition"
  | "screenSurvey"
  | "comparisonSurvey"
  | "sessionEnd"
  | "finalSurvey"
  | "complete";

function meta(expKey?: string) {
  return { experiment: expKey ?? "session", version: "-" };
}

function CenterCard({
  title,
  body,
  cta,
  onCta,
}: {
  title: string;
  body: ReactNode;
  cta?: string;
  onCta?: () => void;
}) {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center bg-white px-[28px] text-center">
      <p className="text-[16.039px] font-bold text-[#111]">{title}</p>
      <p className="mt-[14px] text-[14.351px] leading-[21px] text-[#333]">{body}</p>
      {cta ? (
        <button
          type="button"
          onClick={onCta}
          className="mt-[22px] flex h-[49px] w-[220px] items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
        >
          {cta}
        </button>
      ) : null}
    </div>
  );
}

export default function SessionPage() {
  const [identity, setIdentity] = useState<{ participantNo: number; group: "1" | "2" } | null>(null);
  const [phase, setPhase] = useState<Phase>("start");
  const [expIndex, setExpIndex] = useState(0);
  const [versionIndex, setVersionIndex] = useState<0 | 1>(0);
  const [roundIndex, setRoundIndex] = useState(0);
  const [device, setDevice] = useState<"iOS" | "Android" | "기타" | "">("");

  const exp = EXPERIMENTS[expIndex];
  const versions = useMemo(
    () => (identity ? versionsFor(exp.key, identity.group) : (["A", "B"] as const)),
    [identity, exp.key],
  );
  const variant = versions[versionIndex];
  const versionOrder = (versionIndex + 1) as 1 | 2;
  const dataset = exp.hasDataset ? datasetForAttempt(versionOrder) : undefined;
  const task = exp.tasks[roundIndex];
  const roundLabel = exp.roundLabels?.[roundIndex];

  const surveySchema = surveyFor(exp.key);
  const shuffledPerScreen = useMemo(
    () => shuffle(surveySchema.perScreen, identity ? identity.participantNo * 97 + expIndex * 7 + roundIndex : expIndex),
    [surveySchema, identity, expIndex, roundIndex],
  );

  // 새로고침/실수로 뒤로갔다 다시 들어오면 세션이 처음부터 다시 시작되던
  // 문제(2026-12-14 피드백)를 고치려고, identity를 불러오기 전에 먼저
  // localStorage에 저장된 진행 지점(phase/expIndex/versionIndex/
  // roundIndex/device)을 복원한다. `!identity`인 동안은 아래에서 항상
  // "불러오는 중..." 화면만 보여주므로, 여기서 phase 등을 먼저 바꿔도
  // 화면이 깜빡이며 처음 화면으로 튀는 일은 없다.
  useEffect(() => {
    if (!identity) {
      let cancelled = false;
      // 같은 기기로 반복 테스트할 때 캐시된 참가자 번호가 계속 재사용되는
      // 문제를 피하려고, URL에 ?reset=1을 붙이면 참가자 캐시와 진행 지점을
      // 모두 지우고 서버에 새로 배정을 요청한다.
      if (new URLSearchParams(window.location.search).get("reset") === "1") {
        clearStoredIdentity();
      } else {
        const restored = loadProgress();
        if (restored) {
          setPhase(restored.phase as Phase);
          setExpIndex(restored.expIndex);
          setVersionIndex(restored.versionIndex);
          setRoundIndex(restored.roundIndex);
          setDevice(restored.device);
        }
      }
      assignParticipant().then((assigned) => {
        if (cancelled) return;
        setIdentity(assigned);
        logEvent(
          { ...meta(), participantId: undefined, participantNo: assigned.participantNo, group: assigned.group, viewport: viewportTag() },
          "session_start",
          0,
        );
      });
      return () => {
        cancelled = true;
      };
    }
  }, [identity]);

  // identity가 확정된 뒤부터는 진행 지점이 바뀔 때마다 그대로
  // localStorage에 저장해 둔다 — 위 복원 효과가 끝나기 전(identity가 아직
  // null일 때)에는 저장하지 않아야, 막 복원해 둔 값을 기본값으로 덮어쓰지
  // 않는다.
  useEffect(() => {
    if (!identity) return;
    saveProgress({ phase, expIndex, versionIndex, roundIndex, device });
  }, [identity, phase, expIndex, versionIndex, roundIndex, device]);

  if (!identity) {
    return (
      <PhoneFrame>
        <div className="flex h-dvh w-full items-center justify-center bg-white">
          <p className="text-[13.506px] text-[#999]">불러오는 중...</p>
        </div>
      </PhoneFrame>
    );
  }

  const ctx = {
    ...meta(exp.key),
    participantNo: identity.participantNo,
    group: identity.group,
    viewport: viewportTag(),
  };

  const beginExperiment = (index: number) => {
    setExpIndex(index);
    setVersionIndex(0);
    setRoundIndex(0);
    setPhase("intro");
    logEvent({ ...meta(EXPERIMENTS[index].key), participantNo: identity.participantNo, group: identity.group }, "experiment_intro", 0);
  };

  const startVersion = () => {
    setPhase("task");
    logEvent({ ...ctx, version: variant, versionOrder, dataset }, "version_start", 0);
  };

  const onTaskExit = () => {
    setPhase("screenSurvey");
  };

  const continueToSecondVersion = () => {
    setVersionIndex(1);
    setPhase("task");
    logEvent({ ...ctx, version: versions[1], versionOrder: 2, dataset: exp.hasDataset ? datasetForAttempt(2) : undefined }, "version_start", 0);
  };

  const finishScreenSurvey = (answers: Record<string, Answer | { score?: number; reason?: string }>) => {
    logEvent(ctx, "screen_survey_done", 0, { version: variant, versionOrder, round: roundIndex, answers });
    if (versionIndex === 0) {
      setPhase("transition");
    } else {
      setPhase("comparisonSurvey");
    }
  };

  const finishComparisonSurvey = (answers: Record<string, Answer | { score?: number; reason?: string }>) => {
    logEvent(ctx, "comparison_survey_done", 0, { screen1_version: versions[0], screen2_version: versions[1], round: roundIndex, answers });
    if (roundIndex + 1 < exp.tasks.length) {
      setRoundIndex((i) => i + 1);
      setVersionIndex(0);
      setPhase("intro");
      return;
    }
    if (expIndex + 1 < EXPERIMENTS.length) {
      beginExperiment(expIndex + 1);
    } else {
      setPhase("sessionEnd");
    }
  };

  if (phase === "start") {
    return (
      <PhoneFrame>
        <div className="flex h-dvh w-full flex-col items-center justify-center gap-[18px] bg-white px-[28px] text-center">
          <p className="text-[16.039px] font-bold text-[#111]">실험 안내 및 동의</p>
          <p className="text-[12.24px] leading-[19px] text-[#888]">
            안녕하세요. 저희는 <strong className="text-[#444]">서강대학교 Art&amp;Technology학과</strong>
            <br />
            Foundations of Human-Computer Interaction 수업의
            <br />
            파이널 프로젝트로, <strong className="text-[#444]">메가박스 모바일 앱의
            <br />
            사용성 개선을 위한 실험</strong>을 진행하고 있습니다.
          </p>
          <p className="text-[13.506px] leading-[21px] text-[#444]">
            이 실험은 메가박스 모바일 앱의 예매 화면을 재현한
            <br />
            <strong>4개의 과제</strong>로 구성되며,
            <br />
            각 과제는 두 가지 화면(<strong>화면 1, 화면 2</strong>)에서
            <br />
            한 번씩 수행합니다.
            <br />
            <br />
            과제 도중에 나가면
            <br />
            <strong className="text-[#f4524d]">처음부터 다시 진행</strong>해야 합니다.
            <br />
            <br />
            입력하신 정보는 <strong className="text-[#6519dc]">연구 목적으로만</strong> 사용됩니다.
          </p>
          <div className="w-full">
            <p className="mb-[8px] text-left text-[13.084px] font-bold text-[#111]">사용 중인 기기</p>
            <div className="flex gap-[8px]">
              {(["iOS", "Android", "기타"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDevice(d)}
                  className={`h-[38px] flex-1 rounded-[8px] border text-[13px] ${
                    device === d ? "border-[#6519dc] bg-[#f3e9ff] text-[#6519dc]" : "border-[#dcdce0] text-[#666]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={!device}
            onClick={() => {
              logEvent({ ...ctx, viewport: viewportTag() }, "device_info", 0, { device });
              setPhase("intake");
            }}
            className={`mt-[6px] flex h-[49px] w-full items-center justify-center rounded-full text-[16.039px] font-bold text-white ${
              device ? "bg-[#6519dc]" : "bg-[#cdcdd2]"
            }`}
          >
            동의하고 시작
          </button>
        </div>
      </PhoneFrame>
    );
  }

  if (phase === "intake") {
    return (
      <PhoneFrame>
        <SurveyScreen
          title="참가자 정보"
          intro="본 설문 진행에 앞서 간단한 기본 정보에 응답해 주시기 바랍니다."
          sections={[{ label: "", questions: INTAKE_QUESTIONS }]}
          submitLabel="실험 시작"
          onSubmit={(answers) => {
            logEvent({ ...meta("intake"), participantNo: identity.participantNo, group: identity.group, viewport: viewportTag() }, "intake_survey_done", 0, { answers });
            // 연락처는 detail_json 안에만 묻히지 않도록 Participants 탭의
            // 해당 참가자 행(contact 열)에도 바로 적어 넣는다. SurveyScreen이
            // 답변 키를 문항 id 그대로가 아니라 "s{섹션 인덱스}.{문항 id}"로
            // 저장하므로(keyFor), 여기 섹션이 1개(s0)뿐인 참가자 정보
            // 설문에서는 항상 "s0.contact"로 들어온다.
            const contact = answers["s0.contact"];
            if (typeof contact === "string" && contact.trim()) {
              fetch("/api/participant-contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ participantNo: identity.participantNo, contact }),
              }).catch(() => {});
            }
            beginExperiment(0);
          }}
        />
      </PhoneFrame>
    );
  }

  if (phase === "intro") {
    return (
      <PhoneFrame>
        <CenterCard
          title={roundLabel ? `${exp.title} · ${roundLabel}` : exp.title}
          body={
            <>
              이 과제를 <strong>화면 1, 화면 2</strong>에서
              <br />
              한 번씩 수행합니다.
              <br />
              각 화면이 끝나면 짧은 설문이 이어집니다.
            </>
          }
          cta="화면 1 시작"
          onCta={startVersion}
        />
      </PhoneFrame>
    );
  }

  if (phase === "transition") {
    return (
      <PhoneFrame>
        <CenterCard
          title="전환 안내"
          body={
            <>
              이번엔 새로운 과제입니다.
              <br />
              다른 화면(<strong className="text-[#6519dc]">화면 2</strong>)에서 수행해 주세요.
            </>
          }
          cta="화면 2 시작"
          onCta={continueToSecondVersion}
        />
      </PhoneFrame>
    );
  }

  if (phase === "screenSurvey") {
    const screenNo = versionIndex === 0 ? 1 : 2;
    return (
      <PhoneFrame>
        <SurveyScreen
          title={roundLabel ? `${exp.title} · ${roundLabel} · 화면 ${screenNo} 설문` : `${exp.title} · 화면 ${screenNo} 설문`}
          intro={<>방금 겪은 화면 {screenNo}에 대해 여쭤볼게요.</>}
          sections={[{ label: `화면 ${screenNo} 평가`, questions: shuffledPerScreen }]}
          submitLabel={versionIndex === 0 ? "화면 2로" : "다음"}
          onSubmit={finishScreenSurvey}
        />
      </PhoneFrame>
    );
  }
  if (phase === "comparisonSurvey") {
    return (
      <PhoneFrame>
        <SurveyScreen
          title={roundLabel ? `${exp.title} · ${roundLabel} · 비교 문항` : `${exp.title} · 비교 문항`}
          intro={<>방금 두 화면에서 겪은 과제에 대해 여쭤볼게요.</>}
          sections={[{ label: "비교 문항", questions: surveySchema.comparison }]}
          submitLabel={
            roundIndex + 1 < exp.tasks.length
              ? "다음 라운드로"
              : expIndex + 1 < EXPERIMENTS.length
                ? "다음 실험으로"
                : "마무리 설문으로"
          }
          onSubmit={finishComparisonSurvey}
        />
      </PhoneFrame>
    );
  }

  if (phase === "sessionEnd") {
    return (
      <PhoneFrame>
        <CenterCard
          title="실험 종료 안내"
          body={
            <>
              4개 실험을 모두 완료하셨습니다.
              <br />
              <strong className="text-[#6519dc]">소중한 시간을 내어 참여해 주셔서 감사합니다.</strong>
              <br />
              <br />
              마지막으로 짧은 마무리 설문에 응답해 주세요.
            </>
          }
          cta="마무리 설문 시작"
          onCta={() => setPhase("finalSurvey")}
        />
      </PhoneFrame>
    );
  }

  if (phase === "finalSurvey") {
    return (
      <PhoneFrame>
        <SurveyScreen
          title="마무리 설문"
          intro="지금까지 4개 실험을 모두 완료했습니다. 소중한 참여에 다시 한번 감사드리며, 마지막으로 몇 가지만 더 여쭤볼게요."
          sections={[{ label: "", questions: FINAL_SURVEY_QUESTIONS }]}
          submitLabel="완료"
          onSubmit={(answers) => {
            logEvent(ctx, "final_survey_done", 0, { answers });
            logEvent(ctx, "session_complete", 0);
            // 완료자 플래그: Participants 탭의 해당 행(completed_at 열)에도
            // 바로 표시해 둬서, Events를 뒤지지 않아도 누가 끝까지
            // 완료했는지 한눈에 보이게 한다.
            fetch("/api/participant-complete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ participantNo: identity.participantNo }),
            }).catch(() => {});
            setPhase("complete");
          }}
        />
      </PhoneFrame>
    );
  }

  if (phase === "complete") {
    return (
      <PhoneFrame>
        <CenterCard title="참여해 주셔서 감사합니다" body="실험이 모두 종료되었습니다." />
      </PhoneFrame>
    );
  }

  // phase === "task"
  const common = {
    variant,
    dataset,
    participantNo: identity.participantNo,
    group: identity.group,
    versionOrder,
    onExit: onTaskExit,
  };

  return (
    <PhoneFrame>
      {exp.key === "exp1" ? <TheaterToggleTask {...common} /> : null}
      {exp.key === "exp2" ? <BookingGuideTask {...common} /> : null}
      {exp.key === "exp3" ? <SeatGridTask {...common} task={task as "T1" | "T2"} /> : null}
      {exp.key === "exp4" ? <PaymentMethodTask {...common} dataset={undefined} /> : null}
    </PhoneFrame>
  );
}
