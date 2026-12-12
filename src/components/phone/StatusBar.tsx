/**
 * 예전엔 iOS 스타일 상태 바(시계·신호·와이파이·배터리)를 그렸지만, 실제
 * 기기 자체의 상태 바와 겹쳐 혼란을 줘서 더 이상 아무것도 그리지 않는다.
 * 호출부(모든 메인 플로우·실험 화면의 헤더)는 그대로 두고 여기서만 끈다.
 */
export default function StatusBar(_props: { time?: string; dark?: boolean }) {
  return null;
}
