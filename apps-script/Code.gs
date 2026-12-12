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
 * 그 뒤로는 /api/participant, /api/log 라우트가 이 웹앱 URL에 POST만 보내면
 * 된다 — JSON 키, 서비스 계정, GCP 프로젝트, 결제 계정 전부 필요 없다.
 */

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
    return respond({ ok: true, written: rows.length });
  }

  return respond({ error: "unknown_type" });
}

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
