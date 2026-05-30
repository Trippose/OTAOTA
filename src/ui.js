<script>
/* 한국어: UI 로직 — 폼·렌더링·셀편집·토스트·localStorage 영속화 */

/* ============================================================
 * 전역 상태 — 결과 데이터, 현재 표기 언어
 * ============================================================ */
const state = {
  rows: [],
  uploaded: null,     // 업로드 원본 행
  lang: 'ko',         // 'ko' | 'en'
  customCountries: [], // [{iso, pct, locked}]
  groupLocks: { western: false, japan: false, china: false, taiwan: false, hongkong: false },
  weightMode: 'strict' // 'strict' | 'auto'
};

const COLUMN_KEYS = ['NO.','예약번호','상품명','이름','국적','예약인원','이용일','예약일','상태'];

/* ============================================================
 * localStorage 영속화 (5종 키)
 * ============================================================ */
const LS = {
  LAST: 'ota-rl-last-conditions',
  PRESETS: 'ota-rl-presets',
  HISTORY: 'ota-rl-history',
  PRODUCTS: 'ota-rl-products',
  BOOKING_IDS: 'ota-rl-booking-ids',
  USED_NAMES: 'ota-rl-used-names'
};

function lsGet(key, defVal) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defVal;
  } catch { return defVal; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { console.warn('[ls] 저장 실패', e); }
}
function lsRemove(key) {
  try { localStorage.removeItem(key); } catch {}
}

function clearAllStorage() {
  Object.values(LS).forEach(k => lsRemove(k));
  toast('전체 초기화 완료 — 모든 저장 데이터 삭제됨', 'success');
}

/* ============================================================
 * 토스트
 * ============================================================ */
function toast(msg, type = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  document.getElementById('toastContainer').appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

/* ============================================================
 * 폼 — 조건값 읽기·쓰기
 * ============================================================ */
function readConditions() {
  // 상품명
  const productSelect = document.getElementById('productSelect');
  const productInput = document.getElementById('productInput');
  let product;
  if (productInput.style.display !== 'none' && productInput.value.trim()) {
    product = productInput.value.trim();
    addProductToPool(product);
  } else {
    product = productSelect.value;
  }

  // 기간
  const periodMode = document.querySelector('input[name="period"]:checked').value;
  const customFrom = document.getElementById('dateFrom').value;
  const customTo = document.getElementById('dateTo').value;
  const { from, to } = computePeriod(periodMode, customFrom, customTo);

  // 국가 비중
  const nationalityWeights = {};
  document.querySelectorAll('#countryGrid .country-row[data-group]').forEach(row => {
    const group = row.dataset.group;
    const val = parseFloat(row.querySelector('input').value) || 0;
    if (val > 0) nationalityWeights[group] = val;
  });
  state.customCountries.forEach(c => {
    if (c.pct > 0) nationalityWeights[c.iso] = c.pct;
  });

  // 총인원 (단일 입력 — 평균 2.1로 행 수 자동 계산)
  const genPeople = parseInt(document.getElementById('genPeople').value) || 100;

  // 최대 인원
  const maxGuests = parseInt(document.getElementById('maxGuests').value);

  return {
    product,
    periodMode, customFrom, customTo,
    periodFrom: from, periodTo: to,
    nationalityWeights,
    genMode: 'people', genPeople,
    maxGuests
  };
}

function applyConditions(c) {
  if (!c) return;
  if (c.product) {
    const sel = document.getElementById('productSelect');
    if ([...sel.options].some(o => o.value === c.product)) {
      sel.value = c.product;
    }
  }
  if (c.periodMode) {
    const radio = document.querySelector(`input[name="period"][value="${c.periodMode}"]`);
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  if (c.customFrom) document.getElementById('dateFrom').value = c.customFrom;
  if (c.customTo) document.getElementById('dateTo').value = c.customTo;
  if (c.nationalityWeights) {
    // 그룹 4개
    document.querySelectorAll('#countryGrid .country-row[data-group]').forEach(row => {
      const key = row.dataset.group;
      const v = c.nationalityWeights[key];
      row.querySelector('input').value = v !== undefined ? v : 0;
    });
    // 개별 국가 (ISO 키 — 그룹 키 외)
    const groupKeys = new Set(['western','japan','china','greater_china']);
    state.customCountries = Object.entries(c.nationalityWeights)
      .filter(([k]) => !groupKeys.has(k) && COUNTRY_MAP[k])
      .map(([iso, pct]) => ({ iso, pct }));
    renderCustomCountries();
    renderAddCountrySelect();
  }
  if (c.genPeople) document.getElementById('genPeople').value = c.genPeople;
  if (c.maxGuests) document.getElementById('maxGuests').value = c.maxGuests;
  updateCountrySum();
}

/* ============================================================
 * 국가 비중 합계 표시
 * ============================================================ */
let _overWarned = false;
function updateCountrySum() {
  const all = collectCountryRows();
  const lockedSum = all.filter(r => r.locked).reduce((s, r) => s + r.value, 0);
  const unlockedSum = all.filter(r => !r.locked).reduce((s, r) => s + r.value, 0);
  const total = Math.round((lockedSum + unlockedSum) * 10) / 10;

  const el = document.getElementById('countrySum');
  el.replaceChildren();
  el.appendChild(document.createTextNode('합계: '));
  const span = document.createElement('span');
  if (total > 100.5) {
    span.className = 'over';
    span.textContent = `${total}% ⚠ 100% 초과`;
    // 초과 행 하이라이트 — 잠금 해제된 마지막 입력 행에 .over 클래스
    document.querySelectorAll('#countryGrid .country-row').forEach(r => r.classList.remove('over'));
    // 잠금 행 중 가장 큰 값을 over 표시 (초과 원인일 가능성 높음)
    const sorted = all.filter(r => r.locked).sort((a, b) => b.value - a.value);
    if (sorted[0]) sorted[0].el.classList.add('over');
    if (!_overWarned) {
      _overWarned = true;
      toast('100% 초과 — [전체 잠금 해제] 또는 [균등 분배]로 조정하세요', 'error');
      setTimeout(() => { _overWarned = false; }, 4000);
    }
  } else if (Math.abs(total - 100) < 0.5) {
    span.className = 'ok';
    span.textContent = `${total}% ✅`;
    document.querySelectorAll('#countryGrid .country-row').forEach(r => r.classList.remove('over'));
  } else {
    span.className = 'warn';
    span.textContent = `${total}% (자동 정규화 / 직접 [100% 채우기])`;
    document.querySelectorAll('#countryGrid .country-row').forEach(r => r.classList.remove('over'));
  }
  el.appendChild(span);
  if (lockedSum > 0) {
    const small = document.createElement('span');
    small.style.fontSize = '11px';
    small.style.color = 'var(--text-muted)';
    small.textContent = `· 🔒 잠금 ${Math.round(lockedSum)}% · 자유 ${Math.round(unlockedSum)}%`;
    el.appendChild(small);
  }

  // 진행바
  const lockedBar = document.getElementById('sumBarLocked');
  const unlockedBar = document.getElementById('sumBarUnlocked');
  if (lockedBar && unlockedBar) {
    const lw = Math.min(100, lockedSum);
    const uw = Math.min(100 - lw, unlockedSum);
    lockedBar.style.width = lw + '%';
    unlockedBar.style.left = lw + '%';
    unlockedBar.style.width = uw + '%';
  }
}

/* ============================================================
 * 국가 비중 자동 재분배 (합계 100% 유지) — 초프리미엄 UX
 *   - 잠금된 행 → 값 고정
 *   - 사용자가 미잠금 행을 직접 바꿈 → 나머지 미잠금 행이 (100 - 잠금합계 - 바뀐값)을 비율로 분배
 *   - 모든 행이 잠겨있으면 그대로 (사용자가 직접 조정)
 * ============================================================ */
function collectCountryRows() {
  // 그룹 4개 + 개별 국가를 단일 배열로 — { el, kind, key, value, locked, inputEl }
  const all = [];
  document.querySelectorAll('#countryGrid .country-row[data-group]').forEach(el => {
    const key = el.dataset.group;
    const inputEl = el.querySelector('input[type="number"]');
    all.push({
      el, kind: 'group', key, inputEl,
      value: parseFloat(inputEl.value) || 0,
      locked: !!state.groupLocks[key]
    });
  });
  document.querySelectorAll('#customCountries .country-row[data-iso]').forEach(el => {
    const iso = el.dataset.iso;
    const cc = state.customCountries.find(c => c.iso === iso);
    if (!cc) return;
    const inputEl = el.querySelector('input[type="number"]');
    all.push({
      el, kind: 'custom', key: iso, inputEl,
      value: parseFloat(inputEl.value) || 0,
      locked: !!cc.locked
    });
  });
  return all;
}

function writeBack(rows) {
  rows.forEach(r => {
    r.inputEl.value = r.value;
    if (r.kind === 'custom') {
      const cc = state.customCountries.find(c => c.iso === r.key);
      if (cc) cc.pct = r.value;
    }
  });
}

// 합계 100%로 정수 보정 — 미잠금 행 한 곳에만 잔여 흡수, 잠금 행은 절대 변경 X
function roundToHundred(rows) {
  // 1차: 모든 값 반올림 + [0, 100] 범위 강제
  rows.forEach(r => r.value = Math.max(0, Math.min(100, Math.round(r.value))));
  const sum = rows.reduce((s, r) => s + r.value, 0);
  const diff = 100 - sum;
  if (diff === 0) return;

  // 미잠금 행 중 값 가장 큰 행에 차이 흡수 (잠금 행은 변경 금지 → 합 != 100 허용)
  const unlocked = rows.filter(r => !r.locked);
  if (unlocked.length === 0) return; // 모두 잠금 — 사용자 책임
  const target = unlocked.slice().sort((a, b) => b.value - a.value)[0];
  if (target) {
    target.value = Math.max(0, Math.min(100, target.value + diff));
  }
}

function rebalanceCountries(changedKey = null) {
  // 비율 환산 모드 — 자동 재분배 안 함, 합계 표시만 갱신
  if (state.weightMode === 'auto') {
    updateCountrySum();
    return;
  }
  const all = collectCountryRows();
  if (all.length === 0) return;

  // 잠금 행 합계가 이미 100을 넘으면 — 사용자에게 알리고 더 이상 진행 안 함 (모두 잠금이라 변경 불가)
  const lockedRows = all.filter(r => r.locked);
  const lockedSumRaw = lockedRows.reduce((s, r) => s + r.value, 0);
  const lockedSum = Math.min(100, lockedSumRaw);
  const remaining = Math.max(0, 100 - lockedSum);
  const unlocked = all.filter(r => !r.locked);

  if (unlocked.length === 0) {
    // 모두 잠금 — 합계가 100 != 일 수 있음. 그대로 표시만
    writeBack(all);
    updateCountrySum();
    return;
  }

  if (changedKey) {
    // 사용자가 행을 직접 변경 → 미잠금 행이면 그 값 우선, 잠금 행이면 무시
    const changed = unlocked.find(r => r.key === changedKey);
    if (changed) {
      // [0, remaining] 범위로 강제 clamp (100% 초과 방지)
      changed.value = Math.min(remaining, Math.max(0, changed.value));
      const others = unlocked.filter(r => r.key !== changedKey);
      const othersTarget = Math.max(0, remaining - changed.value);
      const othersSum = others.reduce((s, r) => s + r.value, 0);
      if (others.length > 0) {
        if (othersSum > 0) {
          others.forEach(r => r.value = (r.value / othersSum) * othersTarget);
        } else {
          others.forEach(r => r.value = othersTarget / others.length);
        }
      }
    } else {
      // 잠금 행 변경 시도는 무시하고 단순 재분배
      const sumU = unlocked.reduce((s, r) => s + r.value, 0);
      if (sumU > 0) {
        unlocked.forEach(r => r.value = (r.value / sumU) * remaining);
      } else {
        unlocked.forEach(r => r.value = remaining / unlocked.length);
      }
    }
  } else {
    // 잠금 토글·국가 추가/제거 → 미잠금 행에 남은 슬롯을 현재 비율로 재분배
    const sumU = unlocked.reduce((s, r) => s + r.value, 0);
    if (sumU > 0) {
      unlocked.forEach(r => r.value = (r.value / sumU) * remaining);
    } else {
      unlocked.forEach(r => r.value = remaining / unlocked.length);
    }
  }

  // 마지막 안전 가드 — 미잠금 행 중 100 초과나 음수가 없도록 강제
  unlocked.forEach(r => {
    r.value = Math.max(0, Math.min(remaining, r.value));
  });

  roundToHundred(all);

  // 최종 검증 — 합계 100 초과 시 미잠금 행 비례 축소 (잠금 행은 보존)
  const finalSum = all.reduce((s, r) => s + r.value, 0);
  if (finalSum > 100 && unlocked.length > 0) {
    const unlockedSum = unlocked.reduce((s, r) => s + r.value, 0);
    const overflow = finalSum - 100;
    if (unlockedSum >= overflow) {
      const scale = (unlockedSum - overflow) / unlockedSum;
      unlocked.forEach(r => r.value = Math.max(0, Math.round(r.value * scale)));
      roundToHundred(all);
    }
  }

  writeBack(all);
  updateCountrySum();
}

function toggleGroupLock(key) {
  state.groupLocks[key] = !state.groupLocks[key];
  updateLockUI();
  rebalanceCountries();
}

/* ============================================================
 * 사용 편리 액션 — 잠금 외 100% 채우기 / 균등 분배 / 초기값 / 전체 잠금 해제
 * ============================================================ */
function fillRemaining() {
  // 현재 비율 유지하면서 미잠금 합을 (100 - 잠금합)으로 정규화
  rebalanceCountries(); // changedKey 없이 호출 → 현재 비율로 재분배
  toast('잠금 외 행을 100% 합계에 맞춰 비율 유지로 정규화', 'success');
}

function distributeEqual() {
  // 미잠금 행을 균등 분배
  const all = collectCountryRows();
  const unlocked = all.filter(r => !r.locked);
  if (unlocked.length === 0) {
    toast('모든 행이 잠금 상태입니다', 'error');
    return;
  }
  const lockedSum = all.filter(r => r.locked).reduce((s, r) => s + r.value, 0);
  const remaining = Math.max(0, 100 - lockedSum);
  // 모두 0으로 만든 다음 rebalance 호출 → 미잠금 균등
  unlocked.forEach(r => r.value = 0);
  writeBack(all);
  rebalanceCountries();
  toast('잠금 외 행을 균등 분배', 'success');
}

/* ============================================================
 * 현실 분포 권장값 — 한국 인바운드 외국인 관광객 추정 (사용자 도메인 지식 + 통상치)
 *   영어권 호텔 FIT 기준: 구미주가 가장 많음, 그 외 골고루
 *   ※ 추정치 — 호텔별 실제 비중에 따라 조정 가능
 * ============================================================ */
const REAL_DISTRIBUTION_BASE = {
  western: 35,   // 구미주 영어권 합 (US·UK·AU·CA·NZ) — 가장 많음
  japan: 20,     // 일본
  china: 15,     // 중국
  taiwan: 10,    // 대만
  hongkong: 5    // 홍콩
  // 합계 85 — 잔여 15는 개별 추가 국가에 균등 (없으면 5그룹에 비례 보완)
};

function applyRealDistribution() {
  const all = collectCountryRows();
  if (all.length === 0) return;

  // 잠금 행은 그대로, 미잠금 5그룹 + 미잠금 개별국가 처리
  const lockedSum = all.filter(r => r.locked).reduce((s, r) => s + r.value, 0);
  const remaining = Math.max(0, 100 - lockedSum);

  // 미잠금 그룹·개별국가 분리
  const groupRows = all.filter(r => r.kind === 'group' && !r.locked);
  const customRows = all.filter(r => r.kind === 'custom' && !r.locked);

  if (groupRows.length === 0 && customRows.length === 0) {
    toast('모든 행이 잠금 — 잠금 해제 후 시도', 'error');
    return;
  }

  // 1) 미잠금 그룹에 권장값 (잠금 그룹 제외)
  let groupBaseSum = 0;
  groupRows.forEach(r => {
    r.value = REAL_DISTRIBUTION_BASE[r.key] || 0;
    groupBaseSum += r.value;
  });

  // 2) 권장 그룹값 합 + 개별 국가 균등 = remaining에 맞추기
  if (customRows.length > 0) {
    // 추가 국가가 있으면: 그룹 85% 비례 적용 + 개별에 15% 균등
    const groupTargetTotal = remaining * 0.85;
    const customTargetTotal = remaining * 0.15;
    if (groupBaseSum > 0) {
      const scale = groupTargetTotal / groupBaseSum;
      groupRows.forEach(r => r.value = r.value * scale);
    }
    const each = customTargetTotal / customRows.length;
    customRows.forEach(r => r.value = each);
  } else {
    // 추가 국가 없으면: 그룹값을 remaining에 비례 확장
    if (groupBaseSum > 0) {
      const scale = remaining / groupBaseSum;
      groupRows.forEach(r => r.value = r.value * scale);
    }
  }

  roundToHundred(all);
  writeBack(all);
  updateCountrySum();
  toast('현실 분포 권장값 적용 — 구미주 최다 + 일본·중국·대만·홍콩 + 기타', 'success');
}

function zeroAllCountries() {
  // 잠금 외 모든 행을 0으로 초기화 (직접 값 입력 시작점)
  // 비율 환산 모드에서도 작동 — 단순히 값만 0으로
  const all = collectCountryRows();
  const unlocked = all.filter(r => !r.locked);
  if (unlocked.length === 0) {
    toast('모든 행이 잠금 상태입니다', 'error');
    return;
  }
  unlocked.forEach(r => r.value = 0);
  // state 동기화
  state.customCountries.forEach(c => { if (!c.locked) c.pct = 0; });
  writeBack(all);
  updateCountrySum();
  toast('잠금 외 모든 행을 0으로 초기화 — 직접 값 입력하세요', 'success');
}

function resetCountryToDefault() {
  if (!confirm('국가 비중을 초기값으로 되돌립니다 (구미주 30 · 일본 40 · 중국 20 · 대만 6 · 홍콩 4).\n모든 잠금 해제 + 개별 추가 국가 제거됩니다.\n계속하시겠습니까?')) return;
  state.groupLocks = { western: false, japan: false, china: false, taiwan: false, hongkong: false };
  state.customCountries = [];
  const defaults = { western: 30, japan: 40, china: 20, taiwan: 6, hongkong: 4 };
  document.querySelectorAll('#countryGrid .country-row[data-group]').forEach(row => {
    const k = row.dataset.group;
    row.querySelector('input').value = defaults[k] !== undefined ? defaults[k] : 0;
  });
  renderCustomCountries();
  renderAddCountrySelect();
  updateLockUI();
  updateCountrySum();
  toast('국가 비중 초기값으로 복원됨', 'success');
}

function unlockAllCountries() {
  state.groupLocks = { western: false, japan: false, china: false, taiwan: false, hongkong: false };
  state.customCountries.forEach(c => c.locked = false);
  updateLockUI();
  toast('모든 잠금 해제됨', 'success');
}

function toggleCustomLock(iso) {
  const cc = state.customCountries.find(c => c.iso === iso);
  if (!cc) return;
  cc.locked = !cc.locked;
  updateLockUI();
  rebalanceCountries();
}

function updateLockUI() {
  // 그룹 행
  document.querySelectorAll('#countryGrid .country-row[data-group]').forEach(el => {
    const key = el.dataset.group;
    const locked = !!state.groupLocks[key];
    el.classList.toggle('locked', locked);
    const btn = el.querySelector('.lock-toggle');
    const inp = el.querySelector('input[type="number"]');
    if (inp) inp.readOnly = locked;
    if (btn) {
      btn.textContent = locked ? '🔒' : '🔓';
      btn.setAttribute('data-tip', locked ? '잠금 해제 — 자동 조정 대상으로 복귀' : '잠금 — 이 값을 고정');
    }
  });
  // 개별 국가 행
  document.querySelectorAll('#customCountries .country-row[data-iso]').forEach(el => {
    const iso = el.dataset.iso;
    const cc = state.customCountries.find(c => c.iso === iso);
    const locked = !!(cc && cc.locked);
    el.classList.toggle('locked', locked);
    const btn = el.querySelector('.lock-toggle');
    const inp = el.querySelector('input[type="number"]');
    if (inp) inp.readOnly = locked;
    if (btn) {
      btn.textContent = locked ? '🔒' : '🔓';
      btn.setAttribute('data-tip', locked ? '잠금 해제' : '잠금');
    }
  });
}

/* ============================================================
 * 개별 국가 추가/제거
 * ============================================================ */
function addCustomCountry(iso) {
  if (!iso || !COUNTRY_MAP[iso]) return;
  if (state.customCountries.some(c => c.iso === iso)) {
    toast('이미 추가된 국가입니다', 'error');
    return;
  }
  // 초기 비중: 0 (rebalance가 남은 슬롯을 자동 분배함)
  state.customCountries.push({ iso, pct: 0, locked: false });
  renderCustomCountries();
  renderAddCountrySelect();
}

/* ============================================================
 * 개별 국가 추가 select 옵션 채우기 (한글 가나다 순)
 * ============================================================ */
function renderAddCountrySelect() {
  const sel = document.getElementById('addCountrySelect');
  if (!sel) return;
  sel.replaceChildren();

  const placeholder = document.createElement('option');
  placeholder.value = '';
  const takenCount = state.customCountries.length;
  placeholder.textContent = takenCount > 0
    ? `+ 다른 국가 더 추가 (현재 ${takenCount}개 추가됨)`
    : '+ 개별 국가 추가 (가나다 순)';
  sel.appendChild(placeholder);

  // 이미 추가된 ISO 제외 + 그룹 4개 소속 국가(미국·일본·중국·대만·홍콩 등) 제외 + 한글 가나다 순
  const taken = new Set(state.customCountries.map(c => c.iso));
  const groupCountries = new Set();
  Object.values(GROUP_SUB_COUNTRIES).forEach(sub => {
    Object.keys(sub).forEach(iso => groupCountries.add(iso));
  });
  const items = Object.entries(COUNTRY_MAP)
    .filter(([iso]) => !taken.has(iso) && !groupCountries.has(iso))
    .sort(([, a], [, b]) => a.ko.localeCompare(b.ko, 'ko'));

  for (const [iso, info] of items) {
    const opt = document.createElement('option');
    opt.value = iso;
    opt.textContent = `${info.ko} (${info.en})`;
    sel.appendChild(opt);
  }
}

function removeCustomCountry(iso) {
  state.customCountries = state.customCountries.filter(c => c.iso !== iso);
  renderCustomCountries();
  renderAddCountrySelect();
  rebalanceCountries();
}

function renderCustomCountries() {
  const wrap = document.getElementById('customCountries');
  wrap.replaceChildren();
  state.customCountries.forEach(c => {
    const info = COUNTRY_MAP[c.iso];
    const display = state.lang === 'ko'
      ? `${info.ko} (${info.en})`
      : `${info.en} (${info.ko})`;
    const div = document.createElement('div');
    div.className = 'country-row' + (c.locked ? ' locked' : '');
    div.dataset.iso = c.iso;

    const lockBtn = document.createElement('button');
    lockBtn.type = 'button';
    lockBtn.className = 'lock-toggle';
    lockBtn.textContent = c.locked ? '🔒' : '🔓';
    lockBtn.setAttribute('data-tip', c.locked ? '잠금 해제' : '잠금');
    lockBtn.addEventListener('click', () => toggleCustomLock(c.iso));

    const labelEl = document.createElement('label');
    labelEl.className = 'country-name';
    labelEl.textContent = display;

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'step-btn step-down';
    minusBtn.textContent = '−';
    minusBtn.setAttribute('data-tip', '-5');

    const inp = document.createElement('input');
    inp.type = 'number';
    inp.min = '0';
    inp.max = '100';
    inp.step = '1';
    inp.value = c.pct;

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'step-btn step-up';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('data-tip', '+5');

    const suffix = document.createElement('span');
    suffix.className = 'pct-suffix';
    suffix.textContent = '%';

    const remove = document.createElement('button');
    remove.className = 'remove-btn';
    remove.type = 'button';
    remove.setAttribute('aria-label', '제거');
    remove.textContent = '✕';

    inp.addEventListener('input', () => {
      c.pct = parseFloat(inp.value) || 0;
      rebalanceCountries(c.iso);
    });
    minusBtn.addEventListener('click', () => {
      if (c.locked) return;
      const newVal = Math.max(0, (parseFloat(inp.value) || 0) - 5);
      inp.value = newVal;
      c.pct = newVal;
      rebalanceCountries(c.iso);
      scheduleAutoRegen();
    });
    plusBtn.addEventListener('click', () => {
      if (c.locked) return;
      const newVal = Math.min(100, (parseFloat(inp.value) || 0) + 5);
      inp.value = newVal;
      c.pct = newVal;
      rebalanceCountries(c.iso);
      scheduleAutoRegen();
    });
    remove.addEventListener('click', () => removeCustomCountry(c.iso));

    div.appendChild(lockBtn);
    div.appendChild(labelEl);
    div.appendChild(minusBtn);
    div.appendChild(inp);
    div.appendChild(plusBtn);
    div.appendChild(suffix);
    div.appendChild(remove);
    wrap.appendChild(div);
  });
  updateCountrySum();
}

/* ============================================================
 * 상품명 풀
 * ============================================================ */
function getProductPool() {
  const saved = lsGet(LS.PRODUCTS, []);
  return [...new Set([...DEFAULT_PRODUCTS, ...saved])];
}
function addProductToPool(name) {
  if (!name) return;
  const saved = lsGet(LS.PRODUCTS, []);
  if (!saved.includes(name) && !DEFAULT_PRODUCTS.includes(name)) {
    saved.push(name);
    lsSet(LS.PRODUCTS, saved);
    renderProductSelect();
  }
}
function renderProductSelect() {
  const sel = document.getElementById('productSelect');
  const cur = sel.value;
  sel.replaceChildren();

  // placeholder 옵션 (값 없음)
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = '(상품명 선택 또는 ✏ 버튼으로 직접 입력)';
  placeholder.disabled = true;
  sel.appendChild(placeholder);

  const pool = getProductPool();
  pool.forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    sel.appendChild(opt);
  });

  // 기존 선택 유지 또는 풀의 첫 항목 / 비어있으면 placeholder 선택
  if (cur && [...sel.options].some(o => o.value === cur)) {
    sel.value = cur;
  } else if (pool.length > 0) {
    sel.value = pool[0];
  } else {
    placeholder.selected = true;
  }
}

/* ============================================================
 * 표기 언어 토글
 * ============================================================ */
function setLang(lang) {
  state.lang = lang;
  document.querySelectorAll('#langToggle button').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === lang);
  });
  // 결과 테이블 재렌더
  if (state.rows.length > 0) renderTable();
  // 개별 국가 라벨 재렌더
  renderCustomCountries();
}

function localizeCountry(iso) {
  const info = COUNTRY_MAP[iso];
  if (!info) return iso;
  return state.lang === 'ko' ? info.ko : info.en;
}

function localizeStatus(s) {
  const m = STATUS_MAP[s];
  if (!m) return s;
  return state.lang === 'ko' ? m.ko : m.en;
}

/* ============================================================
 * 결과 테이블 렌더링
 * ============================================================ */
function renderTable() {
  const thead = document.getElementById('resultThead');
  const tbody = document.getElementById('resultTbody');
  thead.replaceChildren();
  tbody.replaceChildren();

  // 헤더
  COLUMN_KEYS.forEach(key => {
    const th = document.createElement('th');
    th.textContent = key;
    thead.appendChild(th);
  });

  // 빈 상태 — placeholder 행 10개 + 안내
  if (state.rows.length === 0) {
    for (let i = 0; i < 10; i++) {
      const tr = document.createElement('tr');
      COLUMN_KEYS.forEach(() => {
        const td = document.createElement('td');
        td.dataset.source = 'empty';
        td.style.height = '28px';
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
    document.getElementById('resultCount').textContent = '0';
    document.getElementById('resultPeople').textContent = '0';
    return;
  }

  // 본문
  state.rows.forEach((row, rowIdx) => {
    const tr = document.createElement('tr');
    tr.dataset.idx = rowIdx;
    COLUMN_KEYS.forEach(key => {
      const td = document.createElement('td');
      td.dataset.key = key;
      td.dataset.idx = rowIdx;

      const val = row[key];
      const isEmpty = val === undefined || val === null || val === '';
      if (isEmpty) {
        td.dataset.source = 'empty';
      } else {
        td.dataset.source = row._source && row._source[key] ? row._source[key] : 'auto';
        if (row._edited && row._edited[key]) td.classList.add('edited');
        td.textContent = formatCellValue(key, val);
        // 상태 뱃지
        if (key === '상태') {
          td.innerHTML = '';
          const badge = document.createElement('span');
          badge.className = 'status-badge status-' + val;
          badge.textContent = localizeStatus(val);
          td.appendChild(badge);
        }
        // 국적
        if (key === '국적') {
          td.textContent = localizeCountry(val);
        }
      }
      // 더블클릭 → 편집
      if (key !== 'NO.' && key !== '예약번호') {
        td.addEventListener('dblclick', () => startEditCell(td, rowIdx, key));
      }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  // 요약
  const total = state.rows.length;
  const totalPpl = state.rows.reduce((s, r) => s + (parseInt(r['예약인원']) || 0), 0);
  document.getElementById('resultCount').textContent = total;
  document.getElementById('resultPeople').textContent = totalPpl;
  // 결과 카드는 항상 표시 (빈 상태에서도 헤더·placeholder)
}

function formatCellValue(key, val) {
  if (val === null || val === undefined || val === '') return '';
  if (key === '예약인원') return `${val}명`;
  return String(val);
}

/* ============================================================
 * 셀 인라인 편집
 * ============================================================ */
function startEditCell(td, rowIdx, key) {
  if (td.classList.contains('editing')) return;
  const row = state.rows[rowIdx];
  const oldVal = row[key];

  td.classList.add('editing');
  td.innerHTML = '';

  let input;
  if (key === '국적') {
    input = document.createElement('select');
    Object.keys(COUNTRY_MAP).forEach(iso => {
      const opt = document.createElement('option');
      opt.value = iso;
      opt.textContent = `${iso} — ${COUNTRY_MAP[iso].ko}`;
      input.appendChild(opt);
    });
    input.value = oldVal || 'US';
  } else if (key === '상태') {
    input = document.createElement('select');
    Object.keys(STATUS_MAP).forEach(s => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = `${STATUS_MAP[s].ko} (${s})`;
      input.appendChild(opt);
    });
    input.value = oldVal || 'CheckedOut';
  } else if (key === '이용일' || key === '예약일') {
    input = document.createElement('input');
    input.type = 'date';
    input.value = oldVal || '';
  } else if (key === '예약인원') {
    input = document.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.max = '20';
    input.value = oldVal || 1;
  } else {
    input = document.createElement('input');
    input.type = 'text';
    input.value = oldVal || '';
  }
  td.appendChild(input);
  input.focus();
  if (input.select) input.select();

  const finish = (save) => {
    if (save) {
      const newVal = key === '예약인원' ? (parseInt(input.value) || 1) : input.value;
      if (newVal !== oldVal) {
        row[key] = newVal;
        row._edited = row._edited || {};
        row._edited[key] = true;
      }
    }
    td.classList.remove('editing');
    renderTable();
  };

  input.addEventListener('blur', () => finish(true));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finish(true); }
    if (e.key === 'Escape') { e.preventDefault(); finish(false); }
  });
}

/* ============================================================
 * 프리셋 (저장·불러오기·삭제)
 * ============================================================ */
function savePreset() {
  const name = prompt('프리셋 이름 (예: 일본 6월 골든위크)');
  if (!name) return;
  const presets = lsGet(LS.PRESETS, []);
  const idx = presets.findIndex(p => p.name === name);
  const cond = readConditions();
  const entry = { name, conditions: cond, savedAt: Date.now() };
  if (idx >= 0) presets[idx] = entry; else presets.push(entry);
  lsSet(LS.PRESETS, presets);
  renderPresets();
  toast(`프리셋 '${name}' 저장됨`, 'success');
}

function loadPreset(name) {
  const presets = lsGet(LS.PRESETS, []);
  const p = presets.find(x => x.name === name);
  if (!p) return;
  applyConditions(p.conditions);
  toast(`프리셋 '${name}' 불러옴`, 'success');
}

function deletePreset(name) {
  if (!confirm(`프리셋 '${name}' 삭제?`)) return;
  let presets = lsGet(LS.PRESETS, []);
  presets = presets.filter(p => p.name !== name);
  lsSet(LS.PRESETS, presets);
  renderPresets();
}

function renderPresets() {
  const wrap = document.getElementById('presetList');
  wrap.replaceChildren();
  const presets = lsGet(LS.PRESETS, []);
  presets.forEach(p => {
    const chip = document.createElement('div');
    chip.className = 'preset-chip';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = '⭐ ' + p.name;
    nameSpan.addEventListener('click', () => loadPreset(p.name));
    const del = document.createElement('span');
    del.className = 'del';
    del.title = '삭제';
    del.textContent = '✕';
    del.addEventListener('click', (e) => {
      e.stopPropagation();
      deletePreset(p.name);
    });
    chip.appendChild(nameSpan);
    chip.appendChild(del);
    wrap.appendChild(chip);
  });
}

/* ============================================================
 * 히스토리 (최근 10세트 — 결과 저장)
 * ============================================================ */
function pushHistory(conditions, rows) {
  const list = lsGet(LS.HISTORY, []);
  list.unshift({
    savedAt: Date.now(),
    label: `${conditions.product} · ${conditions.periodFrom}~${conditions.periodTo} · ${rows.length}건`,
    conditions,
    rows: rows.slice(0, 1000) // 1000건 상한 (용량 보호)
  });
  if (list.length > 10) list.length = 10;
  lsSet(LS.HISTORY, list);
  renderHistory();
}

function renderHistory() {
  const panel = document.getElementById('historyPanel');
  const list = lsGet(LS.HISTORY, []);
  panel.replaceChildren();
  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'color:#94a3b8;font-size:12px;padding:8px';
    empty.textContent = '히스토리 없음';
    panel.appendChild(empty);
    return;
  }
  const head = document.createElement('div');
  head.style.cssText = 'color:#94a3b8;font-size:12px;margin-bottom:6px';
  head.textContent = '최근 결과';
  panel.appendChild(head);

  const ul = document.createElement('div');
  ul.className = 'history-list';
  list.forEach((h, i) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.dataset.idx = i;
    item.appendChild(document.createTextNode(h.label));
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = formatDateTime(new Date(h.savedAt));
    item.appendChild(meta);
    item.addEventListener('click', () => {
      applyConditions(h.conditions);
      state.rows = h.rows;
      renderTable();
      toast('히스토리 불러옴', 'success');
    });
    ul.appendChild(item);
  });
  panel.appendChild(ul);
}

/* ============================================================
 * 마지막 조건 자동 복원
 * ============================================================ */
function saveLast(cond) {
  lsSet(LS.LAST, cond);
}
function loadLast() {
  const cond = lsGet(LS.LAST, null);
  if (cond) {
    applyConditions(cond);
    toast('마지막 조건 복원됨', 'success');
  } else {
    toast('저장된 조건 없음');
  }
}
</script>
