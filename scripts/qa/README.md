# 실사용 시나리오 테스트 (로컬 데모 모드)

1. `npm run build && npx next start -p 3100` (Supabase 환경변수 없이 → 데모 모드)
2. `node scripts/qa/scenarios.mjs <결과폴더>`

데모 모드 전용 `/api/demo/clock`으로 서버 시계를 옮겨 하루(07:50~19:55)와 다음 날을 돌립니다.
결과는 `<결과폴더>/qa_result.txt` (PASS/FAIL 한 줄씩)와 화면 캡처입니다.
글꼴 경로가 다르면 `FONT_DIR`로 지정합니다(없어도 테스트는 됩니다).
