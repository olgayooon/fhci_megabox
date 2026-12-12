"use client";

/**
 * Central session runner, per 설계서 0.4 "세션 구조와 카운터밸런싱" / "전체
 * 세션 흐름": one link (/session) takes a participant through 시작 →
 * 실험1→2→3→4(각각 두 버전 + 간단 설문) → 마무리, with group assignment,
 * per-experiment version order, and dataset-by-attempt-order all handled
 * automatically instead of hand-built per-experiment URLs.
 *
 * Survey content itself (Findable/Usable/Desirable 문항 등) lives in the
 * team's own document per 설계서 0.4/4.4 and isn't migrated here — each
 * survey step is a placeholder "다음" screen that still logs its timing,
 * so the real questions can be dropped in later without touching the flow.
 */

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import PhoneFrame from "@/components/phone/PhoneFrame";
import TheaterToggleTask from "@/components/experiments/TheaterToggleTask";
import BookingGuideTask from "@/components/experiments/BookingGuideTask";
import SeatGridTask from "@/components/experiments/SeatGridTask";
import PaymentMethodTask from "@/components/experiments/PaymentMethodTask";
import { logEvent } from "@/lib/experimentLog";
import { assignParticipant, datasetForAttempt, versionsFor, viewportTag, type ExperimentKey } from "@/lib/sessionAssignment";

type TaskId = "T1" | "T2" | "T3";

const EXPERIMENTS: { key: ExperimentKey; title: string; tasks: TaskId[]; hasDataset: boolean }[] = [
  { key: "exp1", title: "실험 1 · 선호극장", tasks: ["T1"], hasDataset: true },
  { key: "exp2", title: "실험 2 · 예매안내", tasks: ["T1"], hasDataset: true },
  { key: "exp3", title: "실험 3 · 좌석선택", tasks: ["T1", "T2"], hasDataset: true },
  { key: "exp4", title: "실험 4 · 간편결제", tasks: ["T1", "T2", "T3"], hasDataset: false },
];

type Phase = "start" | "intro" | "task" | "transition" | "survey" | "finalSurvey" | "complete";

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
  body: string;
  cta: string;
  onCta: () => void;
}) {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center bg-white px-[28px] text-center">
      <p className="text-[16.039px] font-bold text-[#111]">{title}</p>
      <p className="mt-[14px] text-[14.351px] leading-[20px] text-[#333]">{body}</p>
      <button
        type="button"
        onClick={onCta}
        className="mt-[22px] flex h-[49px] w-[220px] items-center justify-center rounded-full bg-[#6519dc] text-[16.039px] font-bold text-white"
      >
        {cta}
      </button>
    </div>
  );
}

export default function SessionPage() {
  const router = useRouter();

  const [identity, setIdentity] = useState<{ participantNo: number; group: "1" | "2" } | null>(null);
  const [phase, setPhase] = useState<Phase>("start");
  const [expIndex, setExpIndex] = useState(0);
  const [versionIndex, setVersionIndex] = useState<0 | 1>(0);
  const [taskIndex, setTaskIndex] = useState(0);
  const [device, setDevice] = useState<"iOS" | "Android" | "기타" | "">("");

  const exp = EXPERIMENTS[expIndex];
  const versions = useMemo(
    () => (identity ? versionsFor(exp.key, identity.group) : (["A", "B"] as const)),
    [identity, exp.key],
  );
  const variant = versions[versionIndex];
  const versionOrder = (versionIndex + 1) as 1 | 2;
  const dataset = exp.hasDataset ? datasetForAttempt(versionOrder) : undefined;
  const task = exp.tasks[taskIndex];

  useEffect(() => {
    if (phase === "start" && !identity) {
      let cancelled = false;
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
  }, [phase, identity]);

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
    setTaskIndex(0);
    setPhase("intro");
    logEvent({ ...meta(EXPERIMENTS[index].key), participantNo: identity.participantNo, group: identity.group }, "experiment_intro", 0);
  };

  const startVersion = () => {
    setPhase("task");
    logEvent({ ...ctx, version: variant, versionOrder, dataset }, "version_start", 0);
  };

  const onTaskExit = () => {
    if (taskIndex + 1 < exp.tasks.length) {
      setTaskIndex((i) => i + 1);
      return;
    }
    setTaskIndex(0);
    if (versionIndex === 0) {
      setPhase("transition");
    } else {
      setPhase("survey");
    }
  };

  const continueToSecondVersion = () => {
    setVersionIndex(1);
    setPhase("task");
    logEvent({ ...ctx, version: versions[1], versionOrder: 2, dataset: exp.hasDataset ? datasetForAttempt(2) : undefined }, "version_start", 0);
  };

  const finishExperimentSurvey = () => {
    logEvent(ctx, "experiment_survey_done", 0);
    if (expIndex + 1 < EXPERIMENTS.length) {
      beginExperiment(expIndex + 1);
    } else {
      setPhase("finalSurvey");
    }
  };

  if (phase === "start") {
    return (
      <PhoneFrame>
        <div className="flex h-dvh w-full flex-col items-center justify-center gap-[18px] bg-white px-[28px] text-center">
          <p className="text-[16.039px] font-bold text-[#111]">실험 안내 및 동의</p>
          <p className="text-[13.506px] leading-[19px] text-[#444]">
            이 실험은 메가박스 모바일 앱의 예매 화면을 재현한 4개의 과제로 구성되며, 각 과제는 두 가지 화면(화면 1, 화면 2)에서
            한 번씩 수행합니다. 입력하신 정보는 연구 목적으로만 사용됩니다.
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
              beginExperiment(0);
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

  if (phase === "intro") {
    return (
      <PhoneFrame>
        <CenterCard
          title={exp.title}
          body="같은 과제를 화면 1, 화면 2에서 한 번씩 수행합니다. 각 화면이 끝나면 짧은 설문이 이어집니다."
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
          body="이제 같은 과제를 다른 화면(화면 2)에서 한 번 더 해 보세요."
          cta="화면 2 시작"
          onCta={continueToSecondVersion}
        />
      </PhoneFrame>
    );
  }

  if (phase === "survey") {
    return (
      <PhoneFrame>
        <CenterCard
          title="짧은 설문"
          body={`${exp.title} 화면 1과 화면 2를 비교하는 설문 문항은 추후 추가됩니다. (현재는 진행 확인용 자리표시입니다.)`}
          cta="다음 실험으로"
          onCta={finishExperimentSurvey}
        />
      </PhoneFrame>
    );
  }

  if (phase === "finalSurvey") {
    return (
      <PhoneFrame>
        <CenterCard
          title="마무리 설문"
          body="전체 소감과 인터뷰 안내 설문은 추후 추가됩니다. 지금까지 4개 실험을 모두 완료했습니다."
          cta="완료"
          onCta={() => {
            logEvent(ctx, "session_complete", 0);
            setPhase("complete");
          }}
        />
      </PhoneFrame>
    );
  }

  if (phase === "complete") {
    return (
      <PhoneFrame>
        <CenterCard title="참여해 주셔서 감사합니다" body="실험이 모두 종료되었습니다." cta="홈으로" onCta={() => router.push("/")} />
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
      {exp.key === "exp4" ? <PaymentMethodTask {...common} task={task} dataset={undefined} /> : null}
    </PhoneFrame>
  );
}
