/* 포만공주 서버 설정
   - 비워 두면: 기록이 이 브라우저에만 저장되는 '이 기기 모드'로 동작해요 (지금까지와 같음)
   - 채우면: 아이디·비밀번호로 가입하고, 기록·친구·다이어리가 Supabase에 저장돼요
   여기에 넣는 anon(공개) 키는 원래 브라우저에 공개되는 키예요. 권한은 DB 규칙(supabase/schema.sql)이 지켜요.
   service_role 키는 절대 여기에 넣지 마세요. */
window.POMAN_CONFIG = {
  supabaseUrl: 'https://prgzmczavpzcyoehiago.supabase.co',      // 예) https://abcdefghijkl.supabase.co  (Project Settings > API > Project URL)
  supabaseAnonKey: 'sb_publishable_cmcS8N10HJ5KxYZ2h1LIKA_EyS-u0xw',  // Project Settings > API > Project API keys > anon public
  idDomain: 'users.poman-princess.app' // 아이디를 내부용 이메일 주소로 바꿀 때 붙이는 뒷부분. 메일은 보내지 않아요
};
