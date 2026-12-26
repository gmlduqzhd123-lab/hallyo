<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 화면 디자인과 글꼴

- 별도 요청이 없으면 기존 화면의 디자인과 메이플스토리 Bold(`MaplestoryB`) 글꼴을 유지하세요.
- 신규 화면, 표, 입력창, 팝업과 인쇄 화면에도 `src/app/globals.css`의 `--global-font`를 사용하세요. 컴포넌트에서 다른 글꼴을 지정하지 마세요.
- UI를 변경하면 모바일과 PC에서 글꼴 파일 로드, 한글과 기록 숫자의 표시, 줄바꿈과 잘림 여부를 확인하세요.
