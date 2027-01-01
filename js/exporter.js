(function (root) {
  'use strict';

  const VC = (root.VocaCore = root.VocaCore || {});

  const DEFAULT_EXPORT_OPTIONS = {
    scope: 'all',          // 기본값: 언급된 모든 단어 전체 (N -> N-1 -> ... -> 1)
    includePos: true,
    includeMerged: true,   // 기본 포함: 마지막 열 통합 뜻 (참고)
    includeCheck: false,   // 옵션: 선택 시 마지막에 암기 체크 열 추가
    splitByTier: false
  };

  function getKstParts() {
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      const parts = {};
      formatter.formatToParts(new Date()).forEach((p) => {
        parts[p.type] = p.value;
      });
      const hh = parts.hour === '24' ? '00' : parts.hour;
      return {
        label: `${parts.year}-${parts.month}-${parts.day} ${hh}:${parts.minute} (KST)`,
        fileTag: `${parts.year}-${parts.month}-${parts.day}_${hh}${parts.minute}`
      };
    } catch (_err) {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const timeStr = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      return {
        label: `${dateStr} ${timeStr} (KST)`,
        fileTag: `${dateStr}_${pad(d.getHours())}${pad(d.getMinutes())}`
      };
    }
  }

  function getTargetRecords(analysis, exportOptions) {
    const opts = Object.assign({}, DEFAULT_EXPORT_OPTIONS, exportOptions || {});
    if (opts.scope === 'common') {
      return analysis.commonWords.slice();
    }
    return analysis.allMentionedWordsSorted.slice();
  }

  function getWordbookMeaningCell(record, wordbookId) {
    const src = record.sourceMap && record.sourceMap[wordbookId];
    if (!src) return ''; // 미수록: 공백
    const meaning = String(src.meaning || '').trim();
    return meaning || '(수록·뜻 미기재)';
  }

  function buildWordSheetAoa(analysis, records, exportOptions) {
    const opts = Object.assign({}, DEFAULT_EXPORT_OPTIONS, exportOptions || {});
    const fixedHeaders = analysis.fixedHeaders || [];

    const headerRow = ['번호', '영단어', '의미'];
    if (opts.includePos) headerRow.push('품사');
    headerRow.push(
      '출현 권수',
      '출현 비율(%)',
      '출현 등급',
      ...fixedHeaders.map((h) => h.header)
    );
    if (opts.includeMerged) headerRow.push('통합 뜻 (참고)');
    if (opts.includeCheck) headerRow.push('암기 체크');

    const aoa = [headerRow];

    records.forEach((rec, idx) => {
      const matchedMeaning = (VC.PosEngine && typeof VC.PosEngine.buildPosMatchedMeaning === 'function')
        ? VC.PosEngine.buildPosMatchedMeaning(rec)
        : (rec.mergedMeaning || '');

      const row = [idx + 1, rec.displayWord, matchedMeaning];
      if (opts.includePos) row.push(rec.pos || '');
      row.push(
        rec.count,
        Number(rec.ratio.toFixed(1)),
        rec.tierLabel
      );

      // 카드/업로드 순서 고정 단어장별 개별 의미 열
      fixedHeaders.forEach((h) => {
        row.push(getWordbookMeaningCell(rec, h.wordbookId));
      });

      if (opts.includeMerged) row.push(rec.mergedMeaning || '');
      if (opts.includeCheck) row.push('☐');

      aoa.push(row);
    });

    return aoa;
  }

  function buildSheet1Data(analysis, exportOptions) {
    const records = getTargetRecords(analysis, exportOptions);
    return {
      records,
      aoa: buildWordSheetAoa(analysis, records, exportOptions)
    };
  }

  function buildSummarySheetData(analysis, exportOptions, kstLabel) {
    const opts = Object.assign({}, DEFAULT_EXPORT_OPTIONS, exportOptions || {});
    const targetRecords = getTargetRecords(analysis, opts);

    const cov = analysis.posCoverage;
    const covDetail = cov && cov.bySource
      ? `원본 ${cov.bySource.column || 0} / 뜻 태그 ${cov.bySource['meaning-tag'] || 0} / 사전 ${cov.bySource.dict || 0} / 어미 추론 ${cov.bySource['ko-heuristic'] || 0} / 접미사 ${cov.bySource['en-suffix'] || 0}`
      : '-';

    const aoa = [
      ['VocaCore 공통 어휘 대시보드 요약 보고서'],
      ['생성 일시', kstLabel],
      ['활성 단어장 수', `${analysis.activeCount}권`],
      ['내보내기 범위', opts.scope === 'all' ? '언급된 모든 단어 전체 (N → N-1 → … → 1권 순)' : `대시보드 기준 (${analysis.effectiveMinCount}권 이상)`],
      ['내보내기 단어 수', targetRecords.length],
      ['전체 고유 어휘 (합집합)', analysis.unionCount],
      [`공통 어휘 (${analysis.effectiveMinCount}권 이상)`, analysis.commonCount],
      ['전체 대비 공통 비율(%)', analysis.commonRatioPercent],
      [`완전 공통 (${analysis.activeCount}/${analysis.activeCount}권)`, analysis.allCommonCount],
      ['평균 단어장 간 중복률 (Jaccard %)', analysis.avgJaccardPercent],
      ['평균 출현 권수', analysis.avgWordbookCount],
      ['오프라인 품사 자동 채우기', cov && cov.enabled ? '적용' : '미적용'],
      ['품사 채움률(%)', cov ? `${cov.fillRatioPercent}% (${cov.filledCount}/${cov.totalCount}) · ${covDetail}` : '-'],
      [],
      ['1. 업로드 순서 고정 단어장별 통계'],
      ['순번', '단어장 이름 (고정 열제목)', '총 고유 단어', '완전 공통', '부분 공통', '단독/미충족', '공통 단어 합계', '공통 비율(%)']
    ];

    analysis.perWordbook.forEach((wb, idx) => {
      aoa.push([
        idx + 1,
        wb.header,
        wb.total,
        wb.allCommon,
        wb.partialCommon,
        wb.belowThreshold,
        wb.commonInBook,
        wb.commonPct
      ]);
    });

    aoa.push([]);
    aoa.push(['2. 출현 권수별(Tier) 어휘 분포']);
    aoa.push(['출현 등급', '단어 수', '전체 대비 비율(%)', '대시보드 기준 포함']);

    analysis.tierDistribution.forEach((t) => {
      aoa.push([t.label, t.count, t.ratioPercent, t.isCommon ? '포함' : '-']);
    });

    if (analysis.activeCount >= 2) {
      aoa.push([]);
      aoa.push(['3. 쌍별 교집합 요약 (포함률 % / Jaccard %)']);
      const headers = analysis.fixedHeaders;
      aoa.push(['단어장', ...headers.map((h) => h.header)]);
      analysis.pairwiseMatrix.forEach((row, i) => {
        aoa.push([
          headers[i].header,
          ...row.map((cell) => cell.isDiag
            ? `전체 ${cell.intersection}개`
            : `${cell.intersection}개 (${cell.inclusionPct}% / J:${cell.jaccardPct}%)`)
        ]);
      });
    }

    return aoa;
  }

  function buildMatrixSheetData(analysis, records) {
    const fixedHeaders = analysis.fixedHeaders || [];
    const aoa = [
      ['번호', '영단어', '출현 권수', '출현 비율(%)', ...fixedHeaders.map((h) => h.header)]
    ];

    records.forEach((rec, idx) => {
      const row = [idx + 1, rec.displayWord, rec.count, Number(rec.ratio.toFixed(1))];
      fixedHeaders.forEach((h) => {
        const src = rec.sourceMap && rec.sourceMap[h.wordbookId];
        if (!src) {
          row.push('-');
        } else {
          row.push(src.unit ? `O (${src.unit})` : 'O');
        }
      });
      aoa.push(row);
    });

    return aoa;
  }

  function charDisplayWidth(str) {
    let w = 0;
    const s = String(str == null ? '' : str);
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code >= 0x1100 && code <= 0xD7AF) {
        w += 2;
      } else if (code >= 0xFF01 && code <= 0xFF60) {
        w += 2;
      } else {
        w += 1;
      }
    }
    return w;
  }

  function calcColWidths(aoa) {
    const maxCol = aoa.reduce((m, r) => Math.max(m, (r && r.length) || 0), 0);
    const widths = [];
    for (let c = 0; c < maxCol; c++) {
      let best = 8;
      const limit = Math.min(aoa.length, 400);
      for (let r = 0; r < limit; r++) {
        const val = aoa[r] ? aoa[r][c] : '';
        const w = charDisplayWidth(val);
        if (w > best) best = w;
      }
      widths.push({ wch: Math.min(48, Math.max(8, best + 3)) });
    }
    return widths;
  }

  function sanitizeSheetName(name, usedNames) {
    let cleaned = String(name || 'Sheet')
      .replace(/[\\/?*[\]:]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 31);
    if (!cleaned) cleaned = 'Sheet';
    let candidate = cleaned;
    let i = 2;
    while (usedNames.has(candidate)) {
      const suffix = ` (${i++})`;
      candidate = cleaned.slice(0, 31 - suffix.length) + suffix;
    }
    usedNames.add(candidate);
    return candidate;
  }

  function buildFilename(analysis, exportOptions, ext) {
    const opts = Object.assign({}, DEFAULT_EXPORT_OPTIONS, exportOptions || {});
    const kst = getKstParts();
    const targetRecords = getTargetRecords(analysis, opts);
    const scopeTag = opts.scope === 'common'
      ? `${analysis.effectiveMinCount}권이상_${targetRecords.length}단어`
      : `전체${targetRecords.length}단어`;
    return `VocaCore_공통단어장_${scopeTag}_${analysis.activeCount}권_${kst.fileTag}.${ext}`;
  }

  function csvEscape(cell) {
    const str = String(cell == null ? '' : cell);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv(analysis, exportOptions) {
    const { aoa } = buildSheet1Data(analysis, exportOptions);
    const csvLines = aoa.map((row) => row.map(csvEscape).join(','));
    const csvContent = '\uFEFF' + csvLines.join('\r\n');
    const filename = buildFilename(analysis, exportOptions, 'csv');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, filename);
    return { filename, count: aoa.length - 1, format: 'csv' };
  }

  function exportXlsx(analysis, exportOptions) {
    const opts = Object.assign({}, DEFAULT_EXPORT_OPTIONS, exportOptions || {});
    if (!root.XLSX) {
      return exportCsv(analysis, opts);
    }

    const XLSX = root.XLSX;
    const kst = getKstParts();
    const wb = XLSX.utils.book_new();
    const usedNames = new Set();

    // Sheet 1: 공통 단어장 (기본: 언급된 모든 단어 N -> N-1 -> ... -> 1 + 고정 단어장 열제목)
    const { records, aoa: sheet1Aoa } = buildSheet1Data(analysis, opts);
    const ws1 = XLSX.utils.aoa_to_sheet(sheet1Aoa);
    ws1['!cols'] = calcColWidths(sheet1Aoa);
    ws1['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, sheet1Aoa.length - 1), c: sheet1Aoa[0].length - 1 } }) };
    XLSX.utils.book_append_sheet(wb, ws1, sanitizeSheetName('공통 단어장', usedNames));

    // Sheet 2: 대시보드 요약
    const summaryAoa = buildSummarySheetData(analysis, opts, kst.label);
    const ws2 = XLSX.utils.aoa_to_sheet(summaryAoa);
    ws2['!cols'] = calcColWidths(summaryAoa);
    XLSX.utils.book_append_sheet(wb, ws2, sanitizeSheetName('대시보드 요약', usedNames));

    // Sheet 3: 출처 매트릭스
    const matrixAoa = buildMatrixSheetData(analysis, records);
    const ws3 = XLSX.utils.aoa_to_sheet(matrixAoa);
    ws3['!cols'] = calcColWidths(matrixAoa);
    XLSX.utils.book_append_sheet(wb, ws3, sanitizeSheetName('출처 매트릭스', usedNames));

    // Optional: 출현 권수별 시트 분리
    if (opts.splitByTier && analysis.activeCount >= 2) {
      for (let tier = analysis.activeCount; tier >= 1; tier--) {
        const tierRecords = records.filter((r) => r.count === tier);
        if (!tierRecords.length) continue;
        const tierTitle = tier === 1 ? '1권 단독' : `${tier}권 공통`;
        const tierAoa = buildWordSheetAoa(analysis, tierRecords, opts);
        const wsTier = XLSX.utils.aoa_to_sheet(tierAoa);
        wsTier['!cols'] = calcColWidths(tierAoa);
        XLSX.utils.book_append_sheet(wb, wsTier, sanitizeSheetName(tierTitle, usedNames));
      }
    }

    const filename = buildFilename(analysis, opts, 'xlsx');
    XLSX.writeFile(wb, filename);
    return { filename, count: records.length, format: 'xlsx' };
  }

  VC.Exporter = {
    DEFAULT_EXPORT_OPTIONS,
    buildSheet1Data,
    buildSummarySheetData,
    buildMatrixSheetData,
    calcColWidths,
    buildFilename,
    exportXlsx,
    exportCsv
  };
})(typeof window !== 'undefined' ? window : globalThis);
