/*!
 * 2027 월급·절세·재테크 6종 통합 계산기 — 화면 동작
 * 계산 로직은 assets/calculators.js (window.TaxCalc)
 */
(function () {
  'use strict';

  var C = window.TaxCalc;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var fmt = function (n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); };
  var won = function (n) { return fmt(n) + '원'; };
  var fmt2 = function (n) {
    var v = Number(n) || 0;
    return v.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  var pct = function (r) {
    var v = Math.round(r * 1000) / 10;
    return (Number.isInteger(v) ? v : v.toFixed(1)) + '%';
  };
  var pct2 = function (r) {
    var v = Math.round(r * 10000) / 100;
    if (Number.isInteger(v)) return String(v) + '%';
    return v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '') + '%';
  };
  var rate2 = function (r) {
    return (Math.round(r * 10000) / 100).toFixed(2) + '%';
  };
  var signed = function (n, unit) {
    var v = Math.round(Number(n) || 0);
    return (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v)) + (unit == null ? '원' : unit);
  };
  var man = function (v) {
    var m = v / 10000;
    return (Math.abs(m - Math.round(m)) < 1e-9 ? String(Math.round(m)) : m.toFixed(1)) + '만';
  };

  /* ---------- 숫자 입력: 콤마 서식 + 커서 유지 ---------- */
  function readNum(id) {
    var el = $('#' + id);
    if (!el) return 0;
    var d = String(el.value).replace(/[^0-9]/g, '');
    return d ? Number(d) : 0;
  }
  function readDec(id) {
    var el = $('#' + id);
    if (!el) return 0;
    var v = String(el.value).replace(/[^0-9.]/g, '');
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function formatDecimal(el) {
    var raw = String(el.value).replace(/[^0-9.]/g, '');
    var parts = raw.split('.');
    var out = parts.shift();
    if (parts.length) out += '.' + parts.join('').slice(0, 2);
    if (el.value !== out) el.value = out;
  }
  function setNum(id, value) {
    var el = $('#' + id);
    if (!el) return;
    el.value = value ? fmt(value) : '';
  }
  function formatCaret(el) {
    var raw = el.value;
    var caret = typeof el.selectionStart === 'number' ? el.selectionStart : raw.length;
    var digitsBefore = raw.slice(0, caret).replace(/[^0-9]/g, '').length;
    var maxLen = Number(el.getAttribute('data-maxlen') || 9);
    var digits = raw.replace(/[^0-9]/g, '').slice(0, maxLen);
    var formatted = digits ? Number(digits).toLocaleString('ko-KR') : '';
    el.value = formatted;
    var pos = formatted.length;
    if (digitsBefore === 0) {
      pos = 0;
    } else {
      var count = 0;
      for (var i = 0; i < formatted.length; i++) {
        if (/[0-9]/.test(formatted[i])) {
          count++;
          if (count === digitsBefore) { pos = i + 1; break; }
        }
      }
    }
    try { el.setSelectionRange(pos, pos); } catch (e) { /* noop */ }
  }

  /* ---------- diff 색상/기호 ---------- */
  function setDiffCell(el, value, upIsGood) {
    if (!el) return;
    el.textContent = signed(value);
    el.classList.remove('good', 'bad', 'zero');
    if (value === 0) el.classList.add('zero');
    else el.classList.add((value > 0) === upIsGood ? 'good' : 'bad');
  }
  function setWarnBox(el, messages) {
    if (!el) return;
    if (!messages || !messages.length) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    el.hidden = false;
    el.innerHTML = '';
    var strong = document.createElement('strong');
    strong.textContent = '확인해 주세요';
    el.appendChild(strong);
    var ul = document.createElement('ul');
    messages.forEach(function (msg) {
      var li = document.createElement('li');
      li.textContent = msg;
      ul.appendChild(li);
    });
    el.appendChild(ul);
  }

  /* ============================================================
   * ① 4대보험·실수령액
   * ============================================================ */
  function renderPay() {
    var salary = readNum('pay-salary');
    var dependents = Number($('#pay-dependents').value);
    var children = Number($('#pay-children').value);
    var r = C.calcPaycheck(salary, dependents, children);
    var i26 = r.ins2026, i27 = r.ins2027, t26 = r.tax2026, t27 = r.tax2027, d = r.diff;

    $('#pay-hero-net').textContent = won(t27.netMonthly);
    var heroSub;
    if (salary <= 0) {
      heroSub = '세전 월급을 입력하면 2026년과 2027년을 비교해 드려요.';
    } else if (d.netMonthly === 0) {
      heroSub = '2026년 ' + won(t26.netMonthly) + '과 같아요.';
    } else if (d.netMonthly < 0) {
      heroSub = '2026년 ' + won(t26.netMonthly) + '보다 월 ' + fmt(-d.netMonthly) + '원 적어요 (연 ' + fmt(Math.abs(d.netAnnual)) + '원)';
    } else {
      heroSub = '2026년 ' + won(t26.netMonthly) + '보다 월 ' + fmt(d.netMonthly) + '원 많아요 (연 ' + fmt(Math.abs(d.netAnnual)) + '원)';
    }
    $('#pay-hero-sub').textContent = heroSub;

    $('#pay-ins-2026').textContent = won(i26.total);
    $('#pay-ins-2027').textContent = won(i27.total);
    var diffEl = $('#pay-ins-diff');
    diffEl.textContent = signed(d.total);
    diffEl.classList.remove('good', 'bad', 'zero');
    diffEl.classList.add(d.total === 0 ? 'zero' : (d.total > 0 ? 'bad' : 'good'));
    $('#pay-ins-diff-annual').textContent = '연 ' + signed(d.totalAnnual);

    var rows = [
      ['pension', i26.pension, i27.pension, d.pension],
      ['health', i26.health, i27.health, d.health],
      ['ltc', i26.ltc, i27.ltc, d.ltc],
      ['emp', i26.employment, i27.employment, d.employment]
    ];
    rows.forEach(function (row) {
      var key = row[0];
      $('#pay-' + key + '-26').textContent = won(row[1]);
      $('#pay-' + key + '-27').textContent = won(row[2]);
      setDiffCell($('#pay-' + key + '-diff'), row[3], false);
    });
    $('#pay-total-26').textContent = won(i26.total);
    $('#pay-total-27').textContent = won(i27.total);
    setDiffCell($('#pay-total-diff'), d.total, false);

    $('#pay-net-gross-26').textContent = won(salary);
    $('#pay-net-gross-27').textContent = won(salary);
    $('#pay-net-ins-26').textContent = '−' + won(i26.total);
    $('#pay-net-ins-27').textContent = '−' + won(i27.total);
    setDiffCell($('#pay-net-ins-diff'), d.total, false);
    $('#pay-net-tax-26').textContent = '−' + won(t26.monthlyTax);
    $('#pay-net-tax-27').textContent = '−' + won(t27.monthlyTax);
    setDiffCell($('#pay-net-tax-diff'), t27.monthlyTax - t26.monthlyTax, false);
    $('#pay-net-total-26').textContent = won(t26.netMonthly);
    $('#pay-net-total-27').textContent = won(t27.netMonthly);
    setDiffCell($('#pay-net-total-diff'), d.netMonthly, true);

    var capNote;
    if (salary > C.PENSION_BASE_MAX) {
      capNote = '입력한 월급이 국민연금 기준소득월액 상한 659만 원을 넘어, 국민연금은 659만 원 기준으로 계산했어요(2026.7~2027.6 상한).';
    } else if (salary > 0 && salary < C.PENSION_BASE_MIN) {
      capNote = '입력한 월급이 국민연금 기준소득월액 하한 41만 원보다 낮아, 국민연금은 41만 원 기준으로 계산했어요.';
    } else {
      capNote = '국민연금은 기준소득월액 상한 659만 원·하한 41만 원(2026.7~2027.6)을 적용했어요.';
    }
    if (children > Math.max(0, dependents - 1)) {
      capNote += ' 자녀 수는 부양가족 수(본인 제외) 범위 안에서만 반영했어요.';
    }
    $('#pay-cap-note').textContent = capNote;
  }

  /* ============================================================
   * ② 월세·연금 세액공제
   * ============================================================ */
  function renderYearend() {
    var yearEl = $('input[name="ye-year"]:checked');
    var year = yearEl ? Number(yearEl.value) : 2026;
    var input = {
      year: year,
      salary: readNum('ye-salary') * 10000,
      monthlyRent: readNum('ye-rent'),
      youth: $('#ye-youth').checked,
      pensionSavings: readNum('ye-pension') * 10000,
      irp: readNum('ye-irp') * 10000,
      isa: readNum('ye-isa') * 10000
    };
    var r = C.calcYearend(input);
    var rent = r.rent, pen = r.pension;

    $('#ye-hero-label').textContent = year + '년 귀속 예상 환급액 (지방소득세 포함)';
    $('#ye-hero-total').textContent = won(r.total);
    $('#ye-hero-sub').textContent = '국세 ' + won(r.totalNat) + ' + 지방소득세 ' + won(r.totalLocal);

    // 월세
    $('#ye-rent-used').textContent = won(rent.appliedRent);
    var usedSub;
    if (!rent.eligible) usedSub = '총급여 8,000만 원 초과로 월세 세액공제 대상이 아니에요';
    else if (rent.annualRent <= 0) usedSub = '월세를 입력해 주세요';
    else if (rent.capped) usedSub = '연 ' + won(rent.annualRent) + ' 중 한도 ' + won(rent.limit) + ' 적용';
    else usedSub = '연 ' + won(rent.annualRent) + ' 전액 · 한도 ' + won(rent.limit) + ' 이내';
    $('#ye-rent-used-sub').textContent = usedSub;
    $('#ye-rent-rate').textContent = rent.eligible && rent.appliedRent > 0 ? pct(rent.rate) : '0%';
    $('#ye-rent-rate-v').textContent = rent.eligible && rent.appliedRent > 0 ? pct(rent.rate) : '0%';
    $('#ye-rent-rate-sub').textContent = rent.rateReason || '총급여 8,000만 원 초과 · 대상 아님';
    $('#ye-rent-nat').textContent = won(rent.creditNat);
    $('#ye-rent-total').textContent = won(rent.creditTotal);

    // 연금저축·IRP
    $('#ye-pen-used').textContent = won(pen.totalUsed);
    var penSub = '연금저축 ' + won(pen.pensionUsed) + ' + IRP ' + won(pen.irpUsed) + ' + ISA 전환 ' + won(pen.isaUsed);
    if (pen.overPension) penSub += ' (연금저축 600만 원 한도 적용)';
    if (pen.overIrp) penSub += ' (IRP 한도 초과분 제외)';
    if (pen.overIsa) penSub += ' (ISA 전환 300만 원 한도 적용)';
    $('#ye-pen-used-sub').textContent = penSub;
    var penRatePill, penRateSub;
    if (pen.youthIrpBoost) {
      penRatePill = '16.5%';
      penRateSub = '청년 IRP ' + won(pen.irpUsed) + '은 국세 15%, 나머지는 국세 12% (지방소득세 포함 16.5% / 13.2%)';
    } else if (pen.lowIncome) {
      penRatePill = '16.5%';
      penRateSub = '국세 15% + 지방소득세 1.5% = 16.5%';
    } else {
      penRatePill = '13.2%';
      penRateSub = '국세 12% + 지방소득세 1.2% = 13.2%';
    }
    $('#ye-pen-rate').textContent = penRatePill;
    $('#ye-pen-rate-v').textContent = penRatePill;
    $('#ye-pen-rate-sub').textContent = penRateSub;
    $('#ye-pen-nat').textContent = won(pen.creditNat);
    $('#ye-pen-total').textContent = won(pen.creditTotal);

    // 주의 안내
    var warns = [];
    if (input.salary <= 0) warns.push('연간 총급여를 입력해 주세요.');
    if (input.salary > 80000000) warns.push('총급여가 8,000만 원을 넘어 월세 세액공제 대상이 아니에요. 연금계좌 세액공제는 13.2%(지방소득세 포함)로 계산했어요.');
    if (input.youth && year === 2026) warns.push('청년 우대(월세 17%·청년 IRP 16.5%)는 2027년 지급·납입분부터 적용돼요. 2026년 귀속에는 반영되지 않아요.');
    if (pen.overPension || pen.overIrp || pen.overIsa) warns.push('연금저축 600만 + IRP 300만(합계 900만) · ISA 만기 전환 300만 원을 넘는 납입액은 세액공제에서 제외했어요.');
    if (rent.monthlyRent > 0 && input.salary > 0 && input.salary <= 80000000 && rent.annualRent > rent.limit) {
      warns.push(year + '년 귀속 월세 한도는 연 ' + won(rent.limit) + '이에요. 한도를 넘는 ' + won(rent.annualRent - rent.limit) + '은 공제 대상이 아니에요.');
    }
    setWarnBox($('#ye-warn'), warns);

    // 연도 비교
    var cmp = $('#ye-cmp-text');
    if (r.diffToOther > 0) {
      cmp.textContent = '같은 조건을 ' + r.otherYear + '년 귀속으로 계산하면 ' + won(r.otherTotal) + '으로 ' + fmt(r.diffToOther) + '원 더 받아요.';
    } else if (r.diffToOther < 0) {
      cmp.textContent = '같은 조건을 ' + r.otherYear + '년 귀속으로 계산하면 ' + won(r.otherTotal) + '으로 ' + fmt(-r.diffToOther) + '원 적어요.';
    } else {
      cmp.textContent = '같은 조건의 ' + r.otherYear + '년 귀속 환급액도 ' + won(r.otherTotal) + '으로 같아요.';
    }
  }

  /* ============================================================
   * ③ 모두의카드
   * ============================================================ */
  var SCHEME_LABEL = {
    basic: '기본형(정률형)',
    general: '일반형(정액형)',
    plus: '플러스형(정액형)',
    none: '해당 없음'
  };

  function renderModucardBaseTable() {
    var tbody = $('#mc-base-table tbody');
    if (!tbody) return;
    var current = $('#mc-region').value;
    tbody.innerHTML = '';
    Object.keys(C.MODUCARD_BASE).forEach(function (key) {
      var r = C.MODUCARD_BASE[key];
      var tr = document.createElement('tr');
      if (key === current) tr.className = 'is-current';
      var th = document.createElement('th');
      th.scope = 'row';
      th.textContent = r.label;
      tr.appendChild(th);
      ['general', 'youth', 'family'].forEach(function (g) {
        var td = document.createElement('td');
        td.innerHTML = '<span class="nw">' + man(r[g][0]) + '</span> / <span class="nw">' + man(r[g][1]) + ' 원</span>';
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function renderModucard() {
    var input = {
      region: $('#mc-region').value,
      type: $('#mc-type').value,
      total: readNum('mc-total'),
      rides: readNum('mc-rides'),
      peak: readNum('mc-peak'),
      highFare: readNum('mc-high')
    };
    var r = C.calcModucard(input);

    $('#mc-type-hint').textContent = r.typeDesc + ' · 평소 ' + pct(r.normalRate) + ' · 시차 ' + pct(r.peakRate);

    var warns = [];
    if (!r.eligible) {
      warns.push('월 15회 미만(현재 ' + r.rides + '회)이면 그 달 환급은 0원이고 이월되지 않아요(가입 첫 달만 예외). 아래 세 방식의 금액은 15회를 채웠을 때 기준이에요.');
    }
    if (input.peak > r.total && r.total > 0) warns.push('시차시간대 승차분은 월 교통비 총액을 넘을 수 없어 총액 기준으로 계산했어요.');
    if (input.highFare > r.total && r.total > 0) warns.push('3,000원 이상 통행 금액은 월 교통비 총액을 넘을 수 없어 총액 기준으로 계산했어요.');
    if (r.total <= 0) warns.push('월 교통비 총액을 입력해 주세요.');
    setWarnBox($('#mc-warn'), warns);

    // 방식별 카드
    var basicAmt = r.eligible ? r.basic : r.basicRaw;
    var generalAmt = r.eligible ? r.general : r.generalRaw;
    var plusAmt = r.eligible ? r.plus : r.plusRaw;

    $('#mc-basic-amt').textContent = won(basicAmt);
    $('#mc-general-amt').textContent = won(generalAmt);
    $('#mc-plus-amt').textContent = won(plusAmt);

    var peakPart = r.peak > 0
      ? ' + 시차 ' + won(r.peak) + ' × ' + pct(r.peakRate)
      : '';
    $('#mc-basic-sub').textContent = won(r.total - r.peak) + ' × ' + pct(r.normalRate) + peakPart;
    $('#mc-general-sub').textContent = won(r.lowFare) + ' − 기준 ' + won(r.baseGeneral) + (r.highFare > 0 ? ' (3,000원 이상 제외)' : '');
    $('#mc-plus-sub').textContent = won(r.total) + ' − 기준 ' + won(r.basePlus);

    $$('#mc-schemes .scheme').forEach(function (card) {
      var key = card.getAttribute('data-scheme');
      var isWin = r.eligible && r.winner === key;
      card.classList.toggle('win', isWin);
      var badge = $('.scheme-badge', card);
      if (badge) badge.hidden = !isWin;
    });

    // 히어로
    $('#mc-hero-amt').textContent = won(r.winnerAmt);
    var heroSub;
    if (!r.eligible) {
      heroSub = '월 15회 미만이라 지금은 환급 0원이에요.';
    } else if (r.winner === 'none') {
      heroSub = '이용금액이 기준금액보다 적어 환급액이 없어요 · 실질 부담 ' + won(r.total);
    } else {
      heroSub = SCHEME_LABEL[r.winner] + '이 적용돼요 · 실질 부담 ' + won(r.burden);
    }
    $('#mc-hero-sub').textContent = heroSub;

    // 시차 비교
    $('#mc-peak-none').textContent = won(r.basicNoPeak);
    $('#mc-peak-now').textContent = won(r.basicRaw);
    $('#mc-peak-all').textContent = won(r.basicAllPeak);
    var share = r.total > 0 ? Math.round((r.peak / r.total) * 100) : 0;
    $('#mc-peak-now-sub').textContent = won(r.peak) + ' (' + share + '%)';

    renderModucardBaseTable();
  }

  /* ============================================================
   * ④ 자동차세·연납
   * ============================================================ */
  function renderCartax() {
    var typeEl = $('input[name="ct-type"]:checked');
    var type = typeEl ? typeEl.value : 'car';
    var isEV = type === 'ev';
    var ageSelect = $('#ct-age');

    $('#ct-cc-field').hidden = isEV;
    $('#ct-age-field').hidden = isEV;

    var r = C.calcCartax({
      vehicleType: type,
      cc: readNum('ct-cc'),
      age: Number(ageSelect.value)
    });

    $('#ct-hero-pay').textContent = won(r.janPay);
    var heroSub;
    if (!isEV && r.cc <= 0) {
      heroSub = '배기량을 입력하면 연세액과 1월 연납 할인을 계산해 드려요.';
    } else {
      heroSub = '연세액 ' + won(r.annualFormula) + '에서 ' + won(r.janDiscount) + '원(약 ' + pct2(r.janRate) + ') 할인';
    }
    $('#ct-hero-sub').textContent = heroSub;

    $('#ct-annual').textContent = won(r.annualFormula);
    $('#ct-half').textContent = won(r.halfBill);
    var discEl = $('#ct-discount');
    discEl.textContent = won(r.janDiscount);

    if (isEV) {
      $('#ct-unit-rate').textContent = '정액 10만 원';
      $('#ct-unit-sub').textContent = '전기·수소차 · 차령 경감 없음';
      $('#ct-reduce-sub').textContent = '전기·수소차 · 경감 없음';
    } else {
      var bracket = r.cc <= 1000 ? '1,000cc 이하' : r.cc <= 1600 ? '1,000cc 초과~1,600cc 이하' : '1,600cc 초과';
      $('#ct-unit-rate').textContent = won(r.unitRate).replace('원', '원/cc');
      $('#ct-unit-sub').textContent = bracket + ' · ' + r.unitRate + '원/cc';
      $('#ct-reduce-sub').textContent = r.age + '년 · ' + r.reductionPct + '% 경감';
      var ccHint = $('#ct-cc-hint');
      if (ccHint) {
        ccHint.textContent = '1,000cc 이하 80원 · 1,600cc 이하 140원 · 1,600cc 초과 200원 / cc'
          + (r.cc > 0 ? ' (현재 ' + bracket + ' → ' + r.unitRate + '원/cc)' : '');
      }
    }

    $('#ct-base-before').textContent = won(r.baseTaxBefore);
    var reducedAmt = r.baseTaxBefore - r.baseTax;
    $('#ct-reduce').textContent = reducedAmt > 0 ? '−' + won(reducedAmt) : '0원';
    $('#ct-base-after').textContent = won(r.baseTax);
    $('#ct-edu').textContent = won(r.educationTax);
    $('#ct-annual-formula').textContent = won(r.annualFormula);
    $('#ct-annual-billed').textContent = won(r.annualBilled);
    $('#ct-jan-rate-sub').textContent = '2~12월 334일분 × 5% = 약 ' + pct2(r.janRate);
    $('#ct-jan-discount').textContent = '−' + won(r.janDiscount);
    $('#ct-jan-pay').textContent = won(r.janPay);

    var tbody = $('#ct-schedule-body');
    tbody.innerHTML = '';
    r.schedule.forEach(function (s, idx) {
      var tr = document.createElement('tr');
      if (idx === 0) tr.className = 'hl';
      var th = document.createElement('th');
      th.scope = 'row';
      th.textContent = s.name;
      var td1 = document.createElement('td'); td1.textContent = s.period;
      var td2 = document.createElement('td'); td2.textContent = '약 ' + pct2(s.rate);
      var td3 = document.createElement('td'); td3.textContent = won(s.pay);
      tr.appendChild(th); tr.appendChild(td1); tr.appendChild(td2); tr.appendChild(td3);
      tbody.appendChild(tr);
    });
  }

  /* ============================================================
   * ⑤ 파킹통장·CMA 실효금리 & 세후 이자
   * ============================================================ */
  function renderParking() {
    var termUnitEl = $('input[name="pk-term-unit"]:checked');
    var termUnit = termUnitEl ? termUnitEl.value : 'day';
    var taxEl = $('#pk-tax');
    var input = {
      principal: readNum('pk-principal'),
      termValue: readNum('pk-term'),
      termUnit: termUnit,
      baseRate: readDec('pk-base'),
      bonusRate: readDec('pk-bonus'),
      bonusLimit: readNum('pk-limit'),
      cmaRate: readDec('pk-cma'),
      cmaDaily: $('#pk-daily').checked,
      taxRate: taxEl ? Number(taxEl.value) : 15.4
    };
    var r = C.calcParking(input);

    $('#pk-term-suffix').textContent = termUnit === 'month' ? '개월' : '일';

    // 히어로 — 가장 유리한 배치
    $('#pk-hero-amt').textContent = won(r.winnerAfter);
    var heroSub;
    if (r.principal <= 0) heroSub = '예치 금액을 입력해 주세요.';
    else if (r.termDays <= 0) heroSub = '예치 기간을 입력해 주세요.';
    else if (r.winner === 'none') heroSub = '적용 금리가 0이라 이자가 없어요.';
    else heroSub = r.winnerPick.label + ' · 세전 ' + won(r.winnerPick.pre) + ' · 실효 ' + rate2(r.winnerPick.eff);
    $('#pk-hero-sub').textContent = heroSub;

    // 요약 3칸
    $('#pk-eff').textContent = rate2(r.parkingEff);
    $('#pk-eff-sub').textContent = r.limit > 0
      ? man(r.highAmount) + ' ' + rate2(r.highRate) + ' · 초과 ' + rate2(r.baseRate)
      : rate2(r.baseRate) + ' (우대 한도 0원)';
    $('#pk-park-after').textContent = won(r.parkingAfter);
    $('#pk-park-after-sub').textContent = '세전 ' + won(r.parkingPre);
    $('#pk-cma-after').textContent = won(r.cmaAfter);
    $('#pk-cma-after-sub').textContent = '세전 ' + won(r.cmaPre) + ' · ' + (r.cmaDaily ? '일복리' : '단리');

    // 파킹통장 구간별
    var daysTxt = r.termUnit === 'month'
      ? r.termValue + '개월(약 ' + r.termDays + '일)'
      : r.termDays + '일';
    $('#pk-park-pill').textContent = '실효 ' + rate2(r.parkingEff);
    $('#pk-high-sub').textContent = fmt(r.highAmount) + '원 × ' + rate2(r.highRate);
    $('#pk-low-sub').textContent = fmt(r.lowAmount) + '원 × ' + rate2(r.baseRate);
    $('#pk-high-amt').textContent = won(r.highInterest);
    $('#pk-low-amt').textContent = won(r.lowInterest);
    $('#pk-pre-sub').textContent = daysTxt + ' · 단리';
    $('#pk-park-pre').textContent = won(r.parkingPre);
    $('#pk-tax-sub').textContent = pct2(r.taxRate) + (r.taxRate === 0 ? ' (비과세)' : '');
    $('#pk-park-tax').textContent = (r.taxRate > 0 ? '−' : '') + won(r.parkingPre - r.parkingAfter);
    $('#pk-park-after2').textContent = won(r.parkingAfter);

    // CMA 단리 vs 일복리
    $('#pk-cma-pill').textContent = r.cmaDaily ? '일복리 적용' : '단리 적용';
    $('#pk-cma-simple-sub').textContent = '세전 ' + won(r.cmaSimplePre);
    $('#pk-cma-daily-sub').textContent = '세전 ' + won(r.cmaDailyPre);
    $('#pk-cma-simple').textContent = won(r.cmaSimpleAfter);
    $('#pk-cma-daily').textContent = won(r.cmaDailyAfter);
    $('#pk-cma-diff-sub').textContent = '세전 ' + signed(r.cmaCompoundPreDiff);
    var diffEl = $('#pk-cma-diff');
    diffEl.textContent = signed(r.cmaCompoundAfterDiff);
    diffEl.classList.remove('good', 'bad', 'zero');
    diffEl.classList.add(r.cmaCompoundAfterDiff > 0 ? 'good' : r.cmaCompoundAfterDiff < 0 ? 'bad' : 'zero');
    $('#pk-cma-total-sub').textContent = (r.cmaDaily ? '일복리' : '단리') + ' 기준 · 세전 ' + won(r.cmaPre);
    $('#pk-cma-total').textContent = won(r.cmaAfter);

    // 금액별 추천 배치
    $('#pk-pick-parking-sub').textContent = '실효 ' + rate2(r.pickParking.eff) + ' · 세전 ' + won(r.pickParking.pre);
    $('#pk-pick-cma-sub').textContent = rate2(r.cmaRate) + ' ' + (r.cmaDaily ? '일복리' : '단리') + ' · 세전 ' + won(r.pickCma.pre);
    var splitSub;
    if (r.pickSplit.highAmount <= 0) splitSub = '우대 한도 0원 · 전액 CMA와 같아요';
    else if (r.pickSplit.lowAmount <= 0) splitSub = '전액이 우대 한도 이내라 전액 파킹과 같아요';
    else splitSub = fmt(r.pickSplit.highAmount) + '원 파킹(' + rate2(r.pickSplit.highRate) + ') + ' + fmt(r.pickSplit.lowAmount) + '원 CMA(' + rate2(r.cmaRate) + ')';
    $('#pk-pick-split-sub').textContent = splitSub;
    $('#pk-pick-parking').textContent = won(r.pickParking.after);
    $('#pk-pick-cma').textContent = won(r.pickCma.after);
    $('#pk-pick-split').textContent = won(r.pickSplit.after);
    ['parking', 'cma', 'split'].forEach(function (key) {
      $('#pk-pick-' + key + '-row').classList.toggle('win', r.winner === key);
    });
    $('#pk-pick-note').textContent = r.winner === 'none'
      ? '예치 금액과 기간을 입력하면 세후 이자가 가장 큰 배치를 표시해요.'
      : '세후 이자 기준 가장 큰 금액은 "' + r.winnerPick.label + '"이에요. 예금자보호가 필요하면 은행·저축은행(1인당 1억 원) 비중을, CMA는 보호 여부(종금형만 O)를 확인하세요.';

    var warns = [];
    if (r.principal <= 0) warns.push('예치 금액을 입력해 주세요.');
    if (r.termDays <= 0) warns.push('예치 기간을 입력해 주세요.');
    if (input.bonusRate > 0 && r.limit <= 0) warns.push('우대 한도가 0원이면 우대금리가 적용되지 않아요.');
    if (input.bonusRate > 0 && r.principal > r.limit && r.limit > 0) warns.push('우대금리는 ' + won(r.limit) + '까지 적용되고, 초과분 ' + won(r.principal - r.limit) + '에는 기본금리 ' + rate2(r.baseRate) + '만 붙어요.');
    if (r.principal > 100000000) warns.push('예금자보호 한도(금융회사별 1인당 1억 원)를 넘는 ' + won(r.principal - 100000000) + '이 있어요. 회사를 나눠 예치하면 회사별 1억 원까지 보호돼요.');
    if (r.cmaDaily && r.termUnit === 'month' && r.termValue > 0) warns.push('개월 입력은 일수로 환산(1개월 ≈ 30.4일)해 계산했어요.');
    setWarnBox($('#pk-warn'), warns);
  }

  /* ============================================================
   * ⑥ 연차수당 · 퇴직금 · 실업급여
   * ============================================================ */
  function renderAnnualLeave() {
    var modeEl = $('input[name="al-mode"]:checked');
    var mode = modeEl ? modeEl.value : 'monthly';
    var hourlyMode = mode === 'hourly';
    $('#al-monthly-field').hidden = hourlyMode;
    $('#al-hourly-fields').hidden = !hourlyMode;
    $('#al-hourly-hint').hidden = !hourlyMode;

    var r = C.calcAnnualLeave({
      mode: mode,
      monthlyWage: readNum('al-monthly'),
      hourlyWage: readNum('al-hourly'),
      dailyHours: readNum('al-hours'),
      unusedDays: readNum('al-days')
    });

    $('#al-hero-amt').textContent = won(r.amount);
    $('#al-hero-sub').textContent = r.unusedDays > 0 && r.daily > 0
      ? '1일 통상임금 ' + fmt2(r.daily) + '원 × ' + r.unusedDays + '일'
      : '월 통상임금과 미사용 연차 일수를 입력해 주세요.';

    $('#al-hourly-out').textContent = won(r.hourly);
    $('#al-hourly-out-sub').textContent = fmt2(r.hourly) + '원';
    $('#al-daily-out').textContent = won(r.daily);
    $('#al-daily-out-sub').textContent = fmt2(r.daily) + '원';
    $('#al-days-out').textContent = r.unusedDays + '일';

    if (hourlyMode) {
      $('#al-wage-label').textContent = '시급 × 1일 소정근로시간';
      $('#al-wage-out').textContent = won(r.hourlyInput) + ' × ' + r.dailyHours + '시간';
      $('#al-hourly-formula').textContent = '입력한 시급 그대로';
      $('#al-daily-formula').textContent = '시급 × ' + r.dailyHours + '시간';
    } else {
      $('#al-wage-label').textContent = '월 통상임금';
      $('#al-wage-out').textContent = won(r.monthlyWage);
      $('#al-hourly-formula').textContent = '월 통상임금 ÷ 209';
      $('#al-daily-formula').textContent = '통상시급 × 8시간';
    }
    $('#al-hourly-row').textContent = fmt2(r.hourly) + '원';
    $('#al-daily-row').textContent = fmt2(r.daily) + '원';
    $('#al-days-row').textContent = r.unusedDays + '일';
    $('#al-total').textContent = won(r.amount);

    var warns = [];
    if (hourlyMode) {
      if (r.hourlyInput <= 0) warns.push('시급을 입력해 주세요.');
    } else if (r.monthlyWage <= 0) {
      warns.push('월 통상임금을 입력해 주세요.');
    }
    if (r.unusedDays <= 0) warns.push('미사용 연차 일수를 입력해 주세요.');
    if (r.unusedDays > 25) warns.push('연차는 1년에 최대 25일이에요. 입력한 일수가 실제 잔여 연차인지 확인해 주세요.');
    setWarnBox($('#al-warn'), warns);
  }

  function renderSeverance() {
    var includeExtras = $('#sv-extras').checked;
    $('#sv-extras-fields').hidden = !includeExtras;

    var periodInput = readNum('sv-period');
    var r = C.calcSeverance({
      serviceDays: readNum('sv-days'),
      wage3m: readNum('sv-wage3m'),
      periodDays: periodInput,
      monthlyOrdinary: readNum('sv-ordinary'),
      includeExtras: includeExtras,
      bonus12m: readNum('sv-bonus'),
      prevLeavePay: readNum('sv-leavepay')
    });

    $('#sv-tenure-hint').textContent = r.serviceDays > 0
      ? '약 ' + (Math.round(r.serviceYears * 10) / 10).toFixed(1) + '년 (365일 = 1년)' + (r.eligible ? '' : ' · 1년 미만은 지급 대상이 아니에요')
      : '365일 = 1년';

    var basisLabel = r.useOrdinary ? '통상임금' : '평균임금';
    $('#sv-hero-amt').textContent = won(r.severance);
    $('#sv-hero-sub').textContent = r.serviceDays > 0 && r.appliedDaily > 0
      ? basisLabel + ' ' + fmt2(r.appliedDaily) + '원 × 30일 × ' + fmt(r.serviceDays) + '/365'
      : '재직일수와 급여를 입력해 주세요.';

    $('#sv-avg-out').textContent = won(r.avgDaily);
    $('#sv-avg-out-sub').textContent = fmt2(r.avgDaily) + '원 · 3개월 임금 ÷ ' + r.periodDays;
    $('#sv-ord-out').textContent = won(r.ordinaryDaily);
    $('#sv-ord-out-sub').textContent = fmt2(r.ordinaryDaily) + '원';
    $('#sv-applied-out').textContent = basisLabel;
    if (Math.abs(r.ordinaryDaily - r.avgDaily) < 1e-9) $('#sv-applied-sub').textContent = '평균임금과 같아요';
    else $('#sv-applied-sub').textContent = r.useOrdinary ? '통상임금이 더 커요' : '평균임금이 더 커요';

    $('#sv-wage3m-out').textContent = won(r.wage3m);
    $('#sv-wage3m-sub').textContent = '기본급·수당 합계' + (r.includeExtras ? ' (+ 상여·연차수당 3/12)' : '');
    $('#sv-bonus-row').hidden = !r.includeExtras;
    $('#sv-leavepay-row').hidden = !r.includeExtras;
    $('#sv-bonus-sub').textContent = fmt(r.bonus12m) + '원 × 3/12';
    $('#sv-bonus-out').textContent = won(r.bonusAdded);
    $('#sv-leavepay-sub').textContent = fmt(r.prevLeavePay) + '원 × 3/12';
    $('#sv-leavepay-out').textContent = won(r.leaveAdded);
    $('#sv-totalwage-sub').textContent = '3개월 ' + r.periodDays + '일 기준';
    $('#sv-totalwage-out').textContent = won(r.totalWage);
    $('#sv-avg-sub').textContent = '임금총액 ÷ ' + r.periodDays + '일';
    $('#sv-avg-row').textContent = fmt2(r.avgDaily) + '원';
    $('#sv-ord-row').textContent = fmt2(r.ordinaryDaily) + '원';
    $('#sv-applied-row-sub').textContent = '적용: ' + basisLabel + ' (평균 vs 통상 중 큰 금액)';
    $('#sv-applied-row').textContent = fmt2(r.appliedDaily) + '원';
    $('#sv-formula').textContent = fmt2(r.appliedDaily) + ' × 30 × ' + fmt(r.serviceDays) + ' ÷ 365';
    $('#sv-total').textContent = won(r.severance);

    var diffBox = $('#sv-diff-box');
    if (r.diff > 0) {
      diffBox.hidden = false;
      $('#sv-diff-text').textContent = '평균임금만 쓰면 ' + won(r.severanceAvgOnly) + ' → 통상임금을 적용하면 ' + won(r.diff) + ' 더 받아요.';
    } else {
      diffBox.hidden = true;
    }

    var warns = [];
    if (r.serviceDays <= 0) warns.push('재직일수를 입력해 주세요.');
    if (r.serviceDays > 0 && !r.eligible) warns.push('계속근로 1년(365일) 미만은 퇴직금 지급 대상이 아니에요. 위 금액은 참고용이에요.');
    if (r.wage3m <= 0) warns.push('퇴직 전 3개월 급여 합계를 입력해 주세요.');
    if (periodInput > 92) warns.push('3개월 총일수는 89~92일 범위예요. 92일로 계산했어요.');
    if (periodInput > 0 && periodInput < 89) warns.push('3개월 총일수는 보통 89~92일이에요. 입력값을 다시 확인해 주세요.');
    if (r.includeExtras && (r.bonus12m > 0 || r.prevLeavePay > 0) === false) {
      // 값이 비어 있으면 안내만 — 별도 오류 아님
    }
    setWarnBox($('#sv-warn'), warns);
  }

  function renderUnemployment() {
    var yearEl = $('input[name="ue-year"]:checked');
    var year = yearEl ? Number(yearEl.value) : 2026;
    var age = readNum('ue-age');
    $('#ue-scenario-field').hidden = year !== 2027;

    var r = C.calcUnemployment({
      year: year,
      monthlyAvg: readNum('ue-salary'),
      age: age,
      tenure: $('#ue-tenure').value,
      upperScenario: $('#ue-upper').value
    });

    $('#ue-hero-total').textContent = won(r.total);
    $('#ue-hero-sub').textContent = r.total > 0
      ? '1일 ' + won(r.daily) + ' × ' + r.benefitDays + '일'
      : '퇴직 전 3개월 월평균 급여를 입력해 주세요.';

    $('#ue-daily-out').textContent = won(r.daily);
    var dailyTag = '기초일액의 60%';
    if (r.daily > 0 && r.dailyByFloor) dailyTag = '하한 적용';
    else if (r.daily > 0 && r.dailyByCeil) dailyTag = '상한 적용';
    $('#ue-daily-out-sub').textContent = dailyTag;
    $('#ue-days-out').textContent = r.benefitDays + '일';
    $('#ue-days-out-sub').textContent = (r.senior ? '50세 이상' : '50세 미만') + ' · ' + r.tenureLabel;
    $('#ue-base-out').textContent = won(r.baseCapped);
    var baseTag = '평균·통상 중 큰 금액';
    if (r.monthlyAvg > 0) {
      if (r.baseCapApplied) baseTag = '상한 적용 · ' + (r.usedOrdinary ? '통상임금 기준' : '평균임금 기준');
      else baseTag = (r.usedOrdinary ? '통상임금 기준' : '평균임금 기준');
    }
    $('#ue-base-out-sub').textContent = baseTag;

    $('#ue-salary-out').textContent = won(r.monthlyAvg);
    $('#ue-avg-row').textContent = fmt2(r.avgDaily) + '원';
    $('#ue-ord-row').textContent = fmt2(r.ordinaryDaily) + '원';
    $('#ue-base-sub').textContent = '평균·통상 중 큰 금액, 상한 ' + fmt(r.baseCap) + '원';
    $('#ue-base-row').textContent = fmt2(r.baseCapped) + '원' + (r.baseCapApplied ? ' (상한)' : '');
    $('#ue-daily-sub').textContent = '기초일액 × 60% · ' + fmt(r.lower) + '~' + fmt(r.effectiveUpper) + '원';
    $('#ue-daily-row').textContent = won(r.daily);
    $('#ue-days-subrow').textContent = (r.senior ? '50세 이상' : '50세 미만') + ' · ' + r.tenureLabel;
    $('#ue-days-row').textContent = r.benefitDays + '일';
    $('#ue-total').textContent = won(r.total);

    var diffBox = $('#ue-diff-box');
    if (r.daily > 0 && r.diffTotal > 0) {
      diffBox.hidden = false;
      $('#ue-diff-text').textContent = '평균임금만 쓰면 1일 ' + won(r.avgOnlyDaily) + ' → ' + r.benefitDays + '일 동안 ' + won(r.diffTotal) + ' 적게 잡아요.';
    } else {
      diffBox.hidden = true;
    }

    var yb = $('#ue-year-box');
    if (year === 2026) {
      yb.innerHTML = '<strong>2026년 이직 기준:</strong> 하한 66,048원(최저임금 10,320원 × 8시간 × 80%) · 상한 68,100원(기초일액 상한 113,500원 × 60%).';
    } else if (r.scenario === 'plan') {
      yb.innerHTML = '<strong>2027년 정부안 가정:</strong> 하한 68,480원 확정 · 상한은 하한의 103% 연동안(약 70,534원)을 적용했어요. 시행령이 공포되지 않아 확정된 금액이 아니에요.';
    } else {
      yb.innerHTML = '<strong>2027년 이직:</strong> 최저임금 10,700원으로 하한 68,480원은 확정됐지만 상한은 시행령 개정 대기 중이에요. 현행 시행령(68,100원)이 유지되면 하한이 380원 더 높아 하루 8시간 근무자는 68,480원이 적용돼요.';
    }

    var warns = [];
    if (r.monthlyAvg <= 0) warns.push('퇴직 전 3개월 월평균 급여를 입력해 주세요.');
    if (age <= 0) warns.push('만 나이를 입력해 주세요. 50세 이상이면 소정급여일수가 늘어나요.');
    if (r.tenureKey === 'lt1') warns.push('피보험단위기간 180일 이상이어야 받을 수 있어요. 주 5일제는 약 8개월(월 25~26일)이 걸려요.');
    if (r.monthlyAvg > 0 && r.dailyByFloor) warns.push('기초일액의 60%가 하한보다 낮아 하한 ' + won(r.lower) + '을 적용했어요.');
    else if (r.monthlyAvg > 0 && r.dailyByCeil) warns.push('기초일액의 60%가 상한에 걸려 ' + won(r.effectiveUpper) + '을 적용했어요.');
    setWarnBox($('#ue-warn'), warns);
  }

  function renderLeaveAll() {
    renderAnnualLeave();
    renderSeverance();
    renderUnemployment();
  }

  /* ============================================================
   * 탭 · 공통 이벤트
   * ============================================================ */
  var TABS = ['pay', 'yearend', 'card', 'cartax', 'parking', 'leave'];
  var RENDER = {
    pay: renderPay, yearend: renderYearend, card: renderModucard, cartax: renderCartax,
    parking: renderParking, leave: renderLeaveAll
  };
  var SUBTABS = ['annual', 'severance', 'unemp'];
  var SUB_RENDER = { annual: renderAnnualLeave, severance: renderSeverance, unemp: renderUnemployment };

  function activateSub(name, opts) {
    opts = opts || {};
    if (SUBTABS.indexOf(name) === -1) name = 'annual';
    $$('.subtab').forEach(function (st) {
      var on = st.getAttribute('data-subtab') === name;
      st.setAttribute('aria-selected', on ? 'true' : 'false');
      st.tabIndex = on ? 0 : -1;
      if (on && opts.focus) st.focus();
    });
    $$('.subpanel').forEach(function (sp) {
      sp.hidden = sp.getAttribute('data-subpanel') !== name;
    });
    if (SUB_RENDER[name]) SUB_RENDER[name]();
  }

  function activateTab(name, opts) {
    opts = opts || {};
    if (TABS.indexOf(name) === -1) name = 'pay';
    $$('.tab').forEach(function (tab) {
      var on = tab.getAttribute('data-tab') === name;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      if (on && opts.focus) tab.focus();
    });
    $$('.panel').forEach(function (p) {
      p.hidden = p.getAttribute('data-panel') !== name;
    });
    if (opts.hash !== false) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { /* noop */ }
    }
    if (RENDER[name]) RENDER[name]();
  }

  function renderAll() {
    renderPay();
    renderYearend();
    renderModucard();
    renderCartax();
    renderParking();
    renderLeaveAll();
  }

  function resetForm(formId) {
    var form = $('#' + formId);
    if (!form) return;
    $$('input, select', form).forEach(function (el) {
      if (el.type === 'checkbox' || el.type === 'radio') {
        el.checked = el.defaultChecked;
      } else if (el.tagName === 'SELECT') {
        Array.prototype.forEach.call(el.options, function (opt, i) {
          opt.selected = i === 0;
          if (opt.defaultSelected) {
            Array.prototype.forEach.call(el.options, function (o) { o.selected = false; });
            opt.selected = true;
          }
        });
      } else {
        el.value = el.defaultValue;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    // 탭
    $$('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        activateTab(tab.getAttribute('data-tab'));
      });
      tab.addEventListener('keydown', function (e) {
        var idx = TABS.indexOf(tab.getAttribute('data-tab'));
        var next = null;
        if (e.key === 'ArrowRight') next = TABS[(idx + 1) % TABS.length];
        else if (e.key === 'ArrowLeft') next = TABS[(idx - 1 + TABS.length) % TABS.length];
        else if (e.key === 'Home') next = TABS[0];
        else if (e.key === 'End') next = TABS[TABS.length - 1];
        if (next) {
          e.preventDefault();
          activateTab(next, { focus: true });
        }
      });
    });

    // 숫자 입력 (정수는 콤마 서식, 소수는 소수점 유지)
    $$('input[data-num]').forEach(function (el) {
      el.addEventListener('input', function () {
        if (el.hasAttribute('data-dec')) formatDecimal(el);
        else formatCaret(el);
        renderAll();
      });
      el.addEventListener('focus', function () { el.select(); });
    });

    // 서브탭(연차수당·퇴직금·실업급여)
    $$('.subtab').forEach(function (st) {
      st.addEventListener('click', function () {
        activateSub(st.getAttribute('data-subtab'));
      });
      st.addEventListener('keydown', function (e) {
        var idx = SUBTABS.indexOf(st.getAttribute('data-subtab'));
        var next = null;
        if (e.key === 'ArrowRight') next = SUBTABS[(idx + 1) % SUBTABS.length];
        else if (e.key === 'ArrowLeft') next = SUBTABS[(idx - 1 + SUBTABS.length) % SUBTABS.length];
        if (next) {
          e.preventDefault();
          activateSub(next, { focus: true });
        }
      });
    });

    // 각 탭 입력 변경
    ['pay-dependents', 'pay-children'].forEach(function (id) {
      $('#' + id).addEventListener('change', renderPay);
    });
    $$('input[name="ye-year"], #ye-youth').forEach(function (el) {
      el.addEventListener('change', renderYearend);
    });
    ['mc-region', 'mc-type'].forEach(function (id) {
      $('#' + id).addEventListener('change', renderModucard);
    });
    $$('input[name="ct-type"], #ct-age').forEach(function (el) {
      el.addEventListener('change', renderCartax);
    });

    // ⑤ 파킹통장·CMA 입력 변경
    $$('input[name="pk-term-unit"], #pk-tax, #pk-daily').forEach(function (el) {
      el.addEventListener('change', renderParking);
    });
    // ⑥ 연차·퇴직금·실업급여 입력 변경
    $$('input[name="al-mode"]').forEach(function (el) {
      el.addEventListener('change', renderAnnualLeave);
    });
    $('#sv-extras').addEventListener('change', renderSeverance);
    $$('input[name="ue-year"], #ue-tenure, #ue-upper').forEach(function (el) {
      el.addEventListener('change', renderUnemployment);
    });

    // 빠른 선택 칩
    $$('[data-pay-preset]').forEach(function (b) {
      b.addEventListener('click', function () { setNum('pay-salary', Number(b.getAttribute('data-pay-preset'))); renderPay(); });
    });
    $$('[data-ye-rent]').forEach(function (b) {
      b.addEventListener('click', function () { setNum('ye-rent', Number(b.getAttribute('data-ye-rent'))); renderYearend(); });
    });
    $$('[data-mc-total]').forEach(function (b) {
      b.addEventListener('click', function () { setNum('mc-total', Number(b.getAttribute('data-mc-total'))); renderModucard(); });
    });
    $$('[data-mc-peak-pct]').forEach(function (b) {
      b.addEventListener('click', function () {
        var total = readNum('mc-total');
        var share = Number(b.getAttribute('data-mc-peak-pct'));
        setNum('mc-peak', Math.round(total * share / 100));
        renderModucard();
      });
    });
    $$('[data-ct-cc]').forEach(function (b) {
      b.addEventListener('click', function () { setNum('ct-cc', Number(b.getAttribute('data-ct-cc'))); renderCartax(); });
    });
    $$('[data-pk-principal]').forEach(function (b) {
      b.addEventListener('click', function () { setNum('pk-principal', Number(b.getAttribute('data-pk-principal'))); renderParking(); });
    });
    $$('[data-al-days]').forEach(function (b) {
      b.addEventListener('click', function () { setNum('al-days', Number(b.getAttribute('data-al-days'))); renderAnnualLeave(); });
    });
    $$('[data-sv-days]').forEach(function (b) {
      b.addEventListener('click', function () { setNum('sv-days', Number(b.getAttribute('data-sv-days'))); renderSeverance(); });
    });

    // 초기화
    $('#pay-reset').addEventListener('click', function () { resetForm('pay-form'); renderPay(); });
    $('#ye-reset').addEventListener('click', function () { resetForm('ye-form'); renderYearend(); });
    $('#mc-reset').addEventListener('click', function () { resetForm('mc-form'); renderModucard(); });
    $('#ct-reset').addEventListener('click', function () { resetForm('ct-form'); renderCartax(); });
    $('#pk-reset').addEventListener('click', function () { resetForm('pk-form'); renderParking(); });
    $('#al-reset').addEventListener('click', function () { resetForm('al-form'); renderAnnualLeave(); });
    $('#sv-reset').addEventListener('click', function () { resetForm('sv-form'); renderSeverance(); });
    $('#ue-reset').addEventListener('click', function () { resetForm('ue-form'); renderUnemployment(); });

    // 폼 제출 방지
    $$('form').forEach(function (f) {
      f.addEventListener('submit', function (e) { e.preventDefault(); });
    });

    // 초기 탭
    var hash = (location.hash || '').replace('#', '');
    renderAll();
    activateTab(TABS.indexOf(hash) !== -1 ? hash : 'pay', { hash: false });
    activateSub('annual');

    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace('#', '');
      if (TABS.indexOf(h) !== -1) activateTab(h, { hash: false });
    });
  });
})();
