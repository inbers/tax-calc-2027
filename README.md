# 2027 월급·절세·교통비 4종 통합 계산기

티스토리 블로그 **「갓생. 시작. 첫걸음.」**(https://memo61931.tistory.com)의 검증 글(`/11`, `/17`, `/18`, `/19`)과 연결되는 무료 정적 계산기입니다.
외부 CDN·폰트·추적 스크립트·광고 없이 순수 HTML/CSS/JS로만 동작하며, 이 폴더 하나를 그대로 GitHub Pages에 올리면 바로 배포됩니다.

## 구성

```
tax-calc-web/
├── index.html            # 화면 (탭 4개 · 블로그 링크 · 면책 안내)
├── assets/
│   ├── style.css         # 디자인 (모바일 우선 반응형, 외부 리소스 없음)
│   ├── calculators.js    # 순수 계산 로직 (window.TaxCalc)
│   └── app.js            # 입력 서식·탭·렌더링
└── README.md
```

## 탭별 계산 내용 (기준일 2026-12-20 KST)

| 탭 | 계산기 | 핵심 기준 |
|---|---|---|
| ① | 2027 4대보험·실수령액 | 국민연금 4.75%→5.0%, 건강보험 3.595% 동결, 장기요양 13.14%→13.90%, 고용보험 0.9%. 기준소득월액 상한 659만·하한 41만(2026.7~2027.6). 소득세는 연간 정산 기준 참고용 추정 |
| ② | 연말정산 월세·연금저축/IRP 세액공제 | 월세 2026년 귀속 한도 1,000만·17%/15% → 2027년 지급분부터 1,400만·청년 17%. 연금저축 600만+IRP 300만+ISA 전환 300만, 국세 15%/12%(지방소득세 포함 16.5%/13.2%). 2027년 납입분부터 청년 IRP 국세 15% |
| ③ | 모두의카드 정률형 vs 정액형 | 일반 20%/청년 30%/다자녀 50%/저소득 53.3%, 시차 +30%p(2026년 12월 이용분까지). 지역 4구분 정액형 기준금액(일반형/플러스형). 월 15회 이상, 셋 중 최댓값 자동 적용 |
| ④ | 자동차세·1월 연납 할인 | 배기량 80/140/200원 per cc + 지방교육세 30%, 차령 3년차부터 매년 5%p 최대 50%, 반기 고지 세목별 10원 미만 절사, 1월 연납 334일분×5% ≈ 4.58%. 전기·수소차 정액 13만 원 |

## GitHub Pages 배포 방법

1. 이 폴더(`tax-calc-web`)를 새 GitHub 저장소(예: `tax-calc-web`)에 올립니다. (저장소 루트에 `index.html`이 오도록)
2. GitHub 저장소 **Settings → Pages → Build and deployment**에서 Source를 `Deploy from a branch`, Branch를 `main` / `/ (root)`로 저장합니다.
3. 1~2분 뒤 `https://<깃허브아이디>.github.io/tax-calc-web/` 주소로 열립니다.
4. 탭별 딥링크는 주소 뒤에 `#pay`, `#yearend`, `#card`, `#cartax`를 붙입니다.

```bash
# 예시 (GitHub CLI 로그인 상태)
cd tax-calc-web
git init && git add . && git commit -m "2027 4종 통합 계산기"
gh repo create tax-calc-web --public --source=. --push
```

## 수정할 때

- 요율·한도·기준금액: `assets/calculators.js` 상단 상수(`INSURANCE`, `YE_RULES`, `MODUCARD_RATES`, `MODUCARD_BASE`, `LATE_SCHEDULE` 등)
- 문구·표시: `index.html` / `assets/app.js`
- 검증 스크립트·결과·스크린샷: `../tax-calc-web-verify/` (`run_tests.py`, `test-report.json`, `shots/`)

## 면책

참고용 계산기입니다. 실제 4대보험료·소득세·고지서·환급액은 개인의 소득·자산·가족 상황과 지역·기관 고시에 따라 달라질 수 있으며, 법령·시행령 변경 시 결과가 달라질 수 있습니다. 최종 확인은 급여명세서·위택스·홈택스·국민건강보험공단·모두의카드 공식 안내를 이용하세요.
