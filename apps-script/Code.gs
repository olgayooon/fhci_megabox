/**
 * 백엔드 연동 계획서.md 참고 — Google Cloud 서비스 계정/결제 계정 없이 Google
 * Sheets를 백엔드로 쓰기 위한 컨테이너 바인딩 Apps Script.
 *
 * 설치 방법 (구글 클라우드 콘솔 불필요):
 *   1. 로그를 쌓을 구글 시트를 연다 (Participants/Events 탭이 이미 있어야 함).
 *   2. 메뉴 "확장 프로그램 → Apps Script"를 연다.
 *   3. 기본 Code.gs 내용을 이 파일 내용으로 통째로 바꿔 붙여넣는다.
 *   4. 우측 상단 "배포 → 새 배포"를 누른다.
 *      - 유형: "웹 앱"
 *      - 실행 계정: "나" (본인 구글 계정)
 *      - 액세스 권한: "전체" (익명 POST를 받아야 하므로)
 *   5. 배포하면 나오는 .../exec URL을 복사해서, 이 프로젝트의
 *      .env.local(로컬) 또는 Vercel 환경변수(배포용)에
 *      APPS_SCRIPT_URL=그 URL 로 등록한다.
 *   6. 처음 배포 시 "승인 필요" 화면이 뜨면, 본인 계정으로 "고급 → 이동"을
 *      눌러 이 스크립트가 본인 시트에 접근하도록 한 번 승인한다.
 *
 * 참가자 연락처를 Participants에 저장(2026-12):
 *   - Participants 탭 헤더(1행) D열에 "contact"라고 한 칸 추가해 두면,
 *     참가자 정보 설문에서 입력한 이메일/전화번호가 Events의 detail_json
 *     뿐 아니라 이 D열에도 그대로 들어간다(아래 doPost의 "update_contact"
 *     분기). 이미 배포된 .../exec URL은 그대로 쓰면 되고, Code.gs 내용만
 *     바꿔 저장하면 적용된다.
 *
 * 완료자 플래그(2026-12):
 *   - Participants 탭 헤더(1행) E열에 "completed_at"이라고 한 칸 추가해
 *     두면, 마무리 설문까지 끝내고 session_complete가 찍히는 순간 그 행의
 *     E열에 완료 시각이 자동으로 들어간다(아래 doPost의 "mark_complete"
 *     분기). 참가자 행 자체는 첫 화면에 들어오기만 해도 바로 생기므로,
 *     이 열이 비어 있으면 중간 이탈, 채워져 있으면 끝까지 완료한
 *     참가자로 구분할 수 있다.
 *
 * 그 뒤로는 /api/participant, /api/log 라우트가 이 웹앱 URL에 POST만 보내면
 * 된다 — JSON 키, 서비스 계정, GCP 프로젝트, 결제 계정 전부 필요 없다.
 *
 * Events 탭 가독성 개선(2026-12):
 *   - 이 아래 doPost/respond는 그대로라서, Code.gs 내용을 바꿔 저장만
 *     하면 된다 — 이미 배포된 .../exec URL을 다시 배포할 필요는 없다
 *     (메뉴는 스프레드시트를 열 때마다 새로 만들어지고, 웹앱 쪽 동작은
 *     안 바뀌었다). 저장 후 시트를 새로고침하면 "실험 로그" 메뉴가 보인다.
 *   - 이제 /api/log가 "outcome"(정답/오답 등), "task_time_ms"(과제 완료
 *     시간) 두 컬럼을 detail_json 뒤에 추가로 보낸다. 기존 Events 탭의
 *     헤더 행(1행) 맨 뒤 두 칸에 "outcome", "task_time_ms"라고 라벨만
 *     적어 두면 된다(기존 12개 헤더는 그대로 두고 M, N열에 추가).
 *   - 시트를 열면 보이는 "실험 로그" 메뉴(onOpen)에서
 *     "참가자별 줄무늬 서식 적용"을 한 번 실행하면, 같은 participant_no의
 *     행끼리 배경색이 번갈아 표시돼 한 참가자의 이벤트를 눈으로 따라가기
 *     쉬워진다(이후 새로 쌓이는 행에도 자동 적용).
 *   - 같은 메뉴의 "요약표 새로 만들기"를 실행하면 Events를 "참가자 ×
 *     실험 × 과제 × 화면" 단위로 집계한 Summary 탭을 (다시) 만든다 — 완료
 *     시간·정오답·오답 횟수 등 분석에 바로 쓰는 값만 한 줄에 모아 둔다.
 *     새 이벤트가 쌓인 뒤에는 메뉴에서 다시 실행해 갱신한다.
 *
 * 설문 결과 별도 탭(2026-12-13):
 *   - 설문 제출 이벤트(intake_survey_done/screen_survey_done/
 *     comparison_survey_done/final_survey_done)는 지금까지처럼 Events에도
 *     그대로 한 줄 쌓이지만(detail_json 안에 답변 전체가 JSON으로 뭉쳐
 *     있음), 그와 별도로 **문항 하나당 한 줄**로 풀어 "Surveys" 탭에도
 *     같이 적재한다 — detail_json을 열지 않고도 시트에서 바로 필터링·
 *     피벗할 수 있게 하기 위해서다. 실험마다 문항 구성이 다 달라 "문항
 *     마다 열 하나"로 만들면 실험이 늘 때마다 표가 깨지므로, 대신
 *     participant_no/experiment/survey_type/question_id/answer를 각각
 *     열로 둔 세로로 긴(long) 표로 쌓는다. "Surveys" 탭은 시트에 없으면
 *     헤더와 함께 **자동으로 만들어지므로** 미리 준비해 둘 필요 없다.
 */

/**
 * 시트를 열 때 "실험 로그" 메뉴를 띄운다 — 참가자별 줄무늬 서식과 요약표를
 * 코드를 건드리지 않고 메뉴 클릭만으로 만들 수 있게 한다.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("실험 로그")
    .addItem("참가자별 줄무늬 서식 적용", "applyParticipantBanding")
    .addItem("요약표 새로 만들기", "buildSummary")
    .addToUi();
}

/**
 * Events 탭에서 같은 참가자(participant_no)의 행끼리 배경색이 번갈아
 * 보이도록 조건부 서식을 건다 — 시간순으로 참가자 이벤트가 뒤섞여도
 * 한 참가자의 줄을 눈으로 따라가기 쉬워진다. 한 번만 실행하면 되고,
 * 이후 새로 쌓이는 행에도 같은 규칙이 자동으로 적용된다.
 */
function applyParticipantBanding() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Events");
  if (!sheet) return;
  sheet.setFrozenRows(1);
  var lastCol = Math.max(sheet.getLastColumn(), 14);
  // 지금 쌓인 데이터보다 넉넉히 큰 범위에 규칙을 걸어서, 이후 추가되는
  // 행에도 재설정 없이 같은 서식이 그대로 적용되게 한다.
  var range = sheet.getRange(2, 1, 20000, lastCol);
  sheet.clearConditionalFormatRules();
  var rule = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied("=ISEVEN($B2)")
    .setBackground("#f3f0fb")
    .setRanges([range])
    .build();
  sheet.setConditionalFormatRules([rule]);
}

/**
 * Events의 날것 이벤트 로그를 "참가자 × 실험 × 화면(version_order)" 한
 * 줄짜리 요약표로 다시 만든다 — 완료 시간(task_time_ms)·정오답(outcome)·
 * 오답 횟수·막힌 클릭 횟수처럼 분석에 바로 쓰는 값만 모아서, Events를
 * 한 줄씩 뒤지지 않고 참가자별/실험별 결과를 한눈에 보게 한다. 설문
 * 응답처럼 문항마다 달라지는 내용은 여기 담지 않고 Events의 detail_json에
 * 그대로 남아 있다 — 필요하면 그쪽을 펼쳐서 본다.
 * 실행할 때마다 Summary 탭을 완전히 새로 그리므로, 새 이벤트가 쌓인
 * 뒤에는 메뉴에서 다시 실행해 최신 상태로 갱신한다.
 */
function buildSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var events = ss.getSheetByName("Events");
  if (!events || events.getLastRow() < 2) return;

  var data = events.getDataRange().getValues();
  var header = data[0];
  var idx = {};
  header.forEach(function (name, i) {
    idx[name] = i;
  });

  var records = {};
  var order = [];
  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    var participantNo = row[idx["participant_no"]];
    var experiment = row[idx["experiment"]];
    var versionOrder = row[idx["version_order"]];
    // 실험 3처럼 한 실험 안에 과제(T1/T2)가 둘 이상이면 version_order만으로는
    // "화면 1/화면 2"가 어느 과제 소속인지 구분이 안 돼, 서로 다른 과제의
    // 행이 한 줄로 합쳐지는 문제가 있었다(2026-12 수정) — task_id도 키에
    // 포함해 과제별로 반드시 따로 집계한다.
    var taskId = row[idx["task_id"]];
    // intake/최종 설문처럼 특정 실험·화면에 속하지 않는 행은 요약 대상이 아니다.
    if (participantNo === "" || !experiment || versionOrder === "") continue;

    var key = participantNo + "|" + experiment + "|" + taskId + "|" + versionOrder;
    if (!records[key]) {
      records[key] = {
        participantNo: participantNo,
        group: row[idx["group"]],
        experiment: experiment,
        taskId: taskId,
        version: row[idx["version"]],
        versionOrder: versionOrder,
        dataset: row[idx["dataset"]],
        outcome: "",
        taskTimeMs: "",
        elapsedMs: 0,
        wrongAttempts: 0,
        blockedClicks: 0,
      };
      order.push(key);
    }
    var rec = records[key];

    var tMs = Number(row[idx["t_ms"]]) || 0;
    if (tMs > rec.elapsedMs) rec.elapsedMs = tMs;

    var eventName = row[idx["event"]];
    var outcome = idx["outcome"] !== undefined ? row[idx["outcome"]] : "";
    if (outcome === "correct" || eventName === "submit_correct") {
      rec.outcome = "correct";
      var ttm = idx["task_time_ms"] !== undefined ? row[idx["task_time_ms"]] : "";
      if (ttm !== "") rec.taskTimeMs = ttm;
    } else if (outcome === "wrong" || eventName === "submit_wrong" || eventName === "wrong_submit") {
      rec.wrongAttempts += 1;
      if (!rec.outcome) rec.outcome = "wrong";
    }
    if (eventName === "blocked_click") rec.blockedClicks += 1;
  }

  order.sort(function (a, b) {
    var ra = records[a];
    var rb = records[b];
    if (ra.participantNo !== rb.participantNo) return ra.participantNo - rb.participantNo;
    if (ra.experiment !== rb.experiment) return ra.experiment < rb.experiment ? -1 : 1;
    if (ra.taskId !== rb.taskId) return ra.taskId < rb.taskId ? -1 : 1;
    return ra.versionOrder - rb.versionOrder;
  });

  var out = [
    [
      "participant_no",
      "group",
      "experiment",
      "task_id",
      "version",
      "version_order",
      "dataset",
      "outcome",
      "task_time_ms",
      "elapsed_total_ms",
      "wrong_attempts",
      "blocked_clicks",
    ],
  ];
  order.forEach(function (key) {
    var rec = records[key];
    out.push([
      rec.participantNo,
      rec.group,
      rec.experiment,
      rec.taskId,
      rec.version,
      rec.versionOrder,
      rec.dataset,
      rec.outcome,
      rec.taskTimeMs,
      rec.elapsedMs,
      rec.wrongAttempts,
      rec.blockedClicks,
    ]);
  });

  var summary = ss.getSheetByName("Summary");
  if (!summary) summary = ss.insertSheet("Summary");
  summary.clearContents();
  summary.getRange(1, 1, out.length, out[0].length).setValues(out);
  summary.setFrozenRows(1);
  summary.getRange(1, 1, 1, out[0].length).setFontWeight("bold");
  summary.autoResizeColumns(1, out[0].length);
}

// Events 행의 각 칸 위치(0부터) — /api/log의 toRow()가 만드는 순서와
// 반드시 같아야 한다: ts, participant_no, group, experiment, version,
// version_order, dataset, task_id, event, t_ms, viewport, detail_json,
// outcome, task_time_ms.
var EVENTS_COL = {
  TS: 0,
  PARTICIPANT_NO: 1,
  GROUP: 2,
  EXPERIMENT: 3,
  VERSION: 4,
  VERSION_ORDER: 5,
  DATASET: 6,
  TASK_ID: 7,
  EVENT: 8,
  DETAIL_JSON: 11,
};

var SURVEY_TYPE_BY_EVENT = {
  intake_survey_done: "intake",
  screen_survey_done: "screen",
  comparison_survey_done: "comparison",
  final_survey_done: "final",
};

/**
 * Events에 막 추가된 행들 중 설문 제출 이벤트만 골라, 그 detail_json의
 * answers 객체를 문항 하나당 한 줄로 풀어 "Surveys" 탭에 쌓는다(없으면
 * 헤더와 함께 자동 생성). Events 자체는 그대로 두고 이건 보조 적재일
 * 뿐이라, 여기서 뭔가 실패해도 Events 적재 결과에는 영향 주지 않는다.
 */
function appendSurveyRows(ss, eventRows) {
  var surveyRows = [];
  eventRows.forEach(function (row) {
    var surveyType = SURVEY_TYPE_BY_EVENT[row[EVENTS_COL.EVENT]];
    if (!surveyType) return;
    var detail;
    try {
      detail = JSON.parse(row[EVENTS_COL.DETAIL_JSON] || "{}");
    } catch (err) {
      return;
    }
    var answers = detail.answers || {};
    Object.keys(answers).forEach(function (questionId) {
      var value = answers[questionId];
      var answerText = typeof value === "string" ? value : JSON.stringify(value);
      surveyRows.push([
        row[EVENTS_COL.TS],
        row[EVENTS_COL.PARTICIPANT_NO],
        row[EVENTS_COL.GROUP],
        row[EVENTS_COL.EXPERIMENT],
        row[EVENTS_COL.TASK_ID],
        row[EVENTS_COL.VERSION],
        row[EVENTS_COL.VERSION_ORDER],
        row[EVENTS_COL.DATASET],
        surveyType,
        questionId,
        answerText,
      ]);
    });
  });
  if (!surveyRows.length) return;
  var sheet = ss.getSheetByName("Surveys");
  if (!sheet) {
    sheet = ss.insertSheet("Surveys");
    sheet.appendRow([
      "ts",
      "participant_no",
      "group",
      "experiment",
      "task_id",
      "version",
      "version_order",
      "dataset",
      "survey_type",
      "question_id",
      "answer",
    ]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 11).setFontWeight("bold");
  }
  surveyRows.forEach(function (r) {
    sheet.appendRow(r);
  });
}

function doPost(e) {
  var body = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  if (body.type === "participant") {
    // 참가자 번호는 동시 접속 시 경쟁 상태가 생길 수 있으므로, 시트 전체에
    // 걸리는 락을 잡고 "읽기 → 다음 번호 계산 → 한 행 추가"를 한 번에 한다.
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      var sheet = ss.getSheetByName("Participants");
      // 헤더가 1행이므로, 지금까지 쌓인 데이터 행 수 + 1이 곧 getLastRow()다.
      var participantNo = sheet.getLastRow();
      var group = participantNo % 2 === 1 ? "1" : "2";
      sheet.appendRow([participantNo, group, new Date().toISOString()]);
      return respond({ participantNo: participantNo, group: group });
    } finally {
      lock.releaseLock();
    }
  }

  if (body.type === "append") {
    var sheet = ss.getSheetByName(body.sheet);
    if (!sheet) return respond({ error: "unknown_sheet" });
    var rows = body.rows || [];
    rows.forEach(function (row) {
      sheet.appendRow(row);
    });
    if (body.sheet === "Events") {
      try {
        appendSurveyRows(ss, rows);
      } catch (err) {
        // Surveys 탭 적재가 실패해도 Events 적재 자체는 이미 끝났으니
        // 참가자에게 보이는 응답에는 영향을 주지 않는다.
      }
    }
    return respond({ ok: true, written: rows.length });
  }

  // 참가자 정보 설문(연락처)은 /api/participant로 참가자 번호를 받은 뒤에야
  // 입력되므로, Participants 탭에 이미 추가된 그 행을 참가자 번호로 찾아서
  // "contact" 열(D열)에 덧써 넣는다. D열(헤더 "contact")은 시트에 미리
  // 추가해 둬야 한다.
  if (body.type === "update_contact") {
    var lock2 = LockService.getScriptLock();
    lock2.waitLock(30000);
    try {
      var participants = ss.getSheetByName("Participants");
      if (!participants) return respond({ error: "unknown_sheet" });
      var lastRow = participants.getLastRow();
      for (var r2 = 2; r2 <= lastRow; r2++) {
        if (participants.getRange(r2, 1).getValue() === body.participantNo) {
          participants.getRange(r2, 4).setValue(body.contact || "");
          return respond({ ok: true });
        }
      }
      return respond({ error: "participant_not_found" });
    } finally {
      lock2.releaseLock();
    }
  }

  // 완료자 플래그(2026-12): 마무리 설문까지 전부 끝내고 session_complete가
  // 찍히는 순간 호출된다. Participants 탭에서 참가자 번호로 그 행을 찾아
  // "completed_at" 열(E열)에 완료 시각을 적어 넣는다 — 참가자 행은
  // 첫 화면에 들어오기만 해도 바로 생기므로, 이 열이 비어 있으면 "이탈",
  // 채워져 있으면 "끝까지 완료"로 구분할 수 있다. E열(헤더
  // "completed_at")은 시트에 미리 추가해 둬야 한다.
  if (body.type === "mark_complete") {
    var lock3 = LockService.getScriptLock();
    lock3.waitLock(30000);
    try {
      var participants2 = ss.getSheetByName("Participants");
      if (!participants2) return respond({ error: "unknown_sheet" });
      var lastRow2 = participants2.getLastRow();
      for (var r3 = 2; r3 <= lastRow2; r3++) {
        if (participants2.getRange(r3, 1).getValue() === body.participantNo) {
          participants2.getRange(r3, 5).setValue(new Date().toISOString());
          return respond({ ok: true });
        }
      }
      return respond({ error: "participant_not_found" });
    } finally {
      lock3.releaseLock();
    }
  }

  return respond({ error: "unknown_type" });
}

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
