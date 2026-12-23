# GitHub Pages 배포 안내

포만공주는 빌드가 필요 없는 정적 웹앱이라, 이 폴더를 그대로 GitHub Pages에 올리면 외부 사람도 링크로 쓸 수 있어요.

배포 후 주소: `https://<GitHub 아이디>.github.io/<저장소 이름>/`
User Journey 문서: `https://<GitHub 아이디>.github.io/<저장소 이름>/docs/journey/`

## 방법 A. 웹에서 올리기 (git 몰라도 됨)
1. GitHub 로그인 → 오른쪽 위 **+** → **New repository**
2. 이름 예: `poman-princess`, **Public** 선택 (무료 계정의 Pages는 Public 저장소만 가능) → **Create repository**
3. 새 저장소 화면에서 **uploading an existing file** 클릭
4. zip을 푼 `poman-princess` 폴더 **안의 내용물 전체**를 끌어다 놓기
   - `.nojekyll`, `.gitignore` 처럼 점으로 시작하는 파일은 탐색기에서 숨겨져 보일 수 있어요. 빠져도 동작은 하지만, 같이 올리는 걸 권장해요.
5. 아래 **Commit changes**
6. 저장소의 **Settings → Pages** → Source: **Deploy from a branch** → Branch: **main**, 폴더 **/(root)** → **Save**
7. 1~2분 뒤 같은 화면 위쪽에 주소가 떠요.

## 방법 B. git 명령으로 올리기
```bash
cd poman-princess
git init -b main
git add .
git commit -m "포만공주 v0.3"
git remote add origin https://github.com/<아이디>/poman-princess.git
git push -u origin main
```
그다음 방법 A의 6~7번과 같이 Pages를 켜요.

## 올리기 전에 알아둘 것
- **Public 저장소**: 코드와 문서(README, USER_JOURNEY, 스크린샷)를 누구나 볼 수 있어요. 비밀번호·키 같은 값은 들어 있지 않아요.
- **기록 저장 위치**: 지금은 각 사용자의 브라우저(localStorage)에만 저장돼요. 다른 사람과 기록이 공유되지 않고, 친구 4명은 데모 데이터예요.
- **데모 주소**: `?demo=1` 같은 미리보기 주소도 그대로 동작해요. 실제 사용자 기록에는 영향이 없어요(저장된 프로필이 있으면 데모 프로필은 만들지 않아요).
- **글꼴**: Google Fonts에서 불러와요.

## 서버 연결: 아이디·비밀번호 가입 (Supabase)
> **현재 상태 (2026-12-23):** 연결 완료. Supabase 프로젝트 `poman-princess`(서울, 무료 플랜)에 `schema.sql` 적용, Confirm email 끔, 비밀번호 최소 8자, Site URL은 GitHub Pages 주소. `js/config.js`에는 브라우저용 publishable 키만 들어 있어요. 아래 순서는 새로 만들 때 참고용이에요.

`js/config.js`가 비어 있으면 지금처럼 **이 기기 모드**(기록이 각자 브라우저에만 저장)로 동작해요. 아래를 마치면 **서버 모드**로 바뀌어서, 아이디로 가입하고 친구를 맺고 기록·다이어리가 서버에 저장돼요.

비용: Supabase 무료 플랜으로 충분해요 (월 사용자 5만 명, DB 500MB). 일주일 동안 아무도 안 쓰면 프로젝트가 일시정지되고, 대시보드에서 다시 켜면 돼요.

1. [supabase.com](https://supabase.com) 가입 → **New project** (지역은 Northeast Asia (Seoul) 권장, DB 비밀번호는 따로 잘 보관)
2. 왼쪽 **SQL Editor** → New query → `supabase/schema.sql` 내용 전체를 붙여넣고 **Run**
3. **Authentication → Sign In / Providers → Email**
   - **Confirm email: 끄기** (메일을 보내지 않는 아이디 방식이라 꼭 꺼야 가입돼요)
   - Email provider와 **Allow new users to sign up**은 켜진 상태로 두기
   - (권장) Password 최소 길이 8, 가능하면 유출 비밀번호 차단 켜기
4. **Project Settings → API**에서 두 값을 복사해 `js/config.js`에 넣기
   - Project URL → `supabaseUrl`
   - `anon` `public` 키 → `supabaseAnonKey`
   - **`service_role` 키는 절대 넣지 마세요.** 모든 권한 규칙을 건너뛰는 관리자 키예요.
5. 바뀐 `js/config.js`를 GitHub에 다시 올리기 → 1~2분 뒤 사이트에서 가입해 보기
6. **Authentication → URL Configuration**의 Site URL에 GitHub Pages 주소 입력 (아이디 방식에선 필수는 아니지만 맞춰 두면 좋아요)

### 서버 모드에서 달라지는 것
- 타이틀의 **가입하기 / 로그인**으로 시작해요. 아이디는 영문 소문자·숫자·`_` 4~16자, 비밀번호는 8자 이상, 만 14세 이상 확인이 있어요.
- 같은 아이디는 가입되지 않아요 (화면에서 먼저 확인하고, DB에서도 막아요).
- 이 기기 모드로 쓰던 기록이 있으면 가입할 때 계정으로 옮겨요.
- 홈 아래 **공주단 친구 추가**에서 친구 아이디로 신청하고, 받은 신청을 수락하면 서로의 카드가 바인더에 들어와요.
- 다이어리는 수락된 친구끼리만 쓰고 읽어요.
- 데모 주소(`?demo=1`)는 서버 모드여도 늘 이 기기 모드로 보여줘요.
- 내 카드의 체험용 시간 여행 버튼은 서버 모드에선 숨겨요 (가짜 기록이 저장되지 않게).

### 무엇이 누구에게 보이나 (DB 규칙으로 지켜요)
| 데이터 | 본인 | 수락된 친구 | 그 외 |
|---|---|---|---|
| 몸무게 | O | X | X |
| 끼니별 기록 | O | X (하루 평균만, 나만보기면 그것도 X) | X |
| 이름·카드 꾸미기 | O | O (나만보기면 이름 가림) | 전체공개일 때만, 로그인한 공주에게 (갤러리) |
| 하루 평균 포만감 | O | O (나만보기면 X) | 전체공개일 때만 (공주의 방 7일 기록) |
| 누가 내 방에 왔는지 | X (숫자만) | X | X |
| 다이어리 | 쓴 사람·받은 사람 | | X |

### 알아둘 점
- **비밀번호를 잊으면** 사용자가 스스로 찾을 수 없어요. 관리자가 Supabase 대시보드 → Authentication → Users에서 해당 사용자를 찾아 비밀번호를 바꿔줄 수 있어요.
- 사용자 목록에는 `아이디@users.poman-princess.app` 형태의 주소로 보여요. 메일을 보내지 않는 내부용 주소예요. 가입할 때 "로그인 주소 형식" 오류가 나면 `config.js`의 `idDomain`을 바꿔 보세요.
- **전체공개** 카드는 공주 갤러리에 걸려요. 모르는 공주끼리는 하트와 공주단 신청만 할 수 있고, 자유 글은 수락된 친구 다이어리에서만 써요 (10대 사용자 보호).
- **회원 탈퇴**는 내 카드 화면에서 아이디를 입력해 확인하면 계정과 모든 기록·친구·편지·하트·방문 기록이 함께 지워져요.
- 이메일은 받지 않지만, 아이디·몸무게 같은 개인정보는 받으니 **개인정보처리방침**을 두는 게 좋아요.

## 운영: 신고 처리 (관리자)
서로 다른 공주 3명이 신고하면 카드가 갤러리에서 자동으로 숨겨져요. 닉네임을 바꾸면 다시 걸려요. 직접 확인하거나 풀려면 Supabase 대시보드 → **SQL Editor**에서:

```sql
-- 신고가 많은 카드 보기
select p.username, p.name, p.hidden, count(*) filter (where r.active) as active_reports
from public.reports r join public.profiles p on p.id = r.target
group by p.id order by active_reports desc;

-- 숨김 풀기 (아이디로)
update public.profiles set hidden = false where username = '아이디';

-- 문제가 심한 계정 삭제 (모든 기록이 함께 지워져요)
delete from auth.users where id = (select id from public.profiles where username = '아이디');
```

## 법적 문서
- `privacy.html` 개인정보처리방침, `terms.html` 이용약관. 가입할 때 동의 체크가 있어요.
- 몸무게는 건강 관련 정보일 수 있어서 **선택 항목 + 별도 동의**로 받아요.
- 두 문서의 문의 연락처가 아직 "등록 예정"이에요. 운영자 연락처를 정해서 넣어야 해요.
- 운영자가 쓴 초안이라 법률 검토를 받은 문서는 아니에요. 이용자가 늘면 전문가 검토를 받는 걸 권장해요.
