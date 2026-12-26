# scripts

앱 빌드·배포와는 관계없는 **일회성 Node 스크립트** 모음입니다. 기록 보존용으로 남겨 두었습니다.

| 폴더 | 내용 |
|---|---|
| `content/` | `raw_*.txt` 원문을 `src/data/`의 에세이·편지·퀴즈 파일로 바꾸는 스크립트 |
| `data-import/` | 영상 목록 SQL 생성, 전국 랭킹 CSV 업로드, 기사 이미지 업로드 스크립트 |

- 실행 예: `node scripts/content/parse_essays.js`
- `data-import/`의 일부 스크립트는 작성자 PC의 파일 경로와 `.env.local`을 사용합니다. 다시 쓰려면 경로를 먼저 고치세요.
- DB에 데이터를 넣는 스크립트는 **운영 DB를 직접 바꿉니다.** 실행 전에 꼭 확인하세요.

## 수상 명세 재생성

`data-import/swim_awards.py`는 2026.12.22 판 「나명심 코치 지도 및 수상 실적」을 읽습니다. Python 3.9 이상과 Poppler의 `pdftotext`가 필요합니다. 아래 경로는 예시입니다.

```sh
python3 scripts/data-import/swim_awards.py /secure/source.pdf /secure/awards
```

- 공개 가능한 대회·종목별 합계만 `src/data/awards.json`에 저장합니다. 비회원용 통계, 홈, PDF 및 엑셀은 이 파일을 사용합니다.
- 실명, 부문, 참가 선수, 경기일, 1/100초 단위 결승 기록과 원문 쪽수는 저장소 밖에 생성한 `awards.json`과 `import-awards.sql`에만 들어 있습니다. 이 파일과 원본은 비공개로 관리합니다.
- 로컬 개발에서만 `.env.development.local`에 `AWARDS_PRIVATE_FILE=/secure/awards/awards.json`을 지정할 수 있습니다. 서버가 Supabase에서 승인 상태와 역할을 확인한 뒤 파일을 읽습니다.
- 운영 DB에는 기존 `is_admin_or_coach()`가 승인 상태와 역할을 검사하는지 확인한 뒤 권한 있는 관리자가 Supabase SQL Editor에서 비공개 `import-awards.sql`을 실행합니다. 테이블 정의와 읽기 정책은 `supabase/manual/2026-12-22_swim_awards.sql`과 같습니다. 전체 파일에는 이 정의가 포함됩니다. 같은 코드와 내용은 건너뛰며, 470건과 다르거나 충돌이 생기면 트랜잭션이 취소됩니다.
- 배포 환경은 DB에서만 읽습니다. 학생·학부모 계정에 대한 본인 확인 연결이 없어 명세 조회는 승인된 지도자·관리자·개발자에게만 허용합니다. 이름이 일치하는 명세를 후보로만 표시하고 공식 기록이나 선수 명단은 수정하지 않습니다.
- 2019~2020년은 미수록입니다. 추가 판본을 가져올 때는 추출기, 본선·지역 구분, 건수 검증, API와 테스트의 기준을 함께 갱신합니다.

## 보도 기사 모음

44쪽 자료에서 발행일·매체·주소·주제 번호를 읽어 공용 기사 목록을 다시 만들 때 사용합니다. Python 3, PyMuPDF, Poppler의 `pdftotext`가 필요합니다.

```sh
python3 scripts/data-import/swim_press.py /secure/press.pdf
npm test
```

- 2026.12.22 판은 55개 주제, 기사 292건입니다. 기사 모음 4~10쪽 보도자료 7건도 이 합계에 포함됩니다. 원문 전체와 사진은 저장하지 않습니다. 실명 등이 들어간 일부 제목은 주제로 요약했습니다.
- 변환기는 검토한 PDF 판본과 제목·QR의 대상 주소가 맞는지 확인합니다. 다른 판본은 기사 번호·주제 구분·실명 포함 제목을 검토한 뒤 변환기, `src/data/press-topics.ts`, `src/lib/press-meets.ts`와 테스트를 함께 갱신합니다. 외부 링크의 접속 여부는 확인하지 않습니다.
- 보도 통계는 `src/data/press-sources.json`만 집계합니다. 기존 Supabase의 `news_articles`는 등록 기사에서 조회·편집합니다. 주소 표기 차이와 도메인 변경 후보를 구분하고 새 발행일은 원문을 대조한 뒤 편집 화면에서 선택해 저장합니다. PDF를 다시 읽어도 DB는 변경되지 않습니다.
- 대회 연도·회차·명칭이 일치할 때 관련 기사를 표시합니다. 대회 결과와 선발전은 구분하며 보도 건수나 기사에 등장한 기록은 수상·경기 명세에 자동으로 추가하지 않습니다.
