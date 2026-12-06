/**
 * 가입 약관·개인정보 문안 (legal/consent-draft.md 기준, 개발·발표용 초안).
 * 법률 검토 완료본이 아니며, 운영자·연락처·위탁업체 등 확정되지 않은 정보는 기입하지 않는다.
 * 문안을 바꾸면 LEGAL_VERSION을 올려 동의 기록과 구분한다.
 */
export const LEGAL_VERSION = "draft-2026-12-06";

export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

export type LegalDoc = { id: string; title: string; blocks: LegalBlock[] };

export const draftNotice = "개발·발표용 초안입니다. 법률 검토 전 문안이며, 운영자 정보와 실제 위탁 관계는 서비스 공개 전에 확정해 기재합니다.";

export const termsDoc: LegalDoc = {
  id: "terms",
  title: "서비스 이용약관",
  blocks: [
    { type: "p", text: "1. 인터뷰핏은 승무원 면접 연습, 답변 분석 및 학습 기록 관리 서비스를 제공합니다. 운영자 정보와 문의처는 서비스 공개 전에 확정해 기재합니다." },
    { type: "p", text: "2. 회원은 본인이 사용할 계정을 등록하고 계정 보안을 유지해야 합니다. 다른 사람의 계정이나 개인정보를 무단 사용하거나 서비스를 방해해서는 안 됩니다." },
    {
      type: "p",
      text: "3. 회원은 본인의 답변 및 경험을 입력할 수 있습니다. 타인의 식별정보, 민감정보, 비공개 면접 자료 등 권한 없는 정보를 입력하지 않아야 합니다. 입력 데이터는 서비스 제공 범위에서 처리합니다. 모델 학습이나 홍보 공개에 사용하는 것은 별도의 적법한 근거와 고지가 필요합니다.",
    },
    { type: "p", text: "4. AI 분석은 연습을 위한 참고 정보이며 오류가 있을 수 있습니다. 실제 채용 평가, 항공사의 공식 심사, 합격을 보장하지 않습니다. 제공 예정 기능은 실제로 제공되지 않을 수 있습니다." },
    {
      type: "p",
      text: "5. 회원은 설정에서 계정 삭제를 요청할 수 있습니다. 법령에 따라 보관할 의무가 있는 자료를 제외하고 관련 정보를 삭제합니다. 유료 서비스의 결제·청약철회·환불 조건은 실제 판매 전 별도로 안내하고 관계 법령을 준수합니다. 개발 발표 환경에서는 실제 결제를 하지 않습니다.",
    },
    { type: "p", text: "6. 서비스 변경 및 중단, 약관 변경 시 관련 법령에 따라 필요한 내용을 안내합니다. 소비자의 법적 권리를 제한하지 않습니다." },
  ],
};

export const privacyCollectionDoc: LegalDoc = {
  id: "privacy_collection",
  title: "개인정보 수집 및 이용 동의",
  blocks: [
    {
      type: "table",
      head: ["목적", "수집 항목", "보유 및 이용 기간"],
      rows: [["회원 식별, 인증, 계정 관리", "이메일, 아이디, 비밀번호(안전한 해시로 저장)", "회원 탈퇴 또는 동의 철회 시까지. 법령상 보관 의무가 있으면 해당 기간 별도 보관"]],
    },
    { type: "p", text: "동의를 거부할 수 있습니다. 다만 계정 생성 및 인증에 필요한 정보이므로 거부 시 회원가입이 제한됩니다." },
    { type: "p", text: "이름, 휴대전화번호, 생년월일은 가입 시 수집하지 않습니다. 현재 이메일 발송·확인 기능이 없어 이메일 인증과 비밀번호 재설정은 제공하지 않습니다." },
    { type: "p", text: "만 14세 미만은 가입할 수 없습니다." },
  ],
};

export const consignmentDoc: LegalDoc = {
  id: "consignment",
  title: "개인정보 처리 위탁 안내",
  blocks: [
    { type: "p", text: "개인정보 처리 위탁은 가입 시 필수 동의로 받지 않습니다. 실제 위탁 계약을 확인한 뒤 수탁자와 위탁 업무를 공개하고 필요한 보호조치를 이행합니다." },
    { type: "p", text: "수탁자, 처리 업무, 이전 국가·시기·방법, 보유 기간, 문의처는 실제 서비스 구성에 맞춰 기재합니다. 제3자 제공이나 국외 이전에 별도 동의가 필요한 경우 목적별로 나누어 받습니다." },
    { type: "p", text: "음성 전사·AI 분석을 위한 외부 전송이 있는 경우, 해당 기능을 처음 사용할 때 녹음 전에 따로 안내합니다." },
  ],
};

export const marketingDoc: LegalDoc = {
  id: "marketing",
  title: "마케팅 정보 수신 동의",
  blocks: [
    {
      type: "table",
      head: ["목적", "항목", "채널", "보유 및 이용 기간"],
      rows: [["이벤트, 신규 기능 및 혜택 안내", "이메일", "이메일", "동의 철회 또는 회원 탈퇴 시까지"]],
    },
    { type: "p", text: "동의를 거부해도 가입 및 기본 서비스 이용에 불이익이 없습니다. 설정에서 언제든 철회할 수 있습니다." },
    { type: "p", text: "현재 발송 시스템이 없어 동의하더라도 실제로 메일을 보내지 않습니다. 발송을 시작하기 전에 관련 법령을 검토하고 수신 거부 기능을 함께 제공합니다." },
  ],
};

export const voiceProcessingDoc: LegalDoc = {
  id: "voice_processing",
  title: "음성 녹음·분석 동의 (면접 기능 첫 사용 시)",
  blocks: [
    { type: "p", text: "목적: 녹음 및 전사, AI 연습 평가, 기록 조회" },
    { type: "p", text: "항목: 제출한 음성, 전사문, 답변 시간, 피드백, 선택한 경험 카드 및 목표 항공사" },
    { type: "p", text: "보관: 전사 및 학습 리포트는 개별 삭제 또는 탈퇴 시까지. 원본 음성의 자동 삭제 기간은 구현 후 고지합니다." },
    { type: "p", text: "거부할 수 있으며, 거부 시 음성 답변은 제한되지만 텍스트 연습과 계정 이용은 가능합니다." },
  ],
};

export type SignupConsentRow = {
  key: "terms" | "privacy_collection" | "consignment" | "marketing";
  label: string;
  kind: "required" | "optional" | "notice";
  doc: LegalDoc;
};

/** 회원가입 2단계 행. 위탁 안내는 체크 항목이 아니라 열람용 안내 */
export const signupConsentRows: SignupConsentRow[] = [
  { key: "terms", label: "서비스 이용약관 동의", kind: "required", doc: termsDoc },
  { key: "privacy_collection", label: "개인정보 수집 및 이용 동의", kind: "required", doc: privacyCollectionDoc },
  { key: "consignment", label: "개인정보 처리 위탁 안내", kind: "notice", doc: consignmentDoc },
  { key: "marketing", label: "마케팅 정보 수신 동의", kind: "optional", doc: marketingDoc },
];

/** 개인정보처리방침 공개 페이지 */
export const privacyPolicySections: LegalDoc[] = [
  privacyCollectionDoc,
  voiceProcessingDoc,
  marketingDoc,
  consignmentDoc,
  {
    id: "rights",
    title: "정보주체의 권리와 삭제",
    blocks: [
      { type: "p", text: "설정에서 연습 데이터 전체 삭제와 회원 탈퇴를 할 수 있습니다. 탈퇴하면 계정, 로그인 세션, 동의 기록, 연습 기록이 함께 삭제됩니다." },
      { type: "p", text: "선택 동의(마케팅, 음성 처리)는 설정에서 언제든 철회할 수 있습니다." },
      { type: "p", text: "로그인 유지를 위해 세션 쿠키를 사용합니다. 쿠키에는 무작위 토큰만 담기며 비밀번호는 담기지 않습니다." },
    ],
  },
];
