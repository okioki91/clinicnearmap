# clinicnearmap

건강보험심사평가원 공공데이터로 만든 지역별 안과, 치과 의료기관 목록 사이트 (clinicnearmap.com).

- 데이터: `data/eye.json` (심평원 병원정보서비스, 진료과목 코드 12)
- 갱신: `DATA_GO_KR_KEY=... npm run fetch:eye`, 또는 GitHub Actions `안과 데이터 주간 갱신` (저장소 Secrets에 `DATA_GO_KR_KEY` 필요)
- 배포: Vercel (빌드 시 API 키 불필요, 저장된 JSON으로 정적 생성)

원칙: 추천·순위·후기·가격 없음. 목록은 가나다순. 모든 페이지에 출처와 기준일 표시.

