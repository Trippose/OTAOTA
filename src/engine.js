<script>
/* 한국어: 랜덤 엔진 — 가중치 선택·예약번호·국적·이름·날짜·인원·상태 생성기 */

/* ============================================================
 * 유틸 — 가중치, 셔플, 랜덤 정수
 * ============================================================ */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randChoice(arr) {
  return arr[randInt(0, arr.length - 1)];
}

// 가중치 무작위 선택 — { key: weight, ... } 입력
function weighted(weightMap) {
  const entries = Object.entries(weightMap).filter(([, w]) => w > 0);
  if (entries.length === 0) return null;
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [key, w] of entries) {
    r -= w;
    if (r <= 0) return key;
  }
  return entries[entries.length - 1][0];
}

// 배열에서 가중치로 항목 선택 — [{n,w}, ...] 형태
function weightedItem(items, maxFilter = null) {
  const filtered = maxFilter ? items.filter(it => it.n <= maxFilter) : items;
  if (filtered.length === 0) return null;
  const total = filtered.reduce((s, it) => s + it.w, 0);
  let r = Math.random() * total;
  for (const it of filtered) {
    r -= it.w;
    if (r <= 0) return it;
  }
  return filtered[filtered.length - 1];
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ============================================================
 * 예약번호 + 게스트 이름 영구 무중복 풀 (localStorage)
 * ============================================================ */
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGIT = '0123456789';
const BOOKING_IDS_KEY = 'ota-rl-booking-ids';
const USED_NAMES_KEY = 'ota-rl-used-names';

function loadUsedNames() {
  try {
    const raw = localStorage.getItem(USED_NAMES_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch { return new Set(); }
}

function saveUsedNames(set) {
  try {
    // 영구 무중복 보장 범위 — 10만개 상한 (localStorage 용량 한계 내 최대치)
    // 초과 시에만 가장 오래된 항목부터 제거 (브라우저 저장 용량 보호). 실사용 누적 수천~수만 수준에선 도달하지 않음.
    const arr = [...set];
    if (arr.length > 100000) arr.splice(0, arr.length - 100000);
    localStorage.setItem(USED_NAMES_KEY, JSON.stringify(arr));
  } catch (e) {
    console.warn('[engine] used names 저장 실패:', e);
  }
}

function loadUsedBookingIds() {
  try {
    const raw = localStorage.getItem(BOOKING_IDS_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveUsedBookingIds(set) {
  try {
    localStorage.setItem(BOOKING_IDS_KEY, JSON.stringify([...set]));
  } catch (e) {
    console.warn('[engine] booking ids 저장 실패:', e);
  }
}

function generateBookingId(usedSet) {
  let attempts = 0;
  while (attempts < 10000) {
    const chars = [];
    for (let i = 0; i < 5; i++) chars.push(ALPHA[randInt(0, 25)]);
    for (let i = 0; i < 5; i++) chars.push(DIGIT[randInt(0, 9)]);
    const id = shuffle(chars).join('');
    if (!usedSet.has(id)) {
      usedSet.add(id);
      return id;
    }
    attempts++;
  }
  throw new Error('예약번호 생성 실패 — 풀 고갈 (전체 초기화 필요)');
}

/* ============================================================
 * 국적 분배 — 그룹 비중 + 개별 국가 비중 통합 분배
 * ============================================================ */
function distributeNationalities(weights, total) {
  // weights: { country: pct, ... } — country는 ISO 코드 또는 group 키
  const entries = Object.entries(weights).filter(([, p]) => p > 0);
  const sum = entries.reduce((s, [, p]) => s + p, 0);
  if (sum === 0) return [];

  const result = [];
  for (const [key, pct] of entries) {
    const count = Math.round((pct / sum) * total);

    // 그룹이면 세부 국가로 분해
    if (GROUP_SUB_COUNTRIES[key]) {
      const subWeights = GROUP_SUB_COUNTRIES[key];
      const subSum = Object.values(subWeights).reduce((s, w) => s + w, 0);
      for (const [iso, w] of Object.entries(subWeights)) {
        const subCount = Math.round(count * w / subSum);
        for (let i = 0; i < subCount; i++) result.push(iso);
      }
    } else {
      // 개별 국가 ISO
      for (let i = 0; i < count; i++) result.push(key);
    }
  }

  // 부족분은 첫 번째 그룹/국가로 채움
  while (result.length < total) {
    const firstKey = entries[0][0];
    if (GROUP_SUB_COUNTRIES[firstKey]) {
      const subKeys = Object.keys(GROUP_SUB_COUNTRIES[firstKey]);
      result.push(subKeys[0]);
    } else {
      result.push(firstKey);
    }
  }

  // 초과분 제거
  result.length = total;

  return shuffle(result);
}

/* ============================================================
 * 이름 생성기 — 국적별 자연스러운 영문명
 * ============================================================ */
function pickNameRaw(country) {
  const info = COUNTRY_MAP[country];
  if (!info) return randomNameWestern();
  switch (info.group) {
    case 'western':       return randomNameWestern();
    case 'japan':         return randomNameJapan();
    case 'china':         return randomNameChina();
    case 'greater_china': return country === 'HK' ? randomNameHK() : randomNameTW();
    default:
      if (NAMES_OTHER[country]) {
        const pool = NAMES_OTHER[country];
        const given = randChoice(pool.given);
        const surname = randChoice(pool.surnames);
        // 여권 영문 표기에 흔한 미들 이니셜로 조합 공간 확대 (×26)
        if (Math.random() < 0.55) {
          return `${given} ${ALPHA[randInt(0, 25)]}. ${surname}`;
        }
        return `${given} ${surname}`;
      }
      return randomNameWestern();
  }
}

// 이름 토큰 배열에서 '성'으로 추정되는 위치 앞에 미들 이니셜 삽입 (숫자 suffix 대체)
function insertMiddleInitial(name, initial) {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    // 첫 토큰(이름) 뒤에 이니셜 삽입 — 동서양 표기 모두 자연스러움 유지
    return [parts[0], initial, ...parts.slice(1)].join(' ');
  }
  return `${name} ${initial}`;
}

// 영구 무중복 — 1차 풀 시도 후, 고갈 시 숫자 대신 미들 이니셜로 자연스럽게 무중복화
function pickName(country, usedNames) {
  // 1차: 순수 조합 공간에서 무중복 탐색
  for (let i = 0; i < 200; i++) {
    const name = pickNameRaw(country);
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return name;
    }
  }
  // 2차: 단일 미들 이니셜 부착 (A. ~ Z.) — 숫자 대신 자연스러운 변형 (×26 추가 공간)
  for (let i = 0; i < 5200; i++) {
    const candidate = insertMiddleInitial(pickNameRaw(country), ALPHA[randInt(0, 25)] + '.');
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
  }
  // 3차 안전망: 2글자 미들 이니셜 (여전히 숫자 아님, ×676 추가 공간)
  for (let n = 0; n < 100000; n++) {
    const mi = ALPHA[randInt(0, 25)] + ALPHA[randInt(0, 25)] + '.';
    const candidate = insertMiddleInitial(pickNameRaw(country), mi);
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
  }
  // 도달 사실상 불가 — 마지막 보루도 이니셜 형태 유지 (숫자 미사용)
  return insertMiddleInitial(
    pickNameRaw(country),
    ALPHA[randInt(0, 25)] + ALPHA[randInt(0, 25)] + ALPHA[randInt(0, 25)] + '.'
  );
}

function randomNameWestern() {
  const surname = randChoice(NAMES_WESTERN.surnames);
  const first = Math.random() < 0.5
    ? randChoice(NAMES_WESTERN.male)
    : randChoice(NAMES_WESTERN.female);
  // 미들네임 레이어 — 영미권 표기 다양성 반영, 조합 공간 대폭 확대
  const r = Math.random();
  if (r < 0.45) {
    return `${first} ${surname}`;
  } else if (r < 0.78) {
    // First M. Surname (미들 이니셜 ×26)
    return `${first} ${ALPHA[randInt(0, 25)]}. ${surname}`;
  }
  // First Middle Surname (미들 풀네임 ×100)
  const mid = Math.random() < 0.5
    ? randChoice(NAMES_WESTERN.male)
    : randChoice(NAMES_WESTERN.female);
  return `${first} ${mid} ${surname}`;
}

function randomNameJapan() {
  const surname = randChoice(NAMES_JAPAN.surnames);
  const first = Math.random() < 0.5
    ? randChoice(NAMES_JAPAN.male)
    : randChoice(NAMES_JAPAN.female);
  return `${surname} ${first}`;
}

function randomNameChina() {
  const surname = randChoice(NAMES_CHINA.surnames);
  const pool = Math.random() < 0.5 ? NAMES_CHINA.male : NAMES_CHINA.female;
  const g1 = randChoice(pool);
  // 중국 이름은 한 글자(38%) 또는 두 글자(62%) given이 모두 흔함 — 병음 결합으로 조합 폭증
  if (Math.random() < 0.62) {
    let g2 = randChoice(pool);
    let guard = 0;
    while (g2 === g1 && guard++ < 5) g2 = randChoice(pool); // 동일 음절 반복 회피
    return `${surname} ${g1}${g2.toLowerCase()}`;
  }
  return `${surname} ${g1}`;
}

function randomNameTW() {
  const surname = randChoice(NAMES_GREATER_CHINA.taiwanSurnames);
  const given = randChoice(NAMES_GREATER_CHINA.taiwanGiven);
  return `${surname} ${given}`;
}

function randomNameHK() {
  const surname = randChoice(NAMES_GREATER_CHINA.hkSurnames);
  const given = randChoice(NAMES_GREATER_CHINA.hkGiven);
  // 홍콩 영문명에 미들 이니셜 흔함 — 조합 공간 ×26
  if (Math.random() < 0.5) {
    return `${given} ${ALPHA[randInt(0, 25)]}. ${surname}`;
  }
  return `${given} ${surname}`;
}

/* ============================================================
 * 이용일 생성기 — 요일·한국공휴일·자국명절 가중치
 * ============================================================ */
function getDayWeight(dateStr, country) {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  let weight = WEEKDAY_WEIGHT[day];

  if (KR_HOLIDAYS.has(dateStr)) weight += 2.5;

  const prev = new Date(d.getTime() - 86400000);
  const prevStr = formatDate(prev);
  if (KR_HOLIDAYS.has(prevStr)) weight += 0.8;

  // 자국 명절 가중치
  const holidays = NATIONAL_HOLIDAYS[country];
  if (holidays) {
    for (const [start, end, w] of holidays) {
      if (dateStr >= start && dateStr <= end) {
        weight += w;
        break;
      }
    }
  }
  return weight;
}

function pickUseDate(periodFrom, periodTo, country, dateCountMap) {
  // 후보 날짜 목록 생성
  const candidates = [];
  let cur = new Date(periodFrom + 'T00:00:00');
  const end = new Date(periodTo + 'T00:00:00');
  while (cur <= end) {
    const s = formatDate(cur);
    candidates.push(s);
    cur = new Date(cur.getTime() + 86400000);
  }
  if (candidates.length === 0) return periodFrom;

  // smoothing — 동일 날짜 5% 이상이면 가중치 감소
  const targetPerDay = Math.max(1, Math.ceil((dateCountMap._total || 0) * 0.05));

  // 가중 무작위
  const weightMap = {};
  for (const d of candidates) {
    let w = getDayWeight(d, country);
    const used = dateCountMap[d] || 0;
    if (used >= targetPerDay) w *= 0.3;
    weightMap[d] = w;
  }
  const picked = weighted(weightMap);
  dateCountMap[picked] = (dateCountMap[picked] || 0) + 1;
  return picked;
}

/* ============================================================
 * 예약일 생성기 — 이용일 -3개월 ~ 당일, -15~28일 가중치 최고
 * ============================================================ */
function pickBookingDate(useDateStr) {
  const range = weightedItem(BOOKING_LEAD_DISTRIBUTION);
  const days = randInt(range.min, range.max);
  const useDate = new Date(useDateStr + 'T00:00:00');
  const bookingDate = new Date(useDate.getTime() - days * 86400000);
  return formatDate(bookingDate);
}

/* ============================================================
 * 인원 생성기 — 1~2명 70%, 3~4명 20%, 5명+ 10%
 * ============================================================ */
function pickGuests(maxN) {
  const picked = weightedItem(GUEST_DISTRIBUTION, maxN);
  return picked ? picked.n : 1;
}

/* ============================================================
 * 상태 생성기 — 이용일 vs 오늘
 * ============================================================ */
function pickStatus(useDateStr) {
  // 운영자 요구 — 예약 상태는 항상 '완료'(CheckedOut)로 고정 (이용일 과거/미래 무관)
  return 'CheckedOut';
}

/* ============================================================
 * 날짜 포맷 헬퍼
 * ============================================================ */
function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateTime(d) {
  const datePart = formatDate(d);
  const h = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${datePart} ${h}:${mi}`;
}

/* ============================================================
 * 기간 계산 (지난달·이번달·직접 입력)
 * ============================================================ */
function computePeriod(mode, customFrom, customTo) {
  const now = new Date();
  if (mode === 'lastMonth') {
    const y = now.getFullYear();
    const m = now.getMonth(); // 0-indexed
    const firstOfLast = new Date(y, m - 1, 1);
    const lastOfLast = new Date(y, m, 0);
    return { from: formatDate(firstOfLast), to: formatDate(lastOfLast) };
  } else if (mode === 'thisMonth') {
    const y = now.getFullYear();
    const m = now.getMonth();
    const firstOfThis = new Date(y, m, 1);
    const lastOfThis = new Date(y, m + 1, 0);
    return { from: formatDate(firstOfThis), to: formatDate(lastOfThis) };
  } else {
    return { from: customFrom, to: customTo };
  }
}

/* ============================================================
 * 단일 행 생성 — 빈 셀만 채움 (업로드 데이터 보존)
 * ============================================================ */
function generateRow(opts, ctx, partialRow = null) {
  const { product, periodFrom, periodTo, nationalityWeights, maxGuests } = opts;
  const { usedIds, usedNames, dateCountMap, nationalitySequence, sequenceIdx } = ctx;

  // 국적: 미리 분배된 시퀀스에서 가져옴 (없으면 새로 분배)
  const country = (partialRow && partialRow.국적) || nationalitySequence[sequenceIdx];

  // 각 셀: partial이 있으면 유지, 없으면 새로 생성
  const row = {};
  row['NO.'] = (partialRow && partialRow['NO.']) || (ctx.no || 0);

  // 사용자 입력 예약번호는 그대로 유지 + 영구 풀에 추가 (이후 중복 방지)
  if (partialRow && partialRow['예약번호']) {
    row['예약번호'] = partialRow['예약번호'];
    usedIds.add(partialRow['예약번호']);
  } else {
    row['예약번호'] = generateBookingId(usedIds);
  }

  row['상품명'] = (partialRow && partialRow['상품명']) || product;

  // 사용자 입력 이름은 그대로 + 영구 풀에 추가
  if (partialRow && partialRow['이름']) {
    row['이름'] = partialRow['이름'];
    usedNames.add(partialRow['이름']);
  } else {
    row['이름'] = pickName(country, usedNames);
  }

  row['국적'] = country;
  row['예약인원'] = (partialRow && partialRow['예약인원']) || ctx.presetGuest || pickGuests(maxGuests);

  const useDate = (partialRow && partialRow['이용일']) || pickUseDate(periodFrom, periodTo, country, dateCountMap);
  row['이용일'] = useDate;
  row['예약일'] = (partialRow && partialRow['예약일']) || pickBookingDate(useDate);
  row['상태'] = (partialRow && partialRow['상태']) || pickStatus(useDate);

  return row;
}

/* ============================================================
 * 전체 데이터셋 생성 — 옵션 + (선택) 업로드 데이터 + 부분 채움
 * ============================================================ */
function generateAll(opts, uploadedRows = null) {
  const usedIds = loadUsedBookingIds();
  const usedNames = loadUsedNames();
  const dateCountMap = {};

  // 행 수 결정 — 업로드 데이터가 있으면 그 행 수, 없으면 총인원을 행별로 누적 배분
  let totalRows;
  let presetGuests = null; // 순수 생성 모드: 행별 예약인원 사전 배분 (합계 = genPeople 정확 일치 보장)
  if (uploadedRows && uploadedRows.length > 0) {
    totalRows = uploadedRows.length;
  } else {
    // 입력한 총인원을 초과/미달 없이 정확히 맞춤 — 가중 랜덤 인원을 누적하다
    // 남은 인원보다 큰 값이 나오면 남은 만큼으로 절단하여 마지막 행에서 합계를 0으로 수렴
    const target = Math.max(1, opts.genPeople || 100);
    presetGuests = [];
    let remaining = target;
    while (remaining > 0) {
      let g = pickGuests(opts.maxGuests);
      if (g > remaining) g = remaining; // 목표 초과 방지 — 합계가 target을 넘지 않음
      presetGuests.push(g);
      remaining -= g;
    }
    totalRows = presetGuests.length;
  }
  dateCountMap._total = totalRows;

  // 국적 시퀀스 분배 (업로드 데이터의 국적 셀이 채워진 행은 시퀀스에서 제외)
  let needAutoCountry = totalRows;
  if (uploadedRows) {
    needAutoCountry = uploadedRows.filter(r => !r || !r['국적']).length;
  }
  const autoCountries = distributeNationalities(opts.nationalityWeights, needAutoCountry);

  const rows = [];
  let autoIdx = 0;
  for (let i = 0; i < totalRows; i++) {
    const partial = uploadedRows ? uploadedRows[i] : null;
    const ctx = {
      usedIds,
      usedNames,
      dateCountMap,
      nationalitySequence: autoCountries,
      sequenceIdx: autoIdx,
      no: i + 1,
      presetGuest: presetGuests ? presetGuests[i] : null
    };
    // partial.국적이 있으면 autoIdx 안 늘어남
    if (!partial || !partial['국적']) autoIdx++;

    rows.push(generateRow(opts, ctx, partial));
  }

  saveUsedBookingIds(usedIds);
  saveUsedNames(usedNames);
  return rows;
}
</script>
