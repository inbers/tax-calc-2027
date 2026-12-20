/*!
 * 2027 월급·절세·교통비 4종 통합 계산기 — 화면 동작
 * 계산 로직은 assets/calculators.js (window.TaxCalc)
 */
(function () {
  'use strict';

  var C = window.TaxCalc;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var fmt = function (n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); };
  var won = function (n) { return fmt(n) + '원'; };
  var pct = function (r) {
    var v = Math.round(r * 1000) / 10;
    return (Number.isInteger(v) ? v : v.toFixed(1)) + '%';
  };
  var pct2 = function (r) {
    var v = Math.round(r * 10000) / 100;
    if (Number.isInteger(v)) return String(v) + '%';
    return v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '') + '%';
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
   * 탭 · 공통 이벤트
   * ============================================================ */
  var TABS = ['pay', 'yearend', 'card', 'cartax'];
  var RENDER = { pay: renderPay, yearend: renderYearend, card: renderModucard, cartax: renderCartax };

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

    // 숫자 입력
    $$('input[data-num]').forEach(function (el) {
      el.addEventListener('input', function () {
        formatCaret(el);
        renderAll();
      });
      el.addEventListener('focus', function () { el.select(); });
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

    // 초기화
    $('#pay-reset').addEventListener('click', function () { resetForm('pay-form'); renderPay(); });
    $('#ye-reset').addEventListener('click', function () { resetForm('ye-form'); renderYearend(); });
    $('#mc-reset').addEventListener('click', function () { resetForm('mc-form'); renderModucard(); });
    $('#ct-reset').addEventListener('click', function () { resetForm('ct-form'); renderCartax(); });

    // 폼 제출 방지
    $$('form').forEach(function (f) {
      f.addEventListener('submit', function (e) { e.preventDefault(); });
    });

    // 초기 탭
    var hash = (location.hash || '').replace('#', '');
    renderAll();
    activateTab(TABS.indexOf(hash) !== -1 ? hash : 'pay', { hash: false });

    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace('#', '');
      if (TABS.indexOf(h) !== -1) activateTab(h, { hash: false });
    });
  });
})();
