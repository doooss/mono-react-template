// 이 앱이 dataLayer 로 보내는 이벤트 — track() 은 여기 선언한 이벤트만 받는다.
// GTM 에서는 같은 이름의 Custom Event 트리거로 받는다 (docs/specs/flows/tracking.md).
declare module '@repo/tracking' {
  interface TrackEvents {
    primary_action: { screen: 'home' };
  }
}

export {};
