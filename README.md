# 하루기록 — 일기장

Express와 MongoDB 기반 일기장 프로젝트. 일기 목록, 작성, 수정, 삭제 기능을 제공합니다.

## 실행
1. Node.js 22 설치
2. `npm install`
3. `.env.example`을 복사하여 `.env` 파일 생성
4. `MONGODB_URI`에 본인의 MongoDB Atlas 연결 문자열을 설정
5. `npm start` 실행 후 http://localhost:3000 접속

## 배포
- GitHub 공개 저장소에 프로젝트 파일 업로드 (`.env`, `node_modules` 제외).
- Vercel에서 GitHub 저장소 Import, 환경변수 `MONGODB_URI` 추가 후 Deploy.
- MongoDB Atlas의 IP Access List와 DB 사용자 권한 확인.
- 환경변수 수정 후 Redeploy 필요.

## 데이터 구조
`diary_db` 데이터베이스의 `diaries` 컬렉션: `_id`, `title`, `date`, `content`, `createdAt`, `updatedAt`.

## 주의
접속 URI 및 비밀번호는 소스코드나 공개 저장소에 올리지 않습니다. 이 프로젝트는 로그인 없는 수업용 CRUD 예제이므로 공개 배포 시 실제 개인 일기를 저장하지 마세요.
## 구현 기능

- 일기 작성 및 저장 (Create)
- 일기 목록 조회 (Read)
- 일기 내용 수정 (Update)
- 일기 삭제 (Delete)
- 환경변수를 활용한 DB 접속 정보 보호
