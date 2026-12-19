# 사회복지법인 논산애육원 공식 홈페이지

충청남도 논산시 아동양육시설 **사회복지법인 논산애육원**의 공식 홈페이지 저장소입니다.

- 운영 주소: <https://논산애육원.kr> (퓨니코드: <https://xn--s80b910a4pdctbtl.kr/>)
- 구성: **GitHub Pages**(정적 HTML/CSS/JS) + **Supabase**(게시글·신청 저장, 관리자 인증, 첨부파일 스토리지)
- 배포: GitHub Pages `main` 브랜치 루트(`/`)에서 빌드 없이 그대로 서빙됩니다. `main`에 push되면 자동 반영됩니다.

> ⚠️ 비밀키(서비스 롤 키 등)는 이 저장소와 프론트엔드 코드에 절대 넣지 않습니다. Supabase 서비스 롤 키는 Edge Function의 환경 변수로만 설정합니다.

---

## 주요 파일 구조

| 파일 | 설명 |
| --- | --- |
| `index.html` | 사이트 진입 HTML. 헤더/푸터, 관리자 로그인 패널, 챗봇 위젯, Open Graph·Twitter 메타태그, 파비콘(`논산애육원_로고.png`), 스크립트 로드 |
| `style.css` | 전체 스타일(라이트/다크 모드, 반응형, 인쇄·접근성 보조 스타일) |
| `script.js` | 메뉴 구성(`MENU`), 공통 유틸(`E`, `shell`), 기본 페이지(`V`: 홈·원장님 말씀·시설소개·프로그램·급식·갤러리·후원안내), 기본 라우팅. `script-extra.js`가 없을 때도 단독으로 동작하는 기본 버전 |
| `script-extra.js` | Supabase 연동 게시판·관리자 기능의 본체. 게시글 목록/작성/수정/삭제, 갤러리, 봉사·후원 신청, 관리자 로그인·가입, 라우팅(`route`)을 확장 덮어씀 |
| `supabase-adapter.js` | Supabase REST/Auth/Edge Function 호출 어댑터(프로젝트 URL과 공개용 publishable 키 포함 — 공개되어도 되는 anon 키) |
| `guide-chat.js` | 우측 하단 안내 챗봇(후원·봉사·오시는 길·전화번호 정해진 주제만 응답) |
| `upload-site-post.js` | Supabase Edge Function `upload-site-post` 소스. 관리자 첨부파일(PDF·이미지) 검증 후 `site-posts` 버킷에 업로드 |
| `supabase-site.sql` | 기본 스키마: `site_admins`, `is_site_admin()`, `site_posts`, RLS 정책, `site-posts` 스토리지 버킷 |
| `supabase-participation-boards.sql` | `site_posts` 게시판(`b`) 허용 목록 확장 |
| `supabase-community-posts.sql` | 방문자 글 등록 RPC `submit_community_post()` (자유·건의·질문 게시판, 한국시간 날짜 기록) |
| `supabase-applications.sql` | 봉사·후원 신청 테이블 `site_applications`, RPC `submit_site_application()`, 1년 보관 자동 삭제(`pg_cron`) |
| `supabase-admin-signup.sql` | 관리자 가입 신청 기록 트리거·`admin_signup_ready()` (`supabase-site.sql` 이후 적용) |
| `supabase-volunteer-test.sql` | 과거 테스트용 `volunteer_test_applications` 테이블(아래 "추후 개선" 참고) |
| `CNAME` | GitHub Pages 커스텀 도메인(`xn--s80b910a4pdctbtl.kr`) |
| `robots.txt`, `sitemap.xml` | 검색엔진 크롤링·사이트맵 |
| `naverf8cf5b5bdee3a299e8301a45d42d648d.html` | 네이버 서치어드바이저 사이트 소유 확인 파일 |
| `논산애육원_로고.png` | 로고 겸 파비콘·OG 이미지(원본 파일명 유지) |

### 프론트엔드 수정 시 참고

- CSS/JS를 수정하면 `index.html`의 해당 파일 쿼리스트링(`style.css?v=17`, `script.js?v=12`, `script-extra.js?v=16` 등) 숫자를 +1 해서 브라우저 캐시를 무효화합니다.
- `script.js`의 `greeting()`(원장님 말씀)·`about()`(시설소개) 문구는 기관에서 받은 자료를 바탕으로 한 초안입니다. 실제 수치·연혁·인사말은 **기관 확인 후** 갱신해 주세요.
- 메뉴·페이지 라우팅은 `location.hash`(`#home`, `#about`, `#gallery` …) 기반의 단일 페이지 구조입니다.

---

## Supabase 설정

### 1. SQL 적용 순서

새 Supabase 프로젝트의 **SQL Editor**에서 아래 순서대로 실행합니다. 각 파일은 `begin; … commit;` 트랜잭션으로 되어 있어 실패 시 전체가 롤백됩니다.

1. `supabase-volunteer-test.sql` — 테스트용 `volunteer_test_applications` 테이블 생성
   - 레거시 테스트용이지만, 아래 `supabase-site.sql`이 이 테이블을 참조(`alter table`)하므로 신규 프로젝트에서도 순서상 이 파일을 먼저 실행해야 합니다.
2. `supabase-site.sql` — `site_admins`, `is_site_admin()`, `site_posts`, RLS 정책, `site-posts` 스토리지 버킷 생성
3. `supabase-participation-boards.sql` — `site_posts`의 게시판(`b`) 허용 목록 확장
4. `supabase-community-posts.sql` — 방문자 글 등록 RPC `submit_community_post()`
5. `supabase-applications.sql` — `site_applications`, `submit_site_application()`, 1년 보관 `pg_cron` 작업 등록
   - `pg_cron` 확장이 필요하고, 신청 수집·백업 정책을 확인한 뒤 운영에 적용하세요. (이 파일의 주석대로 수집 근거와 백업 정책을 먼저 확정해야 합니다.)
6. `supabase-admin-signup.sql` — 관리자 가입 신청 트리거·`admin_signup_ready()` (`supabase-site.sql` 이후 적용)

적용 후 **Supabase → Authentication → Providers**에서 사용할 로그인 방식(이메일, GitHub, Google 등)을 켜고, 소셜 로그인의 Redirect URL에 `https://xn--s80b910a4pdctbtl.kr/`을 등록합니다.

### 2. 관리자 계정 승인

- 관리자 가입 화면에서 가입 신청 → 이메일 인증 → `public.site_admin_requests`에 요청이 쌓입니다.
- `supabase-admin-signup.sql` 하단 주석의 조회/승인 SQL로 **본인 확인 후** `public.site_admins`에 `user_id`를 추가하면 관리자 권한이 부여됩니다.
- 관리자 세션은 메모리에만 보관되므로 새로고침하면 다시 로그인해야 합니다(의도된 보안 동작).

### 3. Edge Function `upload-site-post.js`

- Supabase 대시보드 → Edge Functions에서 이름 **`upload-site-post`** 로 배포합니다. (프론트엔드는 `/functions/v1/upload-site-post`로 호출합니다.)
- 환경 변수(Secrets):
  | 변수 | 값 | 비고 |
  | --- | --- | --- |
  | `SUPABASE_URL` | `https://<프로젝트-ref>.supabase.co` | Supabase 기본 제공 값 |
  | `SUPABASE_ANON_KEY` | anon(publishable) 키 | `is_site_admin` RPC 호출용 |
  | `SUPABASE_SERVICE_ROLE_KEY` | service role 키 | 스토리지 업로드 전용. **프론트엔드에 노출 금지** |
  | `SITE_ORIGIN` | `https://xn--s80b910a4pdctbtl.kr` | 허용 Origin. 쉼표로 여러 개 지정 가능하며 각 값은 공백 제거 후 사용. 미설정 시 기본값은 `http://localhost:3000` |

- `SITE_ORIGIN`에는 운영 도메인을 퓨니코드 형태(`https://xn--s80b910a4pdctbtl.kr`)로 정확히 넣어 주세요. (브라우저는 한글 도메인을 퓨니코드로 전송합니다.)
- 저장소 버킷 `site-posts`는 `supabase-site.sql`에서 생성되며, 업로드는 Edge Function이 파일 시그니처(매직 바이트)와 50MB 용량 제한을 검사한 뒤에만 수행합니다.

### 4. 프론트엔드 연결 정보

`supabase-adapter.js` 상단의 `base`(프로젝트 URL)와 `key`(publishable/anon 키)가 현재 운영 프로젝트를 가리킵니다. 다른 프로젝트로 옮길 경우 이 두 값만 교체하면 됩니다.

---

## 주의 및 추후 개선 예정

- **시설소개·원장님 말씀 최신화**: `script.js`의 `about()`에는 2022년 자료 기준 수치와 "기준일 확인 필요" 같은 초안 문구가, `greeting()`에는 한 줄 인사말만 있습니다. 기관의 최신 현황·연혁·원장님 인사말을 받아 교체가 필요합니다.
- **스토리지 고아 파일 정리**: 게시글이나 신청을 삭제해도 `site-posts` 버킷의 첨부파일(PDF·이미지)은 자동 삭제되지 않아 용량이 누적됩니다. 게시글 삭제 시 첨부 정리 로직 또는 주기적 정리 작업이 필요합니다.
- **Rate limit 고도화**: 현재 `submit_site_application`·`submit_community_post`는 사이트 전체 기준 시간당 100건 제한입니다. 도배 시 정상 신청까지 막힐 수 있어 IP/기능별 제한, 승인제, Turnstile 같은 자동 등록 방지 도입을 검토해 주세요.
- **테스트 테이블 정리 여부**: `supabase-volunteer-test.sql`과 `volunteer_test_applications`는 과거 테스트용입니다. 운영용 `site_applications`로 완전히 전환했다면 정리할 수 있으나, `supabase-site.sql`이 이 테이블을 참조하므로 함께 수정해야 합니다.
- **`body { zoom: 1.1; }`**: 시각적 회귀를 피하기 위해 현재 유지 중입니다. 브라우저별 렌더링 차이를 줄이려면 `font-size` 기반 조정으로의 전환을 검토할 수 있습니다.
- **검색 노출(SEO)**: 해시 라우팅 구조라 검색엔진에는 루트(`/`) 한 페이지만 색인됩니다. 페이지별 색인이 필요하면 정적 페이지 분리를 검토해 주세요.
- **HTTPS 강제**: GitHub Pages 설정에서 "Enforce HTTPS"가 꺼져 있어 `http://` 접속도 허용됩니다. 켜 두는 것을 권장합니다.
