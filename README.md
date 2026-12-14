# 모임 정산 공유 링크 도구 — 짧은 URL 버전

이 버전은 영수증과 정산 내용을 URL에 직접 넣지 않습니다. Cloudflare Worker + KV에 저장하고, URL에는 짧은 공유 ID만 넣습니다.

## 링크 동작
- 친구용 링크: `https://ko9ma7.github.io/receipt/?id=공유ID`
- 작성자 전용 수정 링크: `https://ko9ma7.github.io/receipt/?edit=공유ID&key=비밀키`
- 친구용 링크는 같은 주소를 계속 사용합니다. 작성자가 수정 링크로 접속해 SEND를 누르면 기존 친구용 링크에도 최신 내용이 반영됩니다.
- 수정 링크의 `key`는 편집 권한이 있는 비밀키입니다. 친구에게 보내지 말고 따로 보관하세요.
- 기존 긴 `#share=...` 링크를 새 작성 화면으로 불러올 수 있습니다. 새 버전을 배포한 뒤 기존 긴 링크를 열고 SEND를 누르면 짧은 링크로 변환됩니다.

## 1회 설정: Cloudflare KV 만들기
1. Cloudflare 대시보드에 로그인합니다.
2. Workers & Pages의 KV 메뉴에서 namespace를 만듭니다. 이름 예: `RECEIPT_SHARES`.
3. Workers & Pages에서 새 Worker를 만들고 이름을 예: `receipt-share-api`로 지정합니다.
4. 이 폴더의 `worker.js` 내용을 Worker 코드 편집기에 붙여넣고 Deploy 합니다.
5. Worker 설정의 Bindings에서 KV Namespace를 추가합니다.
   - Variable name: `SHARES`
   - KV namespace: 위에서 만든 `RECEIPT_SHARES`
6. Worker를 다시 Deploy 합니다.
7. Worker의 `workers.dev` 주소를 복사합니다. 예: `https://receipt-share-api.<계정>.workers.dev`

## 1회 설정: 작성 페이지 연결
1. `index.html`을 텍스트 편집기로 엽니다.
2. 상단 스크립트에서 아래 줄을 찾습니다.
   `const API_BASE = "https://YOUR-CLOUDFLARE-WORKER.workers.dev";`
3. 따옴표 안을 실제 Worker 주소로 바꿉니다. 주소 끝에 `/`는 붙이지 않습니다.
4. `index.html`과 `assets` 폴더를 기존 GitHub 저장소 `ko9ma7/receipt`의 최상위에 업로드합니다.
5. GitHub Pages 주소 `https://ko9ma7.github.io/receipt/`로 접속합니다.

## 사용
1. 정산 제목, 날짜, 참석자, 영수증별 금액과 참석자를 수정합니다.
2. SEND를 누릅니다.
3. 친구에게 보낼 공유 URL을 복사해 전송합니다.
4. 작성자 전용 수정 URL은 본인만 보관합니다.
5. 나중에 내용을 바꾸려면 수정 URL로 접속해 수정하고 SEND를 누릅니다. 처음 보낸 친구용 링크는 바뀌지 않고 내용만 갱신됩니다.

## 보안 및 제한
- 친구용 공유 URL을 아는 사람은 정산 내용과 영수증을 볼 수 있습니다. 계좌번호 등 민감한 정보는 공유해도 되는 범위만 입력하세요.
- 작성자 전용 수정 URL에는 비밀 편집 키가 포함됩니다. 이 URL을 받은 사람은 정산 내용을 수정할 수 있으므로 절대 공개하지 마세요.
- 데이터는 Cloudflare KV에 저장됩니다. 이 프로젝트에는 로그인·사용자별 권한·삭제 화면·자동 만료 기능은 포함하지 않았습니다.
- 브라우저에서 사진을 JPEG로 축소해 저장하고, 한 번의 저장 요청은 4MB 이하로 제한합니다.
- 기존 긴 URL에 들어 있는 내용은 예전 방식으로 계속 읽을 수 있지만, 새로 저장할 때는 짧은 URL 방식이 사용됩니다.

## 기본 영수증
- 1차 익선 192,500원 / 기본 참석 4명
- 2차 만사형통 92,000원 / 기본 참석 5명
- 3차 컨추리치킨 67,000원 / 기본 참석 5명
- 국민은행 계좌 앞부분 273-21-0380-
