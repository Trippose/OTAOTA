<script>
/* 한국어: 초기화 + 이벤트 바인딩 (DOMContentLoaded 또는 즉시 실행 — 빌드 후 script 재주입 시 readyState 체크) */

function __initApp() {
  // 상품명 드롭다운 초기화
  renderProductSelect();

  // 프리셋·히스토리 초기화
  renderPresets();
  renderHistory();
  renderCustomCountries();

  // 마지막 조건 자동 복원
  const last = lsGet(LS.LAST, null);
  if (last) applyConditions(last);

  // 표기 언어 토글
  document.querySelectorAll('#langToggle button').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });

  // 상품명 — 드롭다운 ↔ 직접 입력 토글
  document.getElementById('btnToggleProductInput').addEventListener('click', () => {
    const sel = document.getElementById('productSelect');
    const inp = document.getElementById('productInput');
    if (inp.style.display === 'none') {
      sel.style.display = 'none';
      inp.style.display = '';
      inp.value = sel.value;
      inp.focus();
    } else {
      const val = inp.value.trim();
      if (val) {
        addProductToPool(val);
        document.getElementById('productSelect').value = val;
      }
      sel.style.display = '';
      inp.style.display = 'none';
    }
  });

  // 기간 — 라디오 클릭 시 달력에 자동 채움 (직접 입력만 편집 가능)
  function syncPeriodToDates() {
    const mode = document.querySelector('input[name="period"]:checked').value;
    const dateFrom = document.getElementById('dateFrom');
    const dateTo = document.getElementById('dateTo');
    if (mode === 'custom') {
      // 편집 가능 — 기존 값 유지, 비어있으면 지난달 기본
      dateFrom.readOnly = false;
      dateTo.readOnly = false;
      if (!dateFrom.value || !dateTo.value) {
        const { from, to } = computePeriod('lastMonth');
        if (!dateFrom.value) dateFrom.value = from;
        if (!dateTo.value) dateTo.value = to;
      }
    } else {
      // 지난달/이번달 — 자동 채움 + 읽기 전용
      const { from, to } = computePeriod(mode);
      dateFrom.value = from;
      dateTo.value = to;
      dateFrom.readOnly = true;
      dateTo.readOnly = true;
    }
  }
  document.querySelectorAll('input[name="period"]').forEach(r => {
    r.addEventListener('change', () => { syncPeriodToDates(); scheduleAutoRegen(); });
  });
  document.getElementById('dateFrom').addEventListener('input', scheduleAutoRegen);
  document.getElementById('dateTo').addEventListener('input', scheduleAutoRegen);
  syncPeriodToDates(); // 초기 로드 시 한 번

  // 기타 조건 변경 트리거
  document.getElementById('productSelect').addEventListener('change', scheduleAutoRegen);
  document.getElementById('productInput').addEventListener('input', scheduleAutoRegen);
  document.getElementById('genPeople').addEventListener('input', scheduleAutoRegen);
  document.getElementById('maxGuests').addEventListener('change', scheduleAutoRegen);

  // 비중 모드 라디오
  document.querySelectorAll('input[name="weightMode"]').forEach(r => {
    r.addEventListener('change', (e) => {
      state.weightMode = e.target.value;
      if (state.weightMode === 'strict') {
        rebalanceCountries();
      }
      updateCountrySum();
      scheduleAutoRegen();
    });
  });

  // 그룹 5개 행 (구미주·일본·중국·대만·홍콩) — 입력·잠금·+/-/-/+ 버튼 + 자동 재생성
  document.querySelectorAll('#countryGrid .country-row[data-group]').forEach(row => {
    const key = row.dataset.group;
    const inp = row.querySelector('input[type="number"]');
    inp.addEventListener('input', () => { rebalanceCountries(key); scheduleAutoRegen(); });
    const lockBtn = row.querySelector('.lock-toggle');
    if (lockBtn) lockBtn.addEventListener('click', () => { toggleGroupLock(key); scheduleAutoRegen(); });
    const minusBtn = row.querySelector('.step-down');
    const plusBtn = row.querySelector('.step-up');
    if (minusBtn) minusBtn.addEventListener('click', () => {
      if (state.groupLocks[key]) return;
      const newVal = Math.max(0, (parseFloat(inp.value) || 0) - 5);
      inp.value = newVal;
      rebalanceCountries(key);
      scheduleAutoRegen();
    });
    if (plusBtn) plusBtn.addEventListener('click', () => {
      if (state.groupLocks[key]) return;
      const newVal = Math.min(100, (parseFloat(inp.value) || 0) + 5);
      inp.value = newVal;
      rebalanceCountries(key);
      scheduleAutoRegen();
    });
  });
  updateLockUI();
  updateCountrySum();

  // 편리 액션 6종 — 모두 자동 재생성 트리거
  document.getElementById('btnRealDist')?.addEventListener('click', () => { applyRealDistribution(); scheduleAutoRegen(); });
  document.getElementById('btnFillRemaining')?.addEventListener('click', () => { fillRemaining(); scheduleAutoRegen(); });
  document.getElementById('btnDistributeEqual')?.addEventListener('click', () => { distributeEqual(); scheduleAutoRegen(); });
  document.getElementById('btnZeroAll')?.addEventListener('click', () => { zeroAllCountries(); scheduleAutoRegen(); });
  document.getElementById('btnResetCountry')?.addEventListener('click', () => { resetCountryToDefault(); scheduleAutoRegen(); });
  document.getElementById('btnUnlockAll')?.addEventListener('click', () => { unlockAllCountries(); scheduleAutoRegen(); });

  // 개별 국가 select — onchange 시 자동 추가 + 옵션 갱신 + 토스트 안내
  const addCountrySel = document.getElementById('addCountrySelect');
  addCountrySel.addEventListener('change', (e) => {
    const iso = e.target.value;
    if (!iso) return;
    const info = COUNTRY_MAP[iso];
    addCustomCountry(iso);
    e.target.value = '';
    if (info) toast(`${info.ko} 추가됨 — 계속 다른 국가 추가 가능`, 'success');
    rebalanceCountries();
  });
  renderAddCountrySelect();

  // 메인 생성 버튼
  document.getElementById('btnGenerate').addEventListener('click', handleGenerate);

  // 프리셋 저장 / 마지막 복원
  document.getElementById('btnSavePreset').addEventListener('click', savePreset);
  document.getElementById('btnLoadLast').addEventListener('click', loadLast);

  // 엑셀 업로드
  document.getElementById('btnTemplate').addEventListener('click', downloadTemplate);
  document.getElementById('excelUpload').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) parseUploadedExcel(f);
  });
  document.getElementById('btnClearUpload').addEventListener('click', clearUpload);

  // 결과 액션
  document.getElementById('btnExcel').addEventListener('click', exportExcel);
  document.getElementById('btnPDF').addEventListener('click', exportPDF);
  document.getElementById('btnPrint').addEventListener('click', () => window.print());
  document.getElementById('btnClearResult').addEventListener('click', () => {
    if (state.rows.length > 0 && !confirm('현재 결과를 초기화하시겠습니까?')) return;
    state.rows = [];
    renderTable();
  });

  // 사이드바 메뉴
  document.getElementById('navHistory').addEventListener('click', () => {
    const p = document.getElementById('historyPanel');
    p.style.display = p.style.display === 'none' ? 'block' : 'none';
    renderHistory();
  });
  document.getElementById('navPresets').addEventListener('click', () => {
    document.getElementById('presetList').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('navReset').addEventListener('click', () => {
    if (!confirm('모든 저장 데이터(조건·프리셋·히스토리·상품명 풀·예약번호 풀)를 삭제합니다.\n계속하시겠습니까?')) return;
    clearAllStorage();
    state.rows = [];
    renderTable();
    renderProductSelect();
    renderPresets();
    renderHistory();
  });

  // 매뉴얼 모달
  const modal = document.getElementById('helpModal');
  const openModal = () => modal.classList.add('open');
  const closeModal = () => modal.classList.remove('open');
  document.getElementById('btnHelp')?.addEventListener('click', openModal);
  document.getElementById('navManual')?.addEventListener('click', openModal);
  document.getElementById('helpClose')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  // 첫 로드 — 빈 테이블 렌더 (헤더 + placeholder 행)
  renderTable();

  // 앱 상태 표시
  document.getElementById('appStatus').textContent = '준비 완료 · ' + new Date().toISOString().slice(0, 10);
}

// 빌드 후 script 재주입 시 readyState가 이미 'complete' → 즉시 실행
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', __initApp);
} else {
  __initApp();
}

/* ============================================================
 * 생성 핸들러
 * ============================================================ */
// 자동 재생성 — 첫 generate 후부터 활성, debounce 700ms
let _autoGenTimer = null;
function scheduleAutoRegen() {
  if (!state.autoRegen) return;          // 첫 클릭 전엔 비활성
  if (document.querySelector('#resultTbody td.editing')) return; // 셀 편집 중엔 멈춤
  clearTimeout(_autoGenTimer);
  _autoGenTimer = setTimeout(() => handleGenerate(true), 700);
}

function handleGenerate(isAuto) {
  try {
    const cond = readConditions();

    // 검증
    const totalPct = Object.values(cond.nationalityWeights).reduce((s, v) => s + v, 0);
    if (totalPct <= 0) {
      toast('국가 비중이 0입니다 — 최소 1개 그룹에 % 입력 필요', 'error');
      return;
    }
    if (!cond.genPeople || cond.genPeople < 1) {
      toast('총인원이 유효하지 않습니다', 'error');
      return;
    }
    if (cond.periodMode === 'custom' && (!cond.periodFrom || !cond.periodTo || cond.periodFrom > cond.periodTo)) {
      toast('직접 입력 기간이 유효하지 않습니다', 'error');
      return;
    }

    // 업로드 데이터가 있으면 그 데이터의 빈 셀만 채움
    const t0 = performance.now();
    const rows = generateAll(cond, state.uploaded);
    const ms = (performance.now() - t0).toFixed(1);

    state.rows = rows;
    renderTable();
    saveLast(cond);
    pushHistory(cond, rows);

    // 첫 생성 후 자동 재생성 활성화
    state.autoRegen = true;

    if (isAuto) {
      toast(`자동 재생성 — ${rows.length}건 (${ms}ms)`, 'success');
    } else {
      toast(`${rows.length}건 생성 완료 (${ms}ms) — 아래 결과 확인`, 'success');
      // 결과 영역으로 부드러운 스크롤
      const card = document.getElementById('resultCard');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (err) {
    console.error(err);
    toast('생성 실패: ' + err.message, 'error');
  }
}
</script>
