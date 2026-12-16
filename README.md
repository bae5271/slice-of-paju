# Slice of Paju 웹 (1단계: 행사·공연)

파주의 공연, 전시, 축제, 교육 프로그램을 매일 자동으로 모아 보여 주는 사이트입니다. 주말 블로그 초안도 함께 만듭니다.

## 매일 자동으로 하는 일

1. **수집** `npm run collect`: 아래 출처에서 행사를 모아 `src/data/events.json`에 저장합니다. 끝난 행사는 빼고, 여러 출처에 겹친 행사는 하나로 합칩니다.
2. **블로그 초안** `npm run draft`: `drafts/YYYY-MM-DD-weekend.txt`에 「이번 주말 파주 뭐 하지」 초안을 만듭니다.
3. **사이트 빌드** `npm run build`: `dist/`에 정적 사이트를 만듭니다.

GitHub에 올리면 `.github/workflows/daily.yml`이 매일 오전 7시(한국 시간)에 수집하고, 9시에 GitHub Pages에 배포합니다.

블로그 초안은 공개 저장소에 올리지 않습니다. 네이버에 올릴 글이 먼저 검색에 잡혀 중복 문서로 판단되지 않도록 하기 위해서입니다. 초안은 저장소의 Actions 탭에서 그날 실행을 누르고, 아래쪽 Artifacts의 `blog-draft`를 내려받으면 됩니다. 내 컴퓨터에서 `npm run draft`를 실행해도 만들 수 있습니다.

## 출처

| 출처 | 내용 | 필요한 것 |
|---|---|---|
| 파주문화재단 pajucf.or.kr | 문화사업, 공연, 전시, 축제 목록 | 없음 (바로 동작) |
| 파주시 문화관광포털 「이달의 문화행사」 | 파주시가 모으는 공연·전시·축제·체험 | 없음 |
| 파주시도서관 18곳 | 도서관별 프로그램 목록 | 없음 |
| 출판도시문화재단 | 진행 중인 행사 | 없음 |
| KOPIS 공연예술통합전산망 | 파주시 공연 | 무료 인증키 `KOPIS_API_KEY` |
| 한국관광공사 TourAPI | 경기도 행사·축제 중 주소가 파주인 것 | 무료 인증키 `TOURAPI_KEY` |

인증키가 없는 출처는 건너뛰고, 한 출처가 실패하면 그 출처는 지난번 데이터를 유지합니다.

### 새 소식 `npm run collect:news` → `src/data/news.json`

파주시 문화관광포털 새소식(관광 분류), 헤이리예술마을 공지사항, 파주시도서관 18곳 공지사항을 모읍니다. 채용·입찰·위탁 같은 행정 공지는 뺍니다. 게시일이 60일 지난 글은 내립니다.

방문할 기관 목록은 `data/agencies.json`에 있습니다(보기 쉬운 표: `design/agencies.md`). 기관은 이 파일만 고치면 추가·삭제됩니다.

- `boards`: 게시판 목록 주소와 글 링크 규칙 → 공통 수집기 `scripts/news/generic.mjs`
- `api`: 화면을 스크립트로 그리는 사이트의 데이터 주소 → `scripts/news/api.mjs`
- `type: "library"`: 도서관 프로그램·공지 → `scripts/sources/library.mjs`
- 경기관광공사 축제 중 파주 것은 행사로 들어갑니다 → `scripts/sources/ggtour.mjs`

### 실행 시간

- 한국 시간 **오전 7시**: 행사·새 소식 수집, 블로그 초안, 데이터 저장
- 한국 시간 **오전 9시**: 사이트 빌드·배포
- GitHub 예약 실행은 몇 분~수십 분 늦어질 수 있습니다.

### 인증키 받기

- **KOPIS**: kopis.or.kr > 고객지원 > Open API에서 회원가입 후 키를 신청합니다.
- **TourAPI**: data.go.kr에서 「한국관광공사_국문 관광정보 서비스_GW」를 활용 신청합니다. 일반 인증키(Decoding) 값을 씁니다.
- 내 컴퓨터에서 쓸 때는 `.env.example`을 `.env`로 복사해 키를 넣습니다.
- GitHub에서는 저장소 Settings > Secrets and variables > Actions에 같은 이름으로 넣습니다.

KOPIS 파주시 구군 코드는 `4148`로 넣어 두었습니다. 키를 넣은 뒤 결과가 0건이면 `scripts/sources/kopis.mjs`의 `GUGUN` 값을 확인해야 합니다.

## 행사 숨기기·추천 표시

`src/data/overrides.json`에 행사 id(`events.json`의 `id`)를 키로 적습니다.

```json
{
  "pajucf-02_1-559": { "pick": true, "comment": "송년 분위기 내기 좋은 공연" },
  "pajucf-01-8": { "hidden": true }
}
```

`pick`을 넣으면 카드에 「퀄키파이 추천」 표시와 코멘트가 붙습니다.

## 내 컴퓨터에서 보기

```powershell
npm install
npm run update
npm run dev
```

## 다음 단계

- 2단계: 공원(도시공원 표준데이터), 도서관(도서관 표준데이터 + 파주시 도서관 행사)
- 3단계: 퀄키파이 추천(카페·숙소·맛집), 1박 2일 코스, 블로그 글 연결
- 출판도시, 헤이리, 파주시청 문화행사 수집기 추가
