/*!
 * 2027 월급·절세·재테크 6종 통합 계산기 — 순수 계산 로직
 * 기준일: ①~④ 2026-12-20 · ⑤~⑥ 2026-12-24 (KST) · 외부 라이브러리 없음
 * 브라우저에서는 window.TaxCalc 로, 테스트에서는 그대로 호출한다.
 */
(function (root) {
  'use strict';

  var clamp = function (v, lo, hi) { return Math.min(Math.max(v, lo), hi); };
  var toNum = function (v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, ''));
    return isFinite(n) ? n : 0;
  };
  var roundWon = function (v) { return Math.round(v); };
  var sum = function (arr) { return arr.reduce(function (a, b) { return a + b; }, 0); };

  /* ============================================================
   * ① 2027 4대보험 · 실수령액 계산기
   *  - 국민연금 4.75% → 5.0% (직장가입자 본인 부담)
   *  - 건강보험 3.595% 동결 (총 7.19%)
   *  - 장기요양 = 건강보험료 × 13.14% → 13.90%
   *  - 고용보험 0.9% (2027년 1.0% 인상안은 시행령 공포 전이라 0.9% 유지)
   *  - 국민연금 기준소득월액 상한 659만·하한 41만 (2026.7~2027.6)
   * ============================================================ */
  var INSURANCE = {
    2026: { pension: 0.0475, health: 0.03595, ltc: 0.1314, employment: 0.009 },
    2027: { pension: 0.05, health: 0.03595, ltc: 0.139, employment: 0.009 }
  };
  var PENSION_BASE_MIN = 410000;
  var PENSION_BASE_MAX = 6590000;

  function calcInsurance(monthlySalary, year) {
    var y = Number(year) === 2027 ? 2027 : 2026;
    var rates = INSURANCE[y];
    var salary = Math.max(0, toNum(monthlySalary));
    var pensionBase = salary > 0 ? clamp(salary, PENSION_BASE_MIN, PENSION_BASE_MAX) : 0;
    var pension = roundWon(pensionBase * rates.pension);
    var health = roundWon(salary * rates.health);
    var ltc = roundWon(health * rates.ltc);
    var employment = roundWon(salary * rates.employment);
    var total = pension + health + ltc + employment;
    return {
      year: y, salary: salary, rates: rates, pensionBase: pensionBase,
      pension: pension, health: health, ltc: ltc, employment: employment, total: total
    };
  }

  /* 근로소득세 추정 (연간 정산 기준 단순 모델)
   *  가정: 비과세 소득 없음, 부양가족은 모두 기본공제 대상, 표준세액공제 7만 원,
   *        근로소득세액공제·자녀세액공제만 반영(의료비·교육비·기부금 등 없음).
   *  2026·2027년 모두 소득세율 구간과 공제 금액은 현행 그대로라고 가정.
   */
  var TAX_BRACKETS = [
    { limit: 14000000, rate: 0.06, quick: 0 },
    { limit: 50000000, rate: 0.15, quick: 1260000 },
    { limit: 88000000, rate: 0.24, quick: 5760000 },
    { limit: 150000000, rate: 0.35, quick: 15440000 },
    { limit: 300000000, rate: 0.38, quick: 19940000 },
    { limit: 500000000, rate: 0.4, quick: 25940000 },
    { limit: 1000000000, rate: 0.42, quick: 35940000 },
    { limit: Infinity, rate: 0.45, quick: 65940000 }
  ];

  function calcEarnedIncomeDeduction(gross) {
    if (gross <= 5000000) return gross * 0.7;
    if (gross <= 15000000) return 3500000 + (gross - 5000000) * 0.4;
    if (gross <= 45000000) return 7500000 + (gross - 15000000) * 0.15;
    if (gross <= 100000000) return 12000000 + (gross - 45000000) * 0.05;
    return Math.min(20000000, 14750000 + (gross - 100000000) * 0.02);
  }

  function calcChildCredit(kids) {
    if (kids <= 0) return 0;
    if (kids === 1) return 150000;
    if (kids === 2) return 300000;
    return 300000 + (kids - 2) * 300000;
  }

  function calcIncomeTax(monthlySalary, year, dependents, children) {
    var y = Number(year) === 2027 ? 2027 : 2026;
    var salary = Math.max(0, toNum(monthlySalary));
    var dep = clamp(Math.floor(toNum(dependents) || 1), 1, 11);
    var kids = clamp(Math.floor(toNum(children) || 0), 0, Math.max(0, dep - 1));
    var ins = calcInsurance(salary, y);

    var grossYear = salary * 12;
    var earnedDeduction = calcEarnedIncomeDeduction(grossYear);
    var earnedIncome = Math.max(0, grossYear - earnedDeduction);
    var basicDeduction = 1500000 * dep;
    var pensionDeduction = ins.pension * 12;
    var taxableRaw = Math.max(0, earnedIncome - basicDeduction - pensionDeduction);
    var taxable = Math.floor(taxableRaw / 1000) * 1000; // 과세표준 1,000원 미만 절사

    var computedTax = 0;
    if (taxable > 0) {
      var b = null;
      for (var i = 0; i < TAX_BRACKETS.length; i++) {
        if (taxable <= TAX_BRACKETS[i].limit) { b = TAX_BRACKETS[i]; break; }
      }
      computedTax = Math.max(0, roundWon(taxable * b.rate - b.quick));
    }

    // 근로소득세액공제
    var earnedCredit = 0;
    if (computedTax > 0) {
      earnedCredit = computedTax <= 1300000
        ? computedTax * 0.55
        : 715000 + (computedTax - 1300000) * 0.3;
      var creditLimit;
      if (grossYear <= 33000000) creditLimit = 740000;
      else if (grossYear <= 70000000) creditLimit = 660000;
      else if (grossYear <= 120000000) creditLimit = 500000;
      else creditLimit = 200000;
      earnedCredit = Math.min(roundWon(earnedCredit), creditLimit);
    }

    var childCredit = calcChildCredit(kids);
    var standardCredit = 70000;
    var determinedTax = Math.max(0, roundWon(computedTax - earnedCredit - childCredit - standardCredit));
    var localTax = roundWon(determinedTax * 0.1);
    var totalTax = determinedTax + localTax;
    var monthlyTax = roundWon(totalTax / 12);
    var netMonthly = salary - ins.total - monthlyTax;
    var netAnnual = grossYear - ins.total * 12 - totalTax;

    return {
      year: y, salary: salary, dependents: dep, children: kids,
      grossYear: grossYear, earnedDeduction: earnedDeduction, earnedIncome: earnedIncome,
      basicDeduction: basicDeduction, pensionDeduction: pensionDeduction, taxable: taxable,
      computedTax: computedTax, earnedCredit: earnedCredit, childCredit: childCredit,
      standardCredit: standardCredit, determinedTax: determinedTax, localTax: localTax,
      totalTax: totalTax, monthlyTax: monthlyTax, netMonthly: netMonthly, netAnnual: netAnnual,
      insurance: ins
    };
  }

  function calcPaycheck(monthlySalary, dependents, children) {
    var salary = Math.max(0, toNum(monthlySalary));
    var ins2026 = calcInsurance(salary, 2026);
    var ins2027 = calcInsurance(salary, 2027);
    var tax2026 = calcIncomeTax(salary, 2026, dependents, children);
    var tax2027 = calcIncomeTax(salary, 2027, dependents, children);
    var diff = {
      pension: ins2027.pension - ins2026.pension,
      health: ins2027.health - ins2026.health,
      ltc: ins2027.ltc - ins2026.ltc,
      employment: ins2027.employment - ins2026.employment,
      total: ins2027.total - ins2026.total,
      totalAnnual: (ins2027.total - ins2026.total) * 12,
      taxMonthly: tax2027.monthlyTax - tax2026.monthlyTax,
      netMonthly: tax2027.netMonthly - tax2026.netMonthly,
      netAnnual: tax2027.netAnnual - tax2026.netAnnual
    };
    return {
      salary: salary, ins2026: ins2026, ins2027: ins2027,
      tax2026: tax2026, tax2027: tax2027, diff: diff
    };
  }

  /* ============================================================
   * ② 연말정산 — 월세 · 연금저축/IRP 세액공제 계산기
   *  - 월세: 2026년 귀속 한도 1,000만 원 / 2027년 지급분부터 1,400만 원
   *          총급여 5,500만 이하 17%, 5,500~8,000만 15%
   *          2027년 지급분부터 총급여 8,000만 이하 청년(15~34세) 17%
   *  - 연금저축 600만 + IRP 300만 = 900만(국세 15%/12%), ISA 만기 전환 300만 추가
   *          지방소득세 포함 16.5% / 13.2%
   *          2027년 납입분부터 청년 IRP는 총급여와 무관하게 국세 15%
   * ============================================================ */
  var YE_RULES = {
    2026: { rentLimit: 10000000, youthBoost: false },
    2027: { rentLimit: 14000000, youthBoost: true }
  };
  var SALARY_BOUNDARY = 55000000; // 5,500만 원
  var SALARY_LIMIT = 80000000;    // 8,000만 원
  var PENSION_LIMIT = 6000000;    // 연금저축 600만 원
  var IRP_COMBINED_LIMIT = 9000000; // 연금저축+IRP 900만 원
  var ISA_ROLLOVER_LIMIT = 3000000; // ISA 만기 전환 추가 300만 원

  function calcRentCredit(input) {
    var y = Number(input.year) === 2027 ? 2027 : 2026;
    var salary = Math.max(0, toNum(input.salary));
    var monthlyRent = Math.max(0, toNum(input.monthlyRent));
    var youth = !!input.youth;
    var rule = YE_RULES[y];
    var annualRent = monthlyRent * 12;
    var eligible = salary <= SALARY_LIMIT;
    var appliedRent = eligible ? Math.min(annualRent, rule.rentLimit) : 0;
    var rate = 0;
    var rateReason = '';
    if (eligible) {
      if (salary <= SALARY_BOUNDARY) {
        rate = 0.17; rateReason = '총급여 5,500만 원 이하 17%';
      } else if (rule.youthBoost && youth) {
        rate = 0.17; rateReason = '총급여 8,000만 원 이하 청년 17% (2027년 지급분부터)';
      } else {
        rate = 0.15; rateReason = '총급여 5,500만~8,000만 원 15%';
      }
    }
    var creditNat = roundWon(appliedRent * rate);
    var creditLocal = roundWon(creditNat * 0.1);
    return {
      year: y, salary: salary, monthlyRent: monthlyRent, youth: youth,
      eligible: eligible, annualRent: annualRent, limit: rule.rentLimit,
      appliedRent: appliedRent, capped: eligible && annualRent > rule.rentLimit,
      rate: rate, rateReason: rateReason, creditNat: creditNat,
      creditLocal: creditLocal, creditTotal: creditNat + creditLocal
    };
  }

  function calcPensionCredit(input) {
    var y = Number(input.year) === 2027 ? 2027 : 2026;
    var salary = Math.max(0, toNum(input.salary));
    var youth = !!input.youth;
    var pensionIn = Math.max(0, toNum(input.pensionSavings));
    var irpIn = Math.max(0, toNum(input.irp));
    var isaIn = Math.max(0, toNum(input.isa));

    var pensionUsed = Math.min(pensionIn, PENSION_LIMIT);
    var irpUsed = Math.min(irpIn, Math.max(0, IRP_COMBINED_LIMIT - pensionUsed));
    var isaUsed = Math.min(isaIn, ISA_ROLLOVER_LIMIT);
    var totalUsed = pensionUsed + irpUsed + isaUsed;

    var lowIncome = salary <= SALARY_BOUNDARY;
    var baseNat = lowIncome ? 0.15 : 0.12;
    var youthIrpBoost = y === 2027 && youth && !lowIncome && irpUsed > 0;

    var irpRateNat = youthIrpBoost ? 0.15 : baseNat;
    var creditNat = youthIrpBoost
      ? roundWon((pensionUsed + isaUsed) * baseNat + irpUsed * irpRateNat)
      : roundWon(totalUsed * baseNat);
    var creditLocal = roundWon(creditNat * 0.1);

    return {
      year: y, salary: salary, youth: youth,
      pensionIn: pensionIn, irpIn: irpIn, isaIn: isaIn,
      pensionUsed: pensionUsed, irpUsed: irpUsed, isaUsed: isaUsed, totalUsed: totalUsed,
      overPension: pensionIn > PENSION_LIMIT,
      overIrp: irpIn > irpUsed,
      overIsa: isaIn > ISA_ROLLOVER_LIMIT,
      lowIncome: lowIncome, baseNat: baseNat, irpRateNat: irpRateNat,
      youthIrpBoost: youthIrpBoost,
      baseRateIncl: roundWon(baseNat * 1100) / 10000, // 0.165 / 0.132
      creditNat: creditNat, creditLocal: creditLocal, creditTotal: creditNat + creditLocal
    };
  }

  function calcYearend(input) {
    var year = Number(input.year) === 2027 ? 2027 : 2026;
    var base = {
      salary: Math.max(0, toNum(input.salary)),
      monthlyRent: Math.max(0, toNum(input.monthlyRent)),
      youth: !!input.youth,
      pensionSavings: Math.max(0, toNum(input.pensionSavings)),
      irp: Math.max(0, toNum(input.irp)),
      isa: Math.max(0, toNum(input.isa))
    };
    var rent = calcRentCredit({ year: year, salary: base.salary, monthlyRent: base.monthlyRent, youth: base.youth });
    var pension = calcPensionCredit({ year: year, salary: base.salary, youth: base.youth, pensionSavings: base.pensionSavings, irp: base.irp, isa: base.isa });
    var totalNat = rent.creditNat + pension.creditNat;
    var totalLocal = rent.creditLocal + pension.creditLocal;
    var total = rent.creditTotal + pension.creditTotal;

    var otherYear = year === 2026 ? 2027 : 2026;
    var otherRent = calcRentCredit({ year: otherYear, salary: base.salary, monthlyRent: base.monthlyRent, youth: base.youth });
    var otherPension = calcPensionCredit({ year: otherYear, salary: base.salary, youth: base.youth, pensionSavings: base.pensionSavings, irp: base.irp, isa: base.isa });
    var otherTotal = otherRent.creditTotal + otherPension.creditTotal;

    return {
      year: year, otherYear: otherYear, salary: base.salary,
      rent: rent, pension: pension,
      totalNat: totalNat, totalLocal: totalLocal, total: total,
      otherRent: otherRent, otherPension: otherPension, otherTotal: otherTotal,
      diffToOther: otherTotal - total
    };
  }

  /* ============================================================
   * ③ 모두의카드(구 K-패스) 정률형 vs 정액형 비교 계산기
   *  - 기본형(정률) = 일반 이용액 × 평소 환급률 + 시차시간대 이용액 × 시차 환급률
   *  - 일반형(정액) = 1회 3,000원 미만 통행 이용액 − 일반형 기준금액 (0 미만은 0)
   *  - 플러스형(정액) = 전체 이용액 − 플러스형 기준금액 (0 미만은 0)
   *  - 셋 중 가장 큰 금액이 자동 적용 · 월 15회 이상 이용해야 지급
   *  - 시차시간대(승차 기준 5:30~6:30, 9~10시, 16~17시, 19~20시) +30%p는
   *    2026년 12월 이용분까지 적용(2027년 이후는 미공고)
   * ============================================================ */
  var MODUCARD_RATES = {
    general: { label: '일반·청소년', desc: '만 35~65세 미만 · 만 13~18세', normal: 0.2, peak: 0.5, baseKey: 'general' },
    youth: { label: '청년·2자녀·어르신', desc: '만 19~34세 · 2자녀 부모 · 만 65세 이상', normal: 0.3, peak: 0.6, baseKey: 'youth' },
    many: { label: '다자녀(3자녀 이상)', desc: '미성년 자녀를 포함한 3자녀 이상 부모', normal: 0.5, peak: 0.8, baseKey: 'family' },
    low: { label: '저소득', desc: '기초생활수급자 · 차상위계층', normal: 0.533, peak: 0.833, baseKey: 'family' }
  };
  var MODUCARD_BASE = {
    metro: { label: '수도권', general: [62000, 100000], youth: [55000, 90000], family: [45000, 80000] },
    province: { label: '일반 지방권', general: [55000, 95000], youth: [50000, 85000], family: [40000, 75000] },
    preferential: { label: '우대지원 지역', general: [50000, 90000], youth: [45000, 80000], family: [35000, 70000] },
    special: { label: '특별지원 지역', general: [45000, 85000], youth: [40000, 75000], family: [30000, 65000] }
  };
  var MODUCARD_MIN_RIDES = 15;

  function calcModucard(input) {
    var regionKey = MODUCARD_BASE[input.region] ? input.region : 'metro';
    var typeKey = MODUCARD_RATES[input.type] ? input.type : 'general';
    var total = Math.max(0, toNum(input.total));
    var rides = Math.max(0, Math.floor(toNum(input.rides)));
    var peak = clamp(toNum(input.peak), 0, total);
    var highFare = clamp(toNum(input.highFare), 0, total);
    var lowFare = Math.max(0, total - highFare);

    var t = MODUCARD_RATES[typeKey];
    var region = MODUCARD_BASE[regionKey];
    var bases = region[t.baseKey];
    var baseGeneral = bases[0];
    var basePlus = bases[1];

    var basicRaw = roundWon((total - peak) * t.normal + peak * t.peak);
    var generalRaw = Math.max(0, lowFare - baseGeneral);
    var plusRaw = Math.max(0, total - basePlus);

    var eligible = rides >= MODUCARD_MIN_RIDES;
    var basic = eligible ? basicRaw : 0;
    var general = eligible ? generalRaw : 0;
    var plus = eligible ? plusRaw : 0;

    var winner = 'none';
    var winnerAmt = 0;
    if (eligible) {
      winnerAmt = Math.max(basic, general, plus);
      if (winnerAmt > 0) {
        if (basic >= general && basic >= plus) winner = 'basic';
        else if (general >= plus) winner = 'general';
        else winner = 'plus';
      }
    }

    return {
      regionKey: regionKey, regionLabel: region.label, typeKey: typeKey, typeLabel: t.label,
      typeDesc: t.desc, normalRate: t.normal, peakRate: t.peak,
      total: total, rides: rides, eligible: eligible, minRides: MODUCARD_MIN_RIDES,
      peak: peak, highFare: highFare, lowFare: lowFare,
      baseGeneral: baseGeneral, basePlus: basePlus,
      basicRaw: basicRaw, generalRaw: generalRaw, plusRaw: plusRaw,
      basic: basic, general: general, plus: plus,
      winner: winner, winnerAmt: winnerAmt, burden: Math.max(0, total - winnerAmt),
      basicNoPeak: roundWon(total * t.normal), basicAllPeak: roundWon(total * t.peak)
    };
  }

  /* ============================================================
   * ④ 자동차세 · 1월 연납 할인 계산기 (비영업용 승용차 · 전기·수소차)
   *  - 배기량 × cc당 세율: 1,000cc 이하 80원 / 1,600cc 이하 140원 / 초과 200원
   *  - 자동차세 + 지방교육세 30%
   *  - 차령 3년차부터 매년 5%p, 최대 50% (12년차 이상)
   *  - 전기·수소차: 연 10만 원 정액(교육세 포함 13만 원), 차령 경감 없음
   *  - 실제 고지서: 세목별 10원 미만 절사 (반기 2회 부과)
   *  - 1월 연납: 2~12월 334일분 × 5% = 약 4.58% 공제
   * ============================================================ */
  function cartaxUnitRate(cc) {
    if (cc <= 1000) return 80;
    if (cc <= 1600) return 140;
    return 200;
  }
  function cartaxAgeReduction(years) {
    var y = Math.floor(Math.max(0, toNum(years)));
    if (y < 3) return 0;
    return Math.min(50, (y - 2) * 5);
  }
  var JAN_PAY_DAYS = 334; // 2월 1일~12월 31일
  var JAN_OFFSET_RATE = 0.05;
  var LATE_SCHEDULE = [
    { name: '1월 연납', period: '2월~12월', days: 334 },
    { name: '3월 연납', period: '4월~12월', days: 275 },
    { name: '6월 연납', period: '7월~12월', days: 184 },
    { name: '9월 연납', period: '10월~12월', days: 92 }
  ];

  function calcCartax(input) {
    var isEV = input.vehicleType === 'ev';
    var cc = isEV ? 0 : Math.max(0, Math.floor(toNum(input.cc)));
    var age = isEV ? 0 : Math.max(0, Math.floor(toNum(input.age)));
    var unitRate = isEV ? 0 : cartaxUnitRate(cc);
    var baseTaxBefore = isEV ? 100000 : cc * unitRate;
    var reductionPct = isEV ? 0 : cartaxAgeReduction(age);

    var baseTax = baseTaxBefore * (1 - reductionPct / 100);
    var educationTax = baseTax * 0.3;
    var annualFormula = baseTax + educationTax; // 산식값

    // 반기 고지(6월·12월) — 자동차세 반기분은 원 단위, 지방교육세는 10원 미만 절사
    var halfBase = Math.round(baseTax / 2);
    var halfEdu = Math.floor((halfBase * 0.3) / 10) * 10;
    var halfBill = halfBase + halfEdu;
    var annualBilled = halfBill * 2;

    // 1월 연납 (334일분 × 5%)
    var janRate = (JAN_PAY_DAYS / 365) * JAN_OFFSET_RATE;
    var janDiscount = roundWon(annualFormula * janRate);
    var janPay = annualFormula - janDiscount;

    var schedule = LATE_SCHEDULE.map(function (s) {
      var r = (s.days / 365) * JAN_OFFSET_RATE;
      var disc = roundWon(annualFormula * r);
      return { name: s.name, period: s.period, days: s.days, rate: r, discount: disc, pay: annualFormula - disc };
    });

    return {
      isEV: isEV, cc: cc, age: age, unitRate: unitRate,
      baseTaxBefore: baseTaxBefore, reductionPct: reductionPct,
      baseTax: baseTax, educationTax: educationTax, annualFormula: annualFormula,
      halfBase: halfBase, halfEdu: halfEdu, halfBill: halfBill, annualBilled: annualBilled,
      janRate: janRate, janDiscount: janDiscount, janPay: janPay,
      schedule: schedule
    };
  }

  /* ============================================================
   * ⑤ 파킹통장 · CMA 실효금리 & 세후 이자 계산기
   *  - 파킹통장: 우대 한도까지 (기본금리 + 우대금리), 초과분은 기본금리 (단리)
   *  - CMA: 단리(원금 × 연금리 × 기간) vs 일복리(원금 × ((1 + r/365)^일수 − 1))
   *  - 세율: 일반과세 15.4%(소득세 14% + 지방소득세 1.4%), 비과세 0%
   *  - 세후 = 세전 × (1 − 세율), 원 단위 반올림 (2026.12.24 검증 글 기준)
   * ============================================================ */
  var PARKING_TAX_GENERAL = 0.154;

  function toRatePct(v) {
    return clamp(toNum(v), 0, 100) / 100;
  }

  function calcParking(input) {
    var principal = Math.max(0, toNum(input.principal));
    var termValue = Math.max(0, toNum(input.termValue));
    var termUnit = input.termUnit === 'month' ? 'month' : 'day';
    var termDaysRaw = termUnit === 'month' ? termValue * (365 / 12) : termValue;
    var termYears = termDaysRaw / 365;
    var termDays = Math.round(termDaysRaw);

    var baseRate = toRatePct(input.baseRate);
    var bonusRate = toRatePct(input.bonusRate);
    var limit = Math.max(0, toNum(input.bonusLimit));
    var cmaRate = toRatePct(input.cmaRate);
    var cmaDaily = !!input.cmaDaily;
    var taxRate = toRatePct(input.taxRate);
    var keep = 1 - taxRate;

    // 파킹통장 구간별 이자 (단리)
    var highAmount = Math.min(principal, limit);
    var lowAmount = Math.max(0, principal - limit);
    var highRate = baseRate + bonusRate;
    var highInterestRaw = highAmount * highRate * termYears;
    var lowInterestRaw = lowAmount * baseRate * termYears;
    var parkingPreRaw = highInterestRaw + lowInterestRaw;
    var parkingPre = roundWon(parkingPreRaw);
    var parkingAfter = roundWon(parkingPreRaw * keep);
    var parkingEff = (principal > 0 && termYears > 0) ? parkingPreRaw / principal / termYears : 0;
    if (principal <= 0 || termYears <= 0) {
      parkingPre = 0; parkingAfter = 0; parkingEff = 0;
      highInterestRaw = 0; lowInterestRaw = 0;
    }

    // CMA 단리 / 일복리
    var cmaSimplePreRaw = principal > 0 ? principal * cmaRate * termYears : 0;
    var cmaDailyPreRaw = (principal > 0 && termDays > 0 && cmaRate > 0)
      ? principal * (Math.pow(1 + cmaRate / 365, termDays) - 1)
      : 0;
    var cmaSimplePre = roundWon(cmaSimplePreRaw);
    var cmaSimpleAfter = roundWon(cmaSimplePreRaw * keep);
    var cmaDailyPre = roundWon(cmaDailyPreRaw);
    var cmaDailyAfter = roundWon(cmaDailyPreRaw * keep);

    var cmaPreRaw = cmaDaily ? cmaDailyPreRaw : cmaSimplePreRaw;
    var cmaPre = roundWon(cmaPreRaw);
    var cmaAfter = roundWon(cmaPreRaw * keep);
    var cmaEff = (principal > 0 && termYears > 0) ? cmaPreRaw / principal / termYears : 0;

    // 금액별 배치 3가지 (세후 이자 비교)
    var pickParking = {
      key: 'parking', label: '전액 파킹통장',
      pre: parkingPre, after: parkingAfter, eff: parkingEff
    };
    var pickCma = {
      key: 'cma', label: '전액 CMA',
      pre: cmaPre, after: cmaAfter, eff: cmaEff
    };
    var splitParkRaw = highAmount * highRate * termYears;
    var splitCmaRaw = lowAmount > 0
      ? (cmaDaily ? lowAmount * (Math.pow(1 + cmaRate / 365, termDays) - 1) : lowAmount * cmaRate * termYears)
      : 0;
    var splitPreRaw = splitParkRaw + splitCmaRaw;
    var splitPre = roundWon(splitPreRaw);
    var splitAfter = roundWon(splitPreRaw * keep);
    var splitEff = (principal > 0 && termYears > 0) ? splitPreRaw / principal / termYears : 0;
    var pickSplit = {
      key: 'split', label: '한도까지 파킹 + 초과분 CMA',
      pre: splitPre, after: splitAfter, eff: splitEff,
      highAmount: highAmount, lowAmount: lowAmount, highRate: highRate, baseRate: baseRate
    };

    var winner = 'none';
    var winnerAfter = 0;
    if (principal > 0 && termDays > 0) {
      winnerAfter = Math.max(pickParking.after, pickCma.after, pickSplit.after);
      if (winnerAfter > 0) {
        if (pickSplit.highAmount > 0 && pickSplit.lowAmount > 0) {
          if (pickSplit.after >= pickParking.after && pickSplit.after >= pickCma.after) winner = 'split';
          else if (pickParking.after >= pickCma.after) winner = 'parking';
          else winner = 'cma';
        } else if (pickParking.after >= pickCma.after) {
          winner = 'parking';
        } else {
          winner = 'cma';
        }
      }
    }
    var winnerPick = winner === 'split' ? pickSplit : winner === 'parking' ? pickParking : winner === 'cma' ? pickCma : null;

    return {
      principal: principal, termUnit: termUnit, termValue: termValue, termDays: termDays, termYears: termYears,
      baseRate: baseRate, bonusRate: bonusRate, highRate: highRate, limit: limit,
      highAmount: highAmount, lowAmount: lowAmount,
      highInterest: roundWon(highInterestRaw), lowInterest: roundWon(lowInterestRaw),
      parkingPreRaw: parkingPreRaw, parkingPre: parkingPre, parkingAfter: parkingAfter, parkingEff: parkingEff,
      cmaRate: cmaRate, cmaDaily: cmaDaily, taxRate: taxRate,
      cmaSimplePre: cmaSimplePre, cmaSimpleAfter: cmaSimpleAfter,
      cmaDailyPre: cmaDailyPre, cmaDailyAfter: cmaDailyAfter,
      cmaCompoundPreDiff: cmaDailyPre - cmaSimplePre,
      cmaCompoundAfterDiff: cmaDailyAfter - cmaSimpleAfter,
      cmaPre: cmaPre, cmaAfter: cmaAfter, cmaEff: cmaEff,
      pickParking: pickParking, pickCma: pickCma, pickSplit: pickSplit,
      winner: winner, winnerAfter: winnerAfter, winnerPick: winnerPick
    };
  }

  /* ============================================================
   * ⑥ 연차수당 · 퇴직금 · 실업급여 계산기 (2026~2027 기준)
   *  - 연차수당 = 미사용 일수 × 1일 통상임금 (월 통상임금 ÷ 209 × 8)
   *  - 퇴직금 = 기준임금 × 30 × 재직일수 ÷ 365
   *      평균임금 = 퇴직 전 3개월 임금총액 ÷ 3개월 총일수(89~92)
   *      평균임금 < 통상임금이면 통상임금 적용 (근로기준법 제2조 제2항)
   *      정기상여금·전년도 미사용 연차수당은 × 3/12만 산입
   *  - 실업급여 = 1일 구직급여 × 소정급여일수
   *      기초일액 = min(평균임금·통상임금 중 큰 금액, 기초일액 상한)
   *      1일 구직급여 = max(하한, min(상한, 기초일액 × 60%))
   *      2026년: 하한 66,048 / 상한 68,100 (기초일액 상한 113,500)
   *      2027년: 하한 68,480 확정 / 상한 미정 — 현행 유지 시 하한 우선, 정부안 약 70,534
   * ============================================================ */
  var LEAVE_BASE = {
    MONTHLY_HOURS: 209,
    DAILY_HOURS: 8,
    PERIOD_DAYS: 92,
    UI: {
      2026: { lower: 66048, upper: 68100, baseCap: 113500 },
      2027: { lower: 68480, upperLegacy: 68100, upperPlan: 70534 }
    }
  };
  var UI_DAYS = {
    under50: { lt1: 120, y1to3: 150, y3to5: 180, y5to10: 210, ge10: 240 },
    over50: { lt1: 120, y1to3: 180, y3to5: 210, y5to10: 240, ge10: 270 }
  };
  var UI_TENURE_LABEL = {
    lt1: '1년 미만', y1to3: '1년~3년 미만', y3to5: '3년~5년 미만', y5to10: '5년~10년 미만', ge10: '10년 이상'
  };

  function dailyOrdinaryWage(monthlyOrdinary) {
    return Math.max(0, toNum(monthlyOrdinary)) / LEAVE_BASE.MONTHLY_HOURS * LEAVE_BASE.DAILY_HOURS;
  }

  function calcAnnualLeave(input) {
    var hourlyMode = input.mode === 'hourly';
    var monthlyWage = Math.max(0, toNum(input.monthlyWage));
    var hourlyInput = Math.max(0, toNum(input.hourlyWage));
    var dailyHours = clamp(toNum(input.dailyHours) || LEAVE_BASE.DAILY_HOURS, 1, 12);
    var unusedDays = clamp(toNum(input.unusedDays), 0, 60);
    var hourly, daily;
    if (hourlyMode) {
      hourly = hourlyInput;
      daily = hourly * dailyHours;
    } else {
      hourly = monthlyWage / LEAVE_BASE.MONTHLY_HOURS;
      daily = hourly * LEAVE_BASE.DAILY_HOURS;
    }
    return {
      mode: hourlyMode ? 'hourly' : 'monthly', monthlyWage: monthlyWage, hourlyInput: hourlyInput,
      dailyHours: dailyHours, unusedDays: unusedDays,
      hourly: hourly, daily: daily, amount: roundWon(daily * unusedDays)
    };
  }

  function calcSeverance(input) {
    var days = Math.max(0, Math.floor(toNum(input.serviceDays)));
    var wage3m = Math.max(0, toNum(input.wage3m));
    var periodDays = clamp(Math.floor(toNum(input.periodDays)) || LEAVE_BASE.PERIOD_DAYS, 28, 92);
    var monthlyOrdinary = Math.max(0, toNum(input.monthlyOrdinary));
    var includeExtras = !!input.includeExtras;
    var bonus12m = includeExtras ? Math.max(0, toNum(input.bonus12m)) : 0;
    var prevLeavePay = includeExtras ? Math.max(0, toNum(input.prevLeavePay)) : 0;
    var bonusAdded = bonus12m * 3 / 12;
    var leaveAdded = prevLeavePay * 3 / 12;
    var totalWage = wage3m + bonusAdded + leaveAdded;
    var avgDaily = periodDays > 0 ? totalWage / periodDays : 0;
    var ordinaryDaily = dailyOrdinaryWage(monthlyOrdinary);
    var useOrdinary = ordinaryDaily > avgDaily;
    var appliedDaily = useOrdinary ? ordinaryDaily : avgDaily;
    var severance = roundWon(appliedDaily * 30 * days / 365);
    var severanceAvgOnly = roundWon(avgDaily * 30 * days / 365);
    return {
      serviceDays: days, serviceYears: days / 365, wage3m: wage3m,
      periodDays: periodDays, monthlyOrdinary: monthlyOrdinary,
      includeExtras: includeExtras, bonus12m: bonus12m, prevLeavePay: prevLeavePay,
      bonusAdded: bonusAdded, leaveAdded: leaveAdded, totalWage: totalWage,
      avgDaily: avgDaily, ordinaryDaily: ordinaryDaily,
      useOrdinary: useOrdinary, appliedDaily: appliedDaily,
      severance: severance, severanceAvgOnly: severanceAvgOnly,
      diff: severance - severanceAvgOnly, eligible: days >= 365
    };
  }

  function calcUnemployment(input) {
    var year = Number(input.year) === 2027 ? 2027 : 2026;
    var monthlyAvg = Math.max(0, toNum(input.monthlyAvg));
    var age = clamp(Math.floor(toNum(input.age) || 0), 0, 99);
    var senior = age >= 50;
    var tenureKey = UI_DAYS.under50[input.tenure] != null ? input.tenure : 'y1to3';
    var scenario = input.upperScenario === 'plan' ? 'plan' : 'legacy';
    var periodDays = LEAVE_BASE.PERIOD_DAYS;

    var avgDaily = monthlyAvg * 3 / periodDays;
    var ordinaryDaily = dailyOrdinaryWage(monthlyAvg);
    var baseRaw = Math.max(avgDaily, ordinaryDaily);
    var usedOrdinary = ordinaryDaily >= avgDaily;

    var lower, upperNominal, baseCap;
    if (year === 2026) {
      lower = LEAVE_BASE.UI[2026].lower;
      upperNominal = LEAVE_BASE.UI[2026].upper;
      baseCap = LEAVE_BASE.UI[2026].baseCap;
    } else {
      lower = LEAVE_BASE.UI[2027].lower;
      if (scenario === 'plan') {
        upperNominal = LEAVE_BASE.UI[2027].upperPlan;
        baseCap = upperNominal / 0.6;
      } else {
        upperNominal = LEAVE_BASE.UI[2027].upperLegacy;
        baseCap = LEAVE_BASE.UI[2026].baseCap;
      }
    }
    // 하한이 상한보다 높으면(2027 현행 유지) 법 제46조 제2항에 따라 하한을 적용한다.
    var effectiveUpper = Math.max(upperNominal, lower);
    var baseCapped = Math.min(baseRaw, baseCap);
    var dailyRaw = baseCapped * 0.6;
    var daily = monthlyAvg > 0 ? roundWon(clamp(dailyRaw, lower, effectiveUpper)) : 0;

    var avgBaseCapped = Math.min(avgDaily, baseCap);
    var avgOnlyRaw = avgBaseCapped * 0.6;
    var avgOnlyDaily = monthlyAvg > 0 ? roundWon(clamp(avgOnlyRaw, lower, effectiveUpper)) : 0;

    var benefitDays = UI_DAYS[senior ? 'over50' : 'under50'][tenureKey];
    var total = daily * benefitDays;
    var avgOnlyTotal = avgOnlyDaily * benefitDays;

    return {
      year: year, monthlyAvg: monthlyAvg, age: age, senior: senior,
      tenureKey: tenureKey, tenureLabel: UI_TENURE_LABEL[tenureKey],
      scenario: scenario, periodDays: periodDays,
      avgDaily: avgDaily, ordinaryDaily: ordinaryDaily, usedOrdinary: usedOrdinary,
      baseRaw: baseRaw, baseCap: baseCap, baseCapped: baseCapped, baseCapApplied: baseRaw > baseCap,
      lower: lower, upperNominal: upperNominal, effectiveUpper: effectiveUpper,
      dailyRaw: dailyRaw, daily: daily,
      dailyByFloor: monthlyAvg > 0 && dailyRaw <= lower,
      dailyByCeil: monthlyAvg > 0 && dailyRaw >= effectiveUpper,
      avgOnlyDaily: avgOnlyDaily, benefitDays: benefitDays,
      total: total, avgOnlyTotal: avgOnlyTotal, diffTotal: total - avgOnlyTotal
    };
  }

  root.TaxCalc = {
    INSURANCE: INSURANCE,
    PENSION_BASE_MIN: PENSION_BASE_MIN,
    PENSION_BASE_MAX: PENSION_BASE_MAX,
    calcInsurance: calcInsurance,
    calcIncomeTax: calcIncomeTax,
    calcPaycheck: calcPaycheck,
    calcRentCredit: calcRentCredit,
    calcPensionCredit: calcPensionCredit,
    calcYearend: calcYearend,
    calcModucard: calcModucard,
    MODUCARD_RATES: MODUCARD_RATES,
    MODUCARD_BASE: MODUCARD_BASE,
    cartaxUnitRate: cartaxUnitRate,
    cartaxAgeReduction: cartaxAgeReduction,
    calcCartax: calcCartax,
    LATE_SCHEDULE: LATE_SCHEDULE,
    PARKING_TAX_GENERAL: PARKING_TAX_GENERAL,
    calcParking: calcParking,
    LEAVE_BASE: LEAVE_BASE,
    UI_DAYS: UI_DAYS,
    UI_TENURE_LABEL: UI_TENURE_LABEL,
    calcAnnualLeave: calcAnnualLeave,
    calcSeverance: calcSeverance,
    calcUnemployment: calcUnemployment
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
