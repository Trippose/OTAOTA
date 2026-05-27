<script>
/* 한국어: 엑셀·PDF 내보내기 + 엑셀 업로드 파싱 + Noto Sans KR 폰트 로드 */

/* ============================================================
 * 파일명 정제 (사용자 입력 안전화)
 * ============================================================ */
function sanitizeFilename(name) {
  return (name || '예약리스트').replace(/[^\w가-힣\-_]/g, '_').slice(0, 80);
}

function buildFilename(prefix, ext) {
  const cond = readConditions();
  const product = sanitizeFilename(cond.product);
  const period = `${cond.periodFrom}_${cond.periodTo}`;
  return `${prefix}_${product}_${period}_${state.rows.length}건.${ext}`;
}

/* ============================================================
 * 엑셀 내보내기 (SheetJS)
 * ============================================================ */
function exportExcel() {
  if (state.rows.length === 0) {
    toast('생성된 데이터가 없습니다', 'error');
    return;
  }

  // 데이터 변환 (국적·상태는 현재 표기 언어 반영)
  const headerRow = COLUMN_KEYS.slice();
  const dataRows = state.rows.map(r => COLUMN_KEYS.map(k => {
    const v = r[k];
    if (k === '국적') return localizeCountry(v);
    if (k === '상태') return localizeStatus(v);
    if (k === '예약인원') return typeof v === 'number' ? v : (parseInt(v) || 0);
    return v;
  }));

  const totalRowLabel = '합계';
  const N = dataRows.length;
  const peopleColIdx = COLUMN_KEYS.indexOf('예약인원');
  const peopleColLetter = XLSX.utils.encode_col(peopleColIdx);
  const sumFormula = `SUBTOTAL(9,${peopleColLetter}2:${peopleColLetter}${N + 1})`;
  const summedTotal = dataRows.reduce((s, row) => s + (parseInt(row[peopleColIdx]) || 0), 0);

  const totalRow = COLUMN_KEYS.map((_, i) => (i === 0 ? totalRowLabel : ''));
  const aoa = [headerRow, ...dataRows, totalRow];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // 공통 테두리·정렬 스타일
  const thinBorder = {
    top:    { style: 'thin', color: { rgb: '000000' } },
    bottom: { style: 'thin', color: { rgb: '000000' } },
    left:   { style: 'thin', color: { rgb: '000000' } },
    right:  { style: 'thin', color: { rgb: '000000' } }
  };
  const centerAlign = { horizontal: 'center', vertical: 'center', wrapText: false };
  const totalRowIdx = N + 1;

  // 모든 데이터 셀에 테두리 + 가운데 정렬
  for (let r = 1; r <= N; r++) {
    for (let c = 0; c < COLUMN_KEYS.length; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) {
        ws[addr] = { t: 's', v: '' };
      }
      ws[addr].s = {
        border: thinBorder,
        alignment: centerAlign,
        font: { name: '맑은 고딕', sz: 10 }
      };
    }
  }

  // NO. 컬럼 SUBTOTAL(103) — 필터 적용 시 자동 번호 갱신
  for (let r = 1; r <= N; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 0 });
    ws[addr] = {
      t: 'n',
      f: `SUBTOTAL(103,$B$2:B${r + 1})`,
      v: r,
      s: { border: thinBorder, alignment: centerAlign, font: { name: '맑은 고딕', sz: 10 } }
    };
  }

  // 헤더 — 굵게 + 가운데 + 옅은 회색 배경 + 테두리
  COLUMN_KEYS.forEach((_, idx) => {
    const addr = XLSX.utils.encode_cell({ r: 0, c: idx });
    if (ws[addr]) {
      ws[addr].s = {
        font: { bold: true, name: '맑은 고딕', sz: 11, color: { rgb: 'FFFFFF' } },
        alignment: centerAlign,
        border: thinBorder,
        fill: { fgColor: { rgb: '2563EB' }, patternType: 'solid' }
      };
    }
  });

  // 합계 행 — 빨간색 굵게 + 가운데 + 테두리 + 옅은 노랑 배경
  for (let c = 0; c < COLUMN_KEYS.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: totalRowIdx, c });
    if (!ws[addr]) ws[addr] = { t: 's', v: '' };
    ws[addr].s = {
      font: { bold: true, color: { rgb: 'FF0000' }, name: '맑은 고딕', sz: 11 },
      alignment: centerAlign,
      border: thinBorder,
      fill: { fgColor: { rgb: 'FEF3C7' }, patternType: 'solid' }
    };
  }
  // 합계 라벨 (A열) + 인원 SUBTOTAL 셀
  ws[XLSX.utils.encode_cell({ r: totalRowIdx, c: 0 })] = {
    t: 's', v: totalRowLabel,
    s: {
      font: { bold: true, color: { rgb: 'FF0000' }, name: '맑은 고딕', sz: 11 },
      alignment: centerAlign,
      border: thinBorder,
      fill: { fgColor: { rgb: 'FEF3C7' }, patternType: 'solid' }
    }
  };
  ws[XLSX.utils.encode_cell({ r: totalRowIdx, c: peopleColIdx })] = {
    t: 'n', f: sumFormula, v: summedTotal,
    s: {
      font: { bold: true, color: { rgb: 'FF0000' }, name: '맑은 고딕', sz: 12 },
      alignment: centerAlign,
      border: thinBorder,
      fill: { fgColor: { rgb: 'FEF3C7' }, patternType: 'solid' }
    }
  };

  // 컬럼 폭
  ws['!cols'] = [
    { wch: 6 }, { wch: 14 }, { wch: 24 }, { wch: 22 }, { wch: 10 },
    { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }
  ];

  // 사용 범위 갱신
  ws['!ref'] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: totalRowIdx, c: COLUMN_KEYS.length - 1 }
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '예약리스트');
  XLSX.writeFile(wb, buildFilename('예약리스트', 'xlsx'));
  toast(`엑셀 다운로드 완료 (테두리·가운데 정렬·합계 빨간색 적용, ${summedTotal}명)`, 'success');
}

/* ============================================================
 * 엑셀 템플릿 다운로드 (빈 헤더만)
 * ============================================================ */
function downloadTemplate() {
  // 헤더 + NO. 1~100 미리 채운 빈 행 100개 (사용자가 빈 셀에 값 채워 업로드)
  const aoa = [COLUMN_KEYS];
  for (let i = 1; i <= 100; i++) {
    aoa.push([i, '', '', '', '', '', '', '', '']);
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [
    { wch: 6 },   // NO.
    { wch: 14 },  // 예약번호
    { wch: 24 },  // 상품명
    { wch: 22 },  // 이름
    { wch: 10 },  // 국적
    { wch: 10 },  // 예약인원
    { wch: 12 },  // 이용일
    { wch: 12 },  // 예약일
    { wch: 10 }   // 상태
  ];
  // 헤더 행 굵게 + 정렬 (SheetJS 무료 버전은 일부 스타일 무시 — 색·테두리 미지원, 폭·헤더는 작동)
  COLUMN_KEYS.forEach((_, idx) => {
    const addr = XLSX.utils.encode_cell({ r: 0, c: idx });
    if (ws[addr]) ws[addr].s = { font: { bold: true }, alignment: { horizontal: 'center' } };
  });
  // NO. 셀(1~100) 가운데 정렬
  for (let r = 1; r <= 100; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 0 });
    if (ws[addr]) ws[addr].s = { alignment: { horizontal: 'center' } };
  }
  // 사용 범위 명시 (Excel이 데이터 영역으로 인식하여 격자 표시)
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 100, c: COLUMN_KEYS.length - 1 } });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '예약리스트_템플릿');
  XLSX.writeFile(wb, '예약리스트_템플릿_100건.xlsx');
  toast('템플릿 다운로드 완료 (NO. 1~100 자동 채움)', 'success');
}

/* ============================================================
 * 엑셀 업로드 파싱 — 헤더 매칭 + 셀별 빈칸 식별
 * ============================================================ */
function parseUploadedExcel(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const wb = XLSX.read(data, { type: 'array' });

      const sheets = wb.SheetNames;
      if (sheets.length === 0) { toast('시트가 없습니다', 'error'); return; }
      if (sheets.length > 1) toast(`시트 ${sheets.length}개 중 첫 번째만 사용`, '');

      const ws = wb.Sheets[sheets[0]];
      const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (aoa.length === 0) { toast('데이터가 비어있습니다', 'error'); return; }

      const headers = aoa[0].map(h => String(h || '').trim());
      const rowsData = aoa.slice(1);

      // 행 상한 검사 (보안)
      if (rowsData.length > 10000) {
        toast('행 수가 10,000건을 초과합니다', 'error');
        return;
      }

      // 헤더 매칭
      const headerIndex = {};
      const unknown = [];
      headers.forEach((h, i) => {
        if (COLUMN_KEYS.includes(h)) headerIndex[h] = i;
        else if (h) unknown.push(h);
      });
      if (unknown.length > 0) {
        toast(`알 수 없는 헤더 무시: ${unknown.join(', ')}`, 'error');
      }

      // 행 데이터 변환 — 셀별 source 표시
      const parsed = rowsData.map(arr => {
        const row = {};
        const source = {};
        COLUMN_KEYS.forEach(k => {
          const i = headerIndex[k];
          if (i === undefined) {
            row[k] = '';
            source[k] = 'empty';
            return;
          }
          const v = arr[i];
          const isEmpty = v === undefined || v === null || v === '' || (typeof v === 'string' && !v.trim());
          if (isEmpty) {
            row[k] = '';
            source[k] = 'empty';
          } else {
            row[k] = String(v).trim();
            source[k] = 'upload';
          }
        });
        row._source = source;
        return row;
      });

      // 빈 행 제외 (모든 셀이 빈 행)
      const filtered = parsed.filter(r => COLUMN_KEYS.some(k => r[k] && r[k] !== ''));

      if (filtered.length === 0) {
        toast('업로드 데이터에 유효 행이 없습니다', 'error');
        return;
      }

      state.uploaded = filtered;

      // 빈 셀 수 계산
      const emptyCount = filtered.reduce((s, r) =>
        s + COLUMN_KEYS.filter(k => r._source[k] === 'empty').length, 0);

      const statusEl = document.getElementById('uploadStatus');
      statusEl.replaceChildren();
      statusEl.appendChild(document.createTextNode(`상태: `));
      const loaded = document.createElement('span');
      loaded.className = 'loaded';
      loaded.textContent = `${filtered.length}행 로드 (빈칸 ${emptyCount}개)`;
      statusEl.appendChild(loaded);
      statusEl.appendChild(document.createTextNode(' — [🎲 빈칸 랜덤 채우기]를 누르세요'));

      document.getElementById('btnClearUpload').style.display = 'inline-block';

      // 결과 테이블에 즉시 표시 (빈 셀 placeholder)
      state.rows = filtered.map((r, i) => ({
        ...r,
        'NO.': i + 1
      }));
      renderTable();
      toast(`엑셀 ${filtered.length}행 로드됨`, 'success');

    } catch (err) {
      console.error(err);
      toast('엑셀 파싱 실패: ' + err.message, 'error');
    }
  };
  reader.readAsArrayBuffer(file);
}

function clearUpload() {
  state.uploaded = null;
  document.getElementById('uploadStatus').textContent = '상태: 미업로드 — 업로드 없이 신규 생성 가능';
  document.getElementById('btnClearUpload').style.display = 'none';
  document.getElementById('excelUpload').value = '';
  state.rows = [];
  renderTable();
  toast('업로드 해제됨');
}

/* ============================================================
 * PDF 내보내기 — jsPDF + Noto Sans KR 임베드
 * ============================================================ */
let _notoFontBase64 = null;

async function loadNotoFont() {
  if (_notoFontBase64) return _notoFontBase64;
  try {
    const res = await fetch('./fonts/NotoSansKR-Regular.ttf');
    const buf = await res.arrayBuffer();
    let binary = '';
    const bytes = new Uint8Array(buf);
    const chunkSize = 32768;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    _notoFontBase64 = btoa(binary);
    return _notoFontBase64;
  } catch (e) {
    console.warn('[exporter] Noto Sans KR 로드 실패 — 영문만 출력', e);
    return null;
  }
}

async function exportPDF() {
  if (state.rows.length === 0) {
    toast('생성된 데이터가 없습니다', 'error');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  // 한글 폰트 임베드
  const fontB64 = await loadNotoFont();
  if (fontB64) {
    doc.addFileToVFS('NotoSansKR-Regular.ttf', fontB64);
    doc.addFont('NotoSansKR-Regular.ttf', 'NotoSansKR', 'normal');
    doc.setFont('NotoSansKR');
  }

  // 헤더
  doc.setFontSize(14);
  doc.text('OTA 예약 리스트', 40, 36);
  doc.setFontSize(9);
  const cond = readConditions();
  doc.text(
    `상품: ${cond.product}  /  기간: ${cond.periodFrom} ~ ${cond.periodTo}  /  총 ${state.rows.length}건  /  생성: ${formatDateTime(new Date())}`,
    40, 54
  );

  // 표 데이터
  const head = [COLUMN_KEYS];
  const body = state.rows.map(r => COLUMN_KEYS.map(k => {
    const v = r[k];
    if (v === undefined || v === null || v === '') return '';
    if (k === '국적') return localizeCountry(v);
    if (k === '상태') return localizeStatus(v);
    if (k === '예약인원') return `${v}명`;
    return String(v);
  }));

  doc.autoTable({
    head, body,
    startY: 68,
    styles: {
      font: fontB64 ? 'NotoSansKR' : 'helvetica',
      fontSize: 8,
      cellPadding: 4
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontStyle: 'normal'
    },
    columnStyles: {
      0: { cellWidth: 30 },   // NO
      1: { cellWidth: 70 },   // 예약번호
      2: { cellWidth: 120 },  // 상품명
      3: { cellWidth: 100 },  // 이름
      4: { cellWidth: 60 },   // 국적
      5: { cellWidth: 50 },   // 인원
      6: { cellWidth: 65 },   // 이용일
      7: { cellWidth: 65 },   // 예약일
      8: { cellWidth: 60 }    // 상태
    },
    didDrawPage: (data) => {
      const pageStr = `Page ${doc.internal.getCurrentPageInfo().pageNumber}`;
      doc.setFontSize(8);
      doc.text(pageStr, doc.internal.pageSize.getWidth() - 60, doc.internal.pageSize.getHeight() - 20);
    }
  });

  doc.save(buildFilename('예약리스트', 'pdf'));
  toast('PDF 다운로드 완료', 'success');
}
</script>
