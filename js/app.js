(function (root) {
  'use strict';

  const VC = (root.VocaCore = root.VocaCore || {});
  const { SampleData, Parser, Analyzer, Visualizer, Exporter } = VC;
  const { escapeHtml, formatNumber } = Visualizer;

  const state = {
    wordbooks: [],
    nextId: 1,
    nextUploadOrder: 1, // 업로드 순번 (드래그앤드롭 재정렬 시 1..N으로 동기화)
    minCount: 2,
    normOptions: Object.assign({}, Parser.DEFAULT_NORM_OPTIONS),
    vizTab: 'heatmap',
    heatmapMetric: 'inclusion',
    tableFilter: {
      scope: 'all',     // 기본: 언급된 모든 단어 (N -> N-1 -> ... -> 1)
      viewMode: 'compare', // 기본: 단어장별 의미 열 비교 보기
      search: '',
      tierCount: null,
      wordbookId: null,
      pairIds: null,
      vennMask: null,
      sortBy: 'count-desc'
    },
    pagination: {
      page: 1,
      pageSize: 20
    },
    exportOptions: Object.assign({}, Exporter.DEFAULT_EXPORT_OPTIONS),
    analysis: null,
    mappingTargetId: null,
    mappingDraft: null
  };

  let searchTimer = null;
  let lastFocusedBeforeModal = null;
  let undoSnapshot = null;

  const dragState = {
    fromId: null,
    targetId: null,
    insertAfter: false
  };

  const el = {};

  function cacheElements() {
    const ids = [
      'xlsxWarningBanner', 'dismissBannerBtn',
      'btnHeaderSample', 'btnHeaderExport', 'btnLoadSample', 'btnClearAll',
      'dropZone', 'fileInput', 'wordbookList',
      'emptyState', 'btnEmptySelectFile', 'btnEmptyLoadSample',
      'dashboardContent', 'singleBookNotice',
      'minCountSlider', 'minCountLabel', 'sliderTicks',
      'presetAll', 'presetHalf', 'presetTwo',
      'optIgnoreCase', 'optStripIndex', 'optStripParens', 'optStripPunct', 'optAutoPos',
      'kpiGrid', 'bookRatioChart', 'tierChart',
      'heatmapMetricWrap', 'heatmapView', 'vennView', 'metaInsights',
      'explorerMetaDesc', 'tableSearch', 'tableSort', 'pageSizeSelect',
      'activeFiltersBar', 'vocaTableContainer', 'paginationBar',
      'exportPanel', 'exportSummaryBadge', 'exportHeaderPreview',
      'expIncludePos', 'expIncludeMerged', 'expIncludeCheck', 'expSplitByTier',
      'btnExportXlsx', 'btnExportCsv',
      'mappingModal', 'mappingModalTitle', 'mappingModalSubtitle',
      'btnCloseMapping', 'btnCancelMapping', 'btnApplyMapping',
      'mapSheetSelect', 'mapHasHeader', 'mapHeaderRow',
      'mapColWord', 'mapColMeaning', 'mapColPos', 'mapColUnit', 'mapColExample',
      'mappingPreview', 'toastContainer'
    ];
    ids.forEach((id) => {
      el[id] = document.getElementById(id);
    });
  }

  function showToast(message, type, options) {
    if (!el.toastContainer) return;
    const opts = options || {};
    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ` toast--${type}` : '');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    const dismiss = () => {
      toast.classList.add('toast--leaving');
      setTimeout(() => toast.remove(), 200);
    };

    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast__undo';
      actionBtn.textContent = opts.actionLabel;
      actionBtn.addEventListener('click', () => {
        opts.onAction();
        dismiss();
      });
      toast.appendChild(actionBtn);
    }

    el.toastContainer.appendChild(toast);
    setTimeout(dismiss, opts.duration || 3600);
  }

  function checkSheetJsAvailability() {
    if (!root.XLSX && el.xlsxWarningBanner) {
      el.xlsxWarningBanner.hidden = false;
    }
  }

  function nextColor(indexHint) {
    const palette = SampleData.WORDBOOK_COLORS;
    return palette[indexHint % palette.length];
  }

  function addParsedWordbook(parsed) {
    const id = `wb_${state.nextId++}`;
    const uploadOrder = state.nextUploadOrder++;
    const color = nextColor(uploadOrder - 1);
    const wb = Parser.createWordbookFromParsed(parsed, {
      id,
      uploadOrder,
      color,
      normOptions: state.normOptions
    });
    state.wordbooks.push(wb);
    return wb;
  }

  function resetInteractiveFilters() {
    state.tableFilter.tierCount = null;
    state.tableFilter.wordbookId = null;
    state.tableFilter.pairIds = null;
    state.tableFilter.vennMask = null;
    state.pagination.page = 1;
  }

  async function handleFilesUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    let added = 0;
    let failed = 0;
    if (el.dropZone) el.dropZone.classList.add('is-loading');

    try {
      // 브라우저가 전달한 FileList 순서 그대로 업로드 순번 부여
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          const parsed = await Parser.parseFile(file);
          const wb = addParsedWordbook(parsed);
          if (!wb.entries.length) {
            showToast(`"${wb.name}"에서 유효한 단어를 찾지 못했습니다. [매핑] 버튼으로 열을 확인해 주세요.`, 'error');
          }
          added++;
        } catch (err) {
          failed++;
          showToast(`${file.name}: ${err.message || '파일 처리 오류'}`, 'error');
        }
      }
    } finally {
      if (el.dropZone) el.dropZone.classList.remove('is-loading');
    }

    if (added > 0) {
      const activeCount = state.wordbooks.filter((w) => w.active).length;
      if (activeCount >= 2 && state.minCount < 2) {
        state.minCount = 2;
      }
      resetInteractiveFilters();
      renderAll();
      showToast(`${added}개의 단어장을 추가했습니다.${failed ? ` (실패 ${failed}건)` : ''}`, 'success');
    }

    if (el.fileInput) el.fileInput.value = '';
  }

  function loadSampleWordbooks() {
    const samples = SampleData.getSampleWordbooks();
    state.wordbooks = [];
    state.nextId = 1;
    state.nextUploadOrder = 1;
    samples.forEach((parsed) => addParsedWordbook(parsed));
    state.minCount = 2;
    state.tableFilter.search = '';
    if (el.tableSearch) el.tableSearch.value = '';
    resetInteractiveFilters();
    renderAll();
    showToast('시중 대표 단어장 스타일 샘플 4종을 불러왔습니다.', 'success');
  }

  function clearAllWordbooks() {
    if (!state.wordbooks.length) return;
    undoSnapshot = {
      wordbooks: state.wordbooks.slice(),
      nextId: state.nextId,
      nextUploadOrder: state.nextUploadOrder,
      minCount: state.minCount
    };
    state.wordbooks = [];
    state.nextId = 1;
    state.nextUploadOrder = 1;
    state.analysis = null;
    resetInteractiveFilters();
    renderAll();
    showToast('업로드된 단어장을 모두 삭제했습니다.', '', {
      actionLabel: '되돌리기',
      duration: 5000,
      onAction: () => {
        if (!undoSnapshot) return;
        state.wordbooks = undoSnapshot.wordbooks;
        state.nextId = undoSnapshot.nextId;
        state.nextUploadOrder = undoSnapshot.nextUploadOrder;
        state.minCount = undoSnapshot.minCount;
        undoSnapshot = null;
        renderAll();
        showToast('삭제한 단어장을 복원했습니다.', 'success');
      }
    });
  }

  function reparseAllWordbooks() {
    state.wordbooks.forEach((wb) => Parser.reparseWordbook(wb, state.normOptions));
    renderAll();
  }

  function clearDropIndicatorClasses() {
    if (!el.wordbookList) return;
    el.wordbookList.querySelectorAll('.wb-card').forEach((card) => {
      card.classList.remove(
        'is-drag-over-before',
        'is-drag-over-after',
        'is-drag-over-top',
        'is-drag-over-bottom'
      );
    });
  }

  function clearCardDragClasses() {
    if (!el.wordbookList) return;
    el.wordbookList.querySelectorAll('.wb-card').forEach((card) => {
      card.classList.remove(
        'is-dragging',
        'is-drag-over-before',
        'is-drag-over-after',
        'is-drag-over-top',
        'is-drag-over-bottom'
      );
    });
  }

  function resetDragState() {
    dragState.fromId = null;
    dragState.targetId = null;
    dragState.insertAfter = false;
    clearCardDragClasses();
  }

  function reorderWordbooks(fromId, targetId, insertAfter) {
    if (!fromId || !targetId || fromId === targetId) return false;
    const ordered = state.wordbooks.slice().sort((a, b) => a.uploadOrder - b.uploadOrder);
    const fromIndex = ordered.findIndex((w) => w.id === fromId);
    const targetIndex = ordered.findIndex((w) => w.id === targetId);
    if (fromIndex === -1 || targetIndex === -1) return false;

    const [moved] = ordered.splice(fromIndex, 1);
    const adjustedTarget = fromIndex < targetIndex ? targetIndex - 1 : targetIndex;
    const insertIndex = insertAfter ? adjustedTarget + 1 : adjustedTarget;
    if (insertIndex === fromIndex) return false;

    ordered.splice(insertIndex, 0, moved);
    ordered.forEach((wb, idx) => {
      wb.uploadOrder = idx + 1;
    });

    state.wordbooks = ordered;
    state.nextUploadOrder = ordered.length + 1;
    state.tableFilter.vennMask = null;
    renderAll();
    showToast(`"${moved.name}" 순서를 #${moved.uploadOrder}(으)로 변경했습니다.`, 'success', { duration: 2200 });
    return true;
  }

  function moveWordbookByOffset(wordbookId, delta) {
    const ordered = state.wordbooks.slice().sort((a, b) => a.uploadOrder - b.uploadOrder);
    const idx = ordered.findIndex((w) => w.id === wordbookId);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= ordered.length) return false;

    const changed = reorderWordbooks(wordbookId, ordered[nextIdx].id, delta > 0);
    if (changed && el.wordbookList) {
      const handle = el.wordbookList.querySelector(`[data-drag-handle="${wordbookId}"]`);
      if (handle && typeof handle.focus === 'function') handle.focus();
    }
    return changed;
  }

  function isExternalFileDrag(e) {
    if (dragState.fromId) return false;
    const types = e && e.dataTransfer && e.dataTransfer.types;
    return Boolean(types && Array.from(types).includes('Files'));
  }

  function renderWordbookCards() {
    if (!el.wordbookList) return;
    const hasBooks = state.wordbooks.length > 0;
    if (el.btnClearAll) el.btnClearAll.hidden = !hasBooks;
    // 빈 상태에서는 대표 온보딩 CTA에 집중하도록 상단 중복 샘플 버튼 숨김
    if (el.btnHeaderSample) el.btnHeaderSample.hidden = !hasBooks;
    if (el.btnLoadSample) el.btnLoadSample.hidden = !hasBooks;
    if (el.dropZone) el.dropZone.classList.toggle('dropzone--compact', hasBooks);

    const ordered = state.wordbooks.slice().sort((a, b) => a.uploadOrder - b.uploadOrder);
    const canReorder = ordered.length > 1;
    el.wordbookList.innerHTML = ordered.map((wb) => `
      <div class="wb-card ${wb.active ? '' : 'is-inactive'}" style="--wb-color: ${escapeHtml(wb.color)}" data-card-id="${escapeHtml(wb.id)}" draggable="${canReorder ? 'true' : 'false'}">
        <div class="wb-card__top">
          ${canReorder ? `
            <button type="button" class="wb-drag-handle" data-drag-handle="${escapeHtml(wb.id)}" aria-label="${escapeHtml(wb.name)} 순서 이동 (드래그 또는 방향키)" title="드래그하거나 방향키로 순서 변경">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/>
                <circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/>
                <circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/>
              </svg>
            </button>
          ` : ''}
          <span class="wb-order-badge" title="단어장 순서 (드래그앤드롭으로 변경 가능)">#${wb.uploadOrder}</span>
          <input
            type="text"
            class="wb-name-input"
            value="${escapeHtml(wb.name)}"
            data-rename-id="${escapeHtml(wb.id)}"
            aria-label="단어장 ${wb.uploadOrder} 이름 수정 (XLSX 열제목 반영)"
            title="수정하면 XLSX 열제목도 즉시 바뀝니다"
          >
          <label class="wb-active-toggle" title="대시보드 및 내보내기 포함 여부">
            <input type="checkbox" data-toggle-id="${escapeHtml(wb.id)}" ${wb.active ? 'checked' : ''} aria-label="${escapeHtml(wb.name)} 분석 포함">
          </label>
        </div>
        <div class="wb-card__meta">
          <span class="wb-card__file" title="${escapeHtml(wb.fileName)}">${escapeHtml(wb.fileName)}</span>
          <span class="wb-card__count">${formatNumber(wb.entries.length)}단어</span>
        </div>
        <div class="wb-card__actions">
          <span class="wb-card__sheet">시트: ${escapeHtml(wb.selectedSheet)}</span>
          <div class="wb-card__btns">
            <button type="button" class="wb-mini-btn" data-map-id="${escapeHtml(wb.id)}">매핑</button>
            <button type="button" class="wb-mini-btn wb-mini-btn--danger" data-delete-id="${escapeHtml(wb.id)}">삭제</button>
          </div>
        </div>
      </div>
    `).join('');

    if (canReorder) {
      el.wordbookList.querySelectorAll('.wb-card').forEach((card) => {
        const nameInput = card.querySelector('.wb-name-input');
        if (nameInput) {
          nameInput.addEventListener('focusin', () => {
            card.draggable = false;
          });
          nameInput.addEventListener('focusout', () => {
            card.draggable = true;
          });
        }
        card.querySelectorAll('.wb-name-input, .wb-active-toggle, .wb-mini-btn').forEach((ctrl) => {
          ctrl.addEventListener('mousedown', () => {
            card.draggable = false;
            window.addEventListener('mouseup', () => {
              const active = document.activeElement;
              if (!active || !active.closest || !active.closest('.wb-name-input') || !card.contains(active)) {
                card.draggable = true;
              }
            }, { once: true });
          });
        });
      });

      el.wordbookList.querySelectorAll('[data-drag-handle]').forEach((btn) => {
        btn.addEventListener('keydown', (e) => {
          const id = btn.getAttribute('data-drag-handle');
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            moveWordbookByOffset(id, -1);
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            moveWordbookByOffset(id, 1);
          }
        });
      });
    }

    el.wordbookList.querySelectorAll('[data-toggle-id]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const id = chk.getAttribute('data-toggle-id');
        const wb = state.wordbooks.find((w) => w.id === id);
        if (!wb) return;
        wb.active = chk.checked;
        resetInteractiveFilters();
        renderAll();
      });
    });

    el.wordbookList.querySelectorAll('[data-rename-id]').forEach((input) => {
      input.addEventListener('change', () => {
        const id = input.getAttribute('data-rename-id');
        const wb = state.wordbooks.find((w) => w.id === id);
        if (!wb) return;
        const nextName = input.value.trim();
        wb.name = nextName || Parser.stripExtension(wb.fileName) || `단어장 ${wb.uploadOrder}`;
        input.value = wb.name;
        renderAll();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') input.blur();
      });
    });

    el.wordbookList.querySelectorAll('[data-map-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openMappingModal(btn.getAttribute('data-map-id'));
      });
    });

    el.wordbookList.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-id');
        state.wordbooks = state.wordbooks.filter((w) => w.id !== id);
        if (state.tableFilter.wordbookId === id) state.tableFilter.wordbookId = null;
        if (Array.isArray(state.tableFilter.pairIds) && state.tableFilter.pairIds.includes(id)) {
          state.tableFilter.pairIds = null;
        }
        state.tableFilter.vennMask = null;
        renderAll();
      });
    });
  }

  function renderControls(analysis) {
    const n = Math.max(1, analysis.activeCount);
    state.minCount = analysis.effectiveMinCount;

    if (el.minCountSlider) {
      el.minCountSlider.min = '1';
      el.minCountSlider.max = String(n);
      el.minCountSlider.value = String(analysis.effectiveMinCount);
      el.minCountSlider.disabled = n <= 1;
    }

    if (el.minCountLabel) {
      el.minCountLabel.textContent = n === 1
        ? '1권 (단일 단어장)'
        : analysis.effectiveMinCount === n
          ? `${n}권 전체 공통`
          : `${analysis.effectiveMinCount}권 이상 공통`;
    }

    if (el.sliderTicks) {
      const ticks = [];
      for (let i = 1; i <= n; i++) {
        ticks.push(`<span>${i}권</span>`);
      }
      el.sliderTicks.innerHTML = ticks.join('');
    }

    const halfVal = Math.max(2, Math.ceil(n / 2));
    if (el.presetAll) {
      el.presetAll.classList.toggle('is-active', analysis.effectiveMinCount === n);
      el.presetAll.textContent = n >= 2 ? `전체 공통 (${n}권)` : '전체 (1권)';
    }
    if (el.presetHalf) {
      el.presetHalf.disabled = n < 3;
      el.presetHalf.classList.toggle('is-active', n >= 3 && analysis.effectiveMinCount === halfVal);
      el.presetHalf.textContent = n >= 3 ? `절반 이상 (${halfVal}권)` : '절반 이상';
    }
    if (el.presetTwo) {
      el.presetTwo.disabled = n < 2;
      el.presetTwo.classList.toggle('is-active', n >= 2 && analysis.effectiveMinCount === 2);
    }
  }

  function renderVizTabs(analysis) {
    document.querySelectorAll('[data-viz-tab]').forEach((btn) => {
      const isAct = btn.getAttribute('data-viz-tab') === state.vizTab;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    const isHeatmap = state.vizTab === 'heatmap';
    if (el.heatmapView) el.heatmapView.hidden = !isHeatmap;
    if (el.vennView) el.vennView.hidden = isHeatmap;
    if (el.heatmapMetricWrap) el.heatmapMetricWrap.hidden = !isHeatmap;

    document.querySelectorAll('[data-metric]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-metric') === state.heatmapMetric);
    });

    if (isHeatmap) {
      Visualizer.renderHeatmap(el.heatmapView, analysis, state.heatmapMetric, state.tableFilter, (aId, bId) => {
        const cur = state.tableFilter.pairIds;
        const nextKey = [aId, bId].sort().join('||');
        const curKey = Array.isArray(cur) ? cur.slice().sort().join('||') : '';
        state.tableFilter.pairIds = curKey === nextKey ? null : [aId, bId];
        state.tableFilter.vennMask = null;
        state.tableFilter.wordbookId = null;
        state.pagination.page = 1;
        renderDashboardBody();
      });
    } else {
      Visualizer.renderVennDiagram(el.vennView, analysis, state.tableFilter, (mask) => {
        state.tableFilter.vennMask = state.tableFilter.vennMask === mask ? null : mask;
        state.tableFilter.pairIds = null;
        state.tableFilter.wordbookId = null;
        state.pagination.page = 1;
        renderDashboardBody();
      });
    }
  }

  function renderActiveFilterChips(analysis) {
    if (!el.activeFiltersBar) return;
    const chips = [];
    const f = state.tableFilter;
    const headerMap = new Map(analysis.fixedHeaders.map((h) => [h.wordbookId, h]));

    if (f.tierCount != null) {
      chips.push({ key: 'tierCount', label: `출현 권수: ${f.tierCount}/${analysis.activeCount}권` });
    }
    if (f.wordbookId) {
      const h = headerMap.get(f.wordbookId);
      chips.push({ key: 'wordbookId', label: `단어장: #${h ? h.uploadOrder : ''} ${h ? h.header : f.wordbookId}` });
    }
    if (Array.isArray(f.pairIds) && f.pairIds.length === 2) {
      const ha = headerMap.get(f.pairIds[0]);
      const hb = headerMap.get(f.pairIds[1]);
      chips.push({ key: 'pairIds', label: `교집합: ${ha ? ha.header : ''} ∩ ${hb ? hb.header : ''}` });
    }
    if (f.vennMask != null) {
      const names = analysis.fixedHeaders
        .filter((_, idx) => (f.vennMask & (1 << idx)) !== 0)
        .map((h) => `#${h.uploadOrder} ${h.header}`);
      chips.push({ key: 'vennMask', label: `벤 영역 전용: ${names.join(' ∩ ')}` });
    }

    if (!chips.length) {
      el.activeFiltersBar.hidden = true;
      el.activeFiltersBar.innerHTML = '';
      return;
    }

    el.activeFiltersBar.hidden = false;
    el.activeFiltersBar.innerHTML = `
      <span class="active-filters__title">활성 필터:</span>
      ${chips.map((c) => `
        <button type="button" class="filter-chip" data-clear-filter="${escapeHtml(c.key)}" aria-label="${escapeHtml(c.label)} 해제">
          <span>${escapeHtml(c.label)}</span>
          <span aria-hidden="true">×</span>
        </button>
      `).join('')}
      <button type="button" class="btn btn--ghost btn--sm" data-clear-filter="all">전체 해제</button>
    `;

    el.activeFiltersBar.querySelectorAll('[data-clear-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-clear-filter');
        if (key === 'all') {
          resetInteractiveFilters();
        } else {
          state.tableFilter[key] = null;
          state.pagination.page = 1;
        }
        renderDashboardBody();
      });
    });
  }

  function tierPillClass(count, activeCount) {
    if (activeCount <= 1 || count === activeCount) return 'tier-pill--all';
    if (count >= Math.ceil(activeCount * 0.7)) return 'tier-pill--high';
    if (count >= 2) return 'tier-pill--mid';
    return 'tier-pill--low';
  }

  function renderExplorerTable(analysis) {
    if (!el.vocaTableContainer) return;

    document.querySelectorAll('[data-table-scope]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-table-scope') === state.tableFilter.scope);
    });
    document.querySelectorAll('[data-table-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-table-view') === state.tableFilter.viewMode);
    });

    if (el.explorerMetaDesc) {
      el.explorerMetaDesc.textContent = state.tableFilter.scope === 'all'
        ? `언급된 모든 단어(${formatNumber(analysis.unionCount)}개)를 출현 권수 내림차순(N → N-1 → … → 1)으로 표시합니다.`
        : `대시보드 기준(${analysis.effectiveMinCount}권 이상, ${formatNumber(analysis.commonCount)}개) 공통 단어만 표시합니다.`;
    }

    const filtered = Analyzer.filterRecords(analysis, state.tableFilter);
    const total = filtered.length;
    const pageSize = state.pagination.pageSize;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (state.pagination.page > totalPages) state.pagination.page = totalPages;
    if (state.pagination.page < 1) state.pagination.page = 1;

    const startIdx = (state.pagination.page - 1) * pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + pageSize);

    renderActiveFilterChips(analysis);

    if (!pageRows.length) {
      el.vocaTableContainer.innerHTML = '<div class="table-empty">현재 조건에 일치하는 단어가 없습니다. 검색어나 활성 필터를 조정해 보세요.</div>';
      if (el.paginationBar) el.paginationBar.innerHTML = '';
      return;
    }

    const headers = analysis.fixedHeaders;
    const isCompare = state.tableFilter.viewMode === 'compare';

    if (isCompare) {
      const theadBooks = headers.map((h) => `
        <th class="th-book" style="--wb-color:${escapeHtml(h.color)}">
          <span class="th-book__order">#${h.uploadOrder}</span>${escapeHtml(h.header)}
        </th>
      `).join('');

      const bodyRows = pageRows.map((rec, i) => {
        const meaningCells = headers.map((h) => {
          const src = rec.sourceMap[h.wordbookId];
          if (!src) {
            return '<td class="col-meaning col-meaning--empty" title="미수록">—</td>';
          }
          const txt = String(src.meaning || '').trim();
          if (!txt) {
            return '<td class="col-meaning col-meaning--nomark">(수록·뜻 미기재)</td>';
          }
          return `<td class="col-meaning">${escapeHtml(txt)}</td>`;
        }).join('');

        const sourceLabel = VC.PosEngine && VC.PosEngine.POS_SOURCE_LABELS
          ? (VC.PosEngine.POS_SOURCE_LABELS[rec.posSource] || '미확인')
          : '미확인';
        const posBadge = rec.pos
          ? `<span class="pos-badge" title="출처: ${escapeHtml(sourceLabel)}">${escapeHtml(rec.pos)}</span>`
          : '<span class="pos-badge pos-badge--empty">-</span>';

        return `
          <tr>
            <td class="col-num sticky-col-1">${startIdx + i + 1}</td>
            <td class="col-word sticky-col-2">
              <button type="button" class="word-copy-btn" data-copy-word="${escapeHtml(rec.displayWord)}" title="클릭하여 영단어 복사">${escapeHtml(rec.displayWord)}</button>
            </td>
            <td class="col-count">${rec.count}/${analysis.activeCount}</td>
            <td class="col-ratio">${rec.ratio.toFixed(1)}%</td>
            <td class="col-tier"><span class="tier-pill ${tierPillClass(rec.count, analysis.activeCount)}">${escapeHtml(rec.tierLabel)}</span></td>
            <td class="col-pos">${posBadge}</td>
            ${meaningCells}
          </tr>
        `;
      }).join('');

      el.vocaTableContainer.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-num sticky-col-1">번호</th>
              <th class="col-word sticky-col-2">영단어</th>
              <th class="col-count">출현 권수</th>
              <th class="col-ratio">출현 비율</th>
              <th class="col-tier">출현 등급</th>
              <th class="col-pos">품사</th>
              ${theadBooks}
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      `;
    } else {
      const bodyRows = pageRows.map((rec, i) => {
        const badges = rec.sources.map((s) => `
          <span class="source-badge" style="--wb-color:${escapeHtml(s.color)}">#${s.uploadOrder} ${escapeHtml(s.header)}</span>
        `).join('');
        const sourceLabel = VC.PosEngine && VC.PosEngine.POS_SOURCE_LABELS
          ? (VC.PosEngine.POS_SOURCE_LABELS[rec.posSource] || '미확인')
          : '미확인';
        const posBadge = rec.pos
          ? `<span class="pos-badge" title="출처: ${escapeHtml(sourceLabel)}">${escapeHtml(rec.pos)}</span>`
          : '<span class="pos-badge pos-badge--empty">-</span>';

        return `
          <tr>
            <td class="col-num sticky-col-1">${startIdx + i + 1}</td>
            <td class="col-word sticky-col-2">
              <button type="button" class="word-copy-btn" data-copy-word="${escapeHtml(rec.displayWord)}" title="클릭하여 영단어 복사">${escapeHtml(rec.displayWord)}</button>
            </td>
            <td class="col-count">${rec.count}/${analysis.activeCount}</td>
            <td class="col-ratio">${rec.ratio.toFixed(1)}%</td>
            <td class="col-meaning">${escapeHtml(rec.mergedMeaning || '-')}</td>
            <td class="col-pos">${posBadge}</td>
            <td><div class="source-badges">${badges}</div></td>
          </tr>
        `;
      }).join('');

      el.vocaTableContainer.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-num sticky-col-1">번호</th>
              <th class="col-word sticky-col-2">영단어</th>
              <th class="col-count">출현 권수</th>
              <th class="col-ratio">출현 비율</th>
              <th>통합 뜻</th>
              <th class="col-pos">품사</th>
              <th>수록 단어장 (업로드 순)</th>
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      `;
    }

    el.vocaTableContainer.querySelectorAll('[data-copy-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const word = btn.getAttribute('data-copy-word');
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(word)
            .then(() => showToast(`"${word}" 복사 완료`, 'success', { duration: 1800 }))
            .catch(() => showToast(`복사하지 못했습니다: ${word}`, 'error', { duration: 2200 }));
        } else {
          showToast(`선택한 단어: ${word}`, '', { duration: 1800 });
        }
      });
    });

    if (el.paginationBar) {
      const from = startIdx + 1;
      const to = Math.min(total, startIdx + pageRows.length);
      el.paginationBar.innerHTML = `
        <span class="tabular">전체 <strong>${formatNumber(total)}</strong>개 중 <strong>${formatNumber(from)}–${formatNumber(to)}</strong> 표시 (페이지 ${state.pagination.page} / ${totalPages})</span>
        <div class="pagination-btns">
          <button type="button" class="btn btn--secondary btn--sm" data-page="${state.pagination.page - 1}" ${state.pagination.page <= 1 ? 'disabled' : ''}>이전</button>
          <button type="button" class="btn btn--secondary btn--sm" data-page="${state.pagination.page + 1}" ${state.pagination.page >= totalPages ? 'disabled' : ''}>다음</button>
        </div>
      `;
      el.paginationBar.querySelectorAll('[data-page]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = Number(btn.getAttribute('data-page'));
          if (p >= 1 && p <= totalPages) {
            state.pagination.page = p;
            renderExplorerTable(analysis);
          }
        });
      });
    }
  }

  function renderExportPanel(analysis) {
    const targetCount = state.exportOptions.scope === 'common'
      ? analysis.commonCount
      : analysis.unionCount;

    if (el.exportSummaryBadge) {
      const scopeText = state.exportOptions.scope === 'common'
        ? `${analysis.effectiveMinCount}권 이상 공통`
        : '언급된 모든 단어';
      el.exportSummaryBadge.textContent = `${scopeText} · ${formatNumber(targetCount)}단어 준비됨`;
    }

    if (el.exportHeaderPreview) {
      const chips = analysis.fixedHeaders.map((h) => `
        <span class="header-preview-chip">
          <span class="wb-order-badge" style="--wb-color:${escapeHtml(h.color)}">#${h.uploadOrder}</span>
          <span>${escapeHtml(h.header)}</span>
        </span>
      `).join('<span class="header-preview-arrow" aria-hidden="true">→</span>');
      el.exportHeaderPreview.innerHTML = chips || '<span class="section-desc">활성 단어장이 없습니다.</span>';
    }

    if (el.btnHeaderExport) el.btnHeaderExport.disabled = analysis.unionCount === 0;
    if (el.btnExportXlsx) el.btnExportXlsx.disabled = analysis.unionCount === 0;
    if (el.btnExportCsv) el.btnExportCsv.disabled = analysis.unionCount === 0;
  }

  function renderDashboardBody() {
    const analysis = state.analysis;
    if (!analysis || analysis.activeCount === 0) return;

    Visualizer.renderKpis(el.kpiGrid, analysis);

    Visualizer.renderBookRatios(el.bookRatioChart, analysis, state.tableFilter, (bookId) => {
      state.tableFilter.wordbookId = state.tableFilter.wordbookId === bookId ? null : bookId;
      state.tableFilter.pairIds = null;
      state.tableFilter.vennMask = null;
      state.pagination.page = 1;
      renderDashboardBody();
    });

    Visualizer.renderTierDistribution(el.tierChart, analysis, state.tableFilter, (tier) => {
      state.tableFilter.tierCount = state.tableFilter.tierCount === tier ? null : tier;
      state.pagination.page = 1;
      renderDashboardBody();
    });

    renderVizTabs(analysis);

    Visualizer.renderMetaInsights(el.metaInsights, analysis, (word) => {
      state.tableFilter.search = word;
      if (el.tableSearch) el.tableSearch.value = word;
      state.pagination.page = 1;
      renderExplorerTable(analysis);
      el.vocaTableContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    renderExplorerTable(analysis);
    renderExportPanel(analysis);
  }

  function renderAll() {
    renderWordbookCards();

    const activeCount = state.wordbooks.filter((w) => w.active).length;
    if (activeCount === 0) {
      state.analysis = null;
      if (el.emptyState) el.emptyState.hidden = false;
      if (el.dashboardContent) el.dashboardContent.hidden = true;
      if (el.btnHeaderExport) el.btnHeaderExport.disabled = true;
      return;
    }

    if (el.emptyState) el.emptyState.hidden = true;
    if (el.dashboardContent) el.dashboardContent.hidden = false;
    if (el.singleBookNotice) el.singleBookNotice.hidden = activeCount !== 1;

    const analysis = Analyzer.analyze(state.wordbooks, {
      minCount: state.minCount,
      autoFillPos: state.normOptions.autoFillPos
    });
    state.analysis = analysis;

    renderControls(analysis);
    renderDashboardBody();
  }

  // ---- Column Mapping Modal ----
  function getMappingRows() {
    const wb = state.wordbooks.find((w) => w.id === state.mappingTargetId);
    if (!wb || !state.mappingDraft) return [];
    return (wb.sheetsMap && wb.sheetsMap[state.mappingDraft.selectedSheet]) || wb.rawRows || [];
  }

  function populateColumnSelects(rows, cols) {
    const maxCols = Math.max(
      1,
      rows.slice(0, 20).reduce((m, r) => Math.max(m, (r && r.length) || 0), 0)
    );
    const headerRowIdx = Math.max(0, state.mappingDraft.headerRowIndex);
    const headerRow = state.mappingDraft.hasHeader && rows[headerRowIdx] ? rows[headerRowIdx] : [];

    const optionsHtml = (allowNone, selectedVal) => {
      let html = allowNone ? '<option value="-1">(사용 안 함)</option>' : '';
      for (let c = 0; c < maxCols; c++) {
        const label = headerRow[c] ? `열 ${c + 1}: ${String(headerRow[c]).slice(0, 24)}` : `열 ${c + 1}`;
        html += `<option value="${c}" ${Number(selectedVal) === c ? 'selected' : ''}>${escapeHtml(label)}</option>`;
      }
      return html;
    };

    el.mapColWord.innerHTML = optionsHtml(false, cols.word >= 0 ? cols.word : 0);
    el.mapColMeaning.innerHTML = optionsHtml(true, cols.meaning);
    el.mapColPos.innerHTML = optionsHtml(true, cols.pos);
    el.mapColUnit.innerHTML = optionsHtml(true, cols.unit);
    el.mapColExample.innerHTML = optionsHtml(true, cols.example);
  }

  function renderMappingPreview() {
    const rows = getMappingRows();
    const previewRows = rows.slice(0, 6);
    if (!previewRows.length) {
      el.mappingPreview.innerHTML = '<div class="table-empty">선택한 시트에 데이터가 없습니다.</div>';
      return;
    }

    const maxCols = Math.max(1, previewRows.reduce((m, r) => Math.max(m, (r && r.length) || 0), 0));
    const headCells = Array.from({ length: maxCols }, (_, i) => `<th>열 ${i + 1}</th>`).join('');
    const body = previewRows.map((row, rIdx) => {
      const isHeader = state.mappingDraft.hasHeader && rIdx === state.mappingDraft.headerRowIndex;
      const cells = Array.from({ length: maxCols }, (_, c) => `<td>${escapeHtml(row[c] == null ? '' : row[c])}</td>`).join('');
      return `<tr class="${isHeader ? 'is-header-row' : ''}"><td class="col-num">${rIdx + 1}${isHeader ? ' (헤더)' : ''}</td>${cells}</tr>`;
    }).join('');

    el.mappingPreview.innerHTML = `
      <table class="data-table">
        <thead><tr><th class="col-num">행</th>${headCells}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    `;
  }

  function openMappingModal(wordbookId) {
    const wb = state.wordbooks.find((w) => w.id === wordbookId);
    if (!wb) return;
    state.mappingTargetId = wordbookId;
    state.mappingDraft = {
      selectedSheet: wb.selectedSheet,
      hasHeader: wb.hasHeader,
      headerRowIndex: wb.headerRowIndex,
      columns: Object.assign({}, wb.columns)
    };

    el.mappingModalTitle.textContent = `컬럼 매핑 — #${wb.uploadOrder} ${wb.name}`;
    el.mappingModalSubtitle.textContent = `원본 파일: ${wb.fileName}`;

    el.mapSheetSelect.innerHTML = wb.sheetNames
      .map((s) => `<option value="${escapeHtml(s)}" ${s === wb.selectedSheet ? 'selected' : ''}>${escapeHtml(s)}</option>`)
      .join('');
    el.mapHasHeader.checked = wb.hasHeader;
    el.mapHeaderRow.value = String(wb.headerRowIndex + 1);
    el.mapHeaderRow.disabled = !wb.hasHeader;

    const rows = getMappingRows();
    populateColumnSelects(rows, state.mappingDraft.columns);
    renderMappingPreview();
    lastFocusedBeforeModal = document.activeElement;
    el.mappingModal.hidden = false;
    el.mapColWord.focus();
  }

  function closeMappingModal() {
    state.mappingTargetId = null;
    state.mappingDraft = null;
    if (el.mappingModal) el.mappingModal.hidden = true;
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
      lastFocusedBeforeModal = null;
    }
  }

  function applyMappingModal() {
    const wb = state.wordbooks.find((w) => w.id === state.mappingTargetId);
    if (!wb || !state.mappingDraft) return;

    wb.selectedSheet = el.mapSheetSelect.value;
    wb.hasHeader = el.mapHasHeader.checked;
    wb.headerRowIndex = Math.max(0, (Number(el.mapHeaderRow.value) || 1) - 1);
    wb.columns = {
      word: Number(el.mapColWord.value),
      meaning: Number(el.mapColMeaning.value),
      pos: Number(el.mapColPos.value),
      unit: Number(el.mapColUnit.value),
      example: Number(el.mapColExample.value)
    };

    Parser.reparseWordbook(wb, state.normOptions);
    closeMappingModal();
    renderAll();
    showToast(`"${wb.name}" 매핑을 적용했습니다. (${formatNumber(wb.entries.length)}단어)`, 'success');
  }

  function triggerExport(format) {
    if (!state.analysis || state.analysis.unionCount === 0) {
      showToast('내보낼 단어가 없습니다.', 'error');
      return;
    }
    try {
      const result = format === 'csv'
        ? Exporter.exportCsv(state.analysis, state.exportOptions)
        : Exporter.exportXlsx(state.analysis, state.exportOptions);

      if (format === 'xlsx' && result.format === 'csv') {
        showToast(`오프라인 폴백으로 CSV 파일을 저장했습니다: ${result.filename}`, 'success');
      } else {
        showToast(`${result.format.toUpperCase()} 저장 완료 (${formatNumber(result.count)}단어): ${result.filename}`, 'success');
      }
    } catch (err) {
      showToast(`내보내기 실패: ${err.message}`, 'error');
    }
  }

  function bindEvents() {
    if (el.dismissBannerBtn) {
      el.dismissBannerBtn.addEventListener('click', () => {
        el.xlsxWarningBanner.hidden = true;
      });
    }

    // Dropzone & file input
    const openPicker = () => el.fileInput && el.fileInput.click();
    if (el.dropZone) {
      el.dropZone.addEventListener('click', openPicker);
      el.dropZone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPicker();
        }
      });
      ['dragenter', 'dragover'].forEach((evt) => {
        el.dropZone.addEventListener(evt, (e) => {
          if (!isExternalFileDrag(e)) return;
          e.preventDefault();
          el.dropZone.classList.add('is-dragover');
        });
      });
      el.dropZone.addEventListener('dragleave', () => {
        el.dropZone.classList.remove('is-dragover');
      });
      el.dropZone.addEventListener('drop', (e) => {
        el.dropZone.classList.remove('is-dragover');
        if (!isExternalFileDrag(e)) return;
        e.preventDefault();
        if (e.dataTransfer && e.dataTransfer.files) {
          handleFilesUpload(e.dataTransfer.files);
        }
      });
    }

    // Wordbook card drag-and-drop reordering
    if (el.wordbookList) {
      el.wordbookList.addEventListener('dragstart', (e) => {
        const card = e.target && e.target.closest ? e.target.closest('.wb-card') : null;
        if (!card || card.draggable !== true) return;
        const cardId = card.getAttribute('data-card-id');
        if (!cardId) return;

        dragState.fromId = cardId;
        dragState.targetId = null;
        dragState.insertAfter = false;

        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          try {
            e.dataTransfer.setData('text/plain', cardId);
          } catch (_err) {
            // ignore environments restricting setData
          }
        }

        requestAnimationFrame(() => {
          if (dragState.fromId === cardId) {
            card.classList.add('is-dragging');
          }
        });
      });

      el.wordbookList.addEventListener('dragover', (e) => {
        if (!dragState.fromId) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';

        const card = e.target && e.target.closest ? e.target.closest('.wb-card') : null;
        if (!card) return;

        const targetId = card.getAttribute('data-card-id');
        if (!targetId || targetId === dragState.fromId) {
          clearDropIndicatorClasses();
          dragState.targetId = null;
          return;
        }

        const rect = card.getBoundingClientRect();
        const isMultiCol = rect.width * 1.5 < el.wordbookList.clientWidth;
        const insertAfter = isMultiCol
          ? (e.clientX > rect.left + rect.width / 2)
          : (e.clientY > rect.top + rect.height / 2);

        dragState.targetId = targetId;
        dragState.insertAfter = insertAfter;

        clearDropIndicatorClasses();
        if (isMultiCol) {
          card.classList.add(insertAfter ? 'is-drag-over-after' : 'is-drag-over-before');
        } else {
          card.classList.add(insertAfter ? 'is-drag-over-bottom' : 'is-drag-over-top');
        }
      });

      el.wordbookList.addEventListener('dragleave', (e) => {
        if (!dragState.fromId) return;
        if (e.relatedTarget && el.wordbookList.contains(e.relatedTarget)) return;
        clearDropIndicatorClasses();
        dragState.targetId = null;
      });

      el.wordbookList.addEventListener('drop', (e) => {
        if (!dragState.fromId) return;
        e.preventDefault();
        e.stopPropagation();

        const { fromId, targetId, insertAfter } = dragState;
        resetDragState();
        if (targetId && targetId !== fromId) {
          reorderWordbooks(fromId, targetId, insertAfter);
        }
      });

      el.wordbookList.addEventListener('dragend', () => {
        resetDragState();
      });
    }

    if (el.fileInput) {
      el.fileInput.addEventListener('change', (e) => handleFilesUpload(e.target.files));
    }

    if (el.btnEmptySelectFile) el.btnEmptySelectFile.addEventListener('click', openPicker);
    [el.btnHeaderSample, el.btnLoadSample, el.btnEmptyLoadSample].forEach((btn) => {
      if (btn) btn.addEventListener('click', loadSampleWordbooks);
    });
    if (el.btnClearAll) el.btnClearAll.addEventListener('click', clearAllWordbooks);

    if (el.btnHeaderExport) {
      el.btnHeaderExport.addEventListener('click', () => {
        if (el.exportPanel) {
          el.exportPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    // Threshold slider & presets
    if (el.minCountSlider) {
      el.minCountSlider.addEventListener('input', () => {
        state.minCount = Number(el.minCountSlider.value);
        renderAll();
      });
    }
    if (el.presetAll) {
      el.presetAll.addEventListener('click', () => {
        const n = state.wordbooks.filter((w) => w.active).length;
        state.minCount = Math.max(1, n);
        renderAll();
      });
    }
    if (el.presetHalf) {
      el.presetHalf.addEventListener('click', () => {
        const n = state.wordbooks.filter((w) => w.active).length;
        state.minCount = Math.max(2, Math.ceil(n / 2));
        renderAll();
      });
    }
    if (el.presetTwo) {
      el.presetTwo.addEventListener('click', () => {
        state.minCount = 2;
        renderAll();
      });
    }

    // Normalization toggles
    const normMap = [
      [el.optIgnoreCase, 'ignoreCase'],
      [el.optStripIndex, 'stripLeadingIndex'],
      [el.optStripParens, 'stripParentheses'],
      [el.optStripPunct, 'stripEdgePunctuation'],
      [el.optAutoPos, 'autoFillPos']
    ];
    normMap.forEach(([checkbox, key]) => {
      if (!checkbox) return;
      checkbox.addEventListener('change', () => {
        state.normOptions[key] = checkbox.checked;
        reparseAllWordbooks();
      });
    });

    // Viz tab & metric switches
    document.querySelectorAll('[data-viz-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.vizTab = btn.getAttribute('data-viz-tab');
        if (state.analysis) renderVizTabs(state.analysis);
      });
    });
    document.querySelectorAll('[data-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.heatmapMetric = btn.getAttribute('data-metric');
        if (state.analysis) renderVizTabs(state.analysis);
      });
    });

    // Explorer controls
    document.querySelectorAll('[data-table-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tableFilter.scope = btn.getAttribute('data-table-scope');
        state.pagination.page = 1;
        if (state.analysis) renderExplorerTable(state.analysis);
      });
    });
    document.querySelectorAll('[data-table-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tableFilter.viewMode = btn.getAttribute('data-table-view');
        if (state.analysis) renderExplorerTable(state.analysis);
      });
    });

    if (el.tableSearch) {
      el.tableSearch.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.tableFilter.search = el.tableSearch.value;
          state.pagination.page = 1;
          if (state.analysis) renderExplorerTable(state.analysis);
        }, 120);
      });
    }
    if (el.tableSort) {
      el.tableSort.addEventListener('change', () => {
        state.tableFilter.sortBy = el.tableSort.value;
        state.pagination.page = 1;
        if (state.analysis) renderExplorerTable(state.analysis);
      });
    }
    if (el.pageSizeSelect) {
      el.pageSizeSelect.addEventListener('change', () => {
        state.pagination.pageSize = Number(el.pageSizeSelect.value) || 20;
        state.pagination.page = 1;
        if (state.analysis) renderExplorerTable(state.analysis);
      });
    }

    // Export options
    document.querySelectorAll('input[name="exportScope"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        if (radio.checked) {
          state.exportOptions.scope = radio.value;
          if (state.analysis) renderExportPanel(state.analysis);
        }
      });
    });
    const expChecks = [
      [el.expIncludePos, 'includePos'],
      [el.expIncludeMerged, 'includeMerged'],
      [el.expIncludeCheck, 'includeCheck'],
      [el.expSplitByTier, 'splitByTier']
    ];
    expChecks.forEach(([chk, key]) => {
      if (!chk) return;
      chk.addEventListener('change', () => {
        state.exportOptions[key] = chk.checked;
      });
    });

    if (el.btnExportXlsx) el.btnExportXlsx.addEventListener('click', () => triggerExport('xlsx'));
    if (el.btnExportCsv) el.btnExportCsv.addEventListener('click', () => triggerExport('csv'));

    // Modal controls
    [el.btnCloseMapping, el.btnCancelMapping].forEach((btn) => {
      if (btn) btn.addEventListener('click', closeMappingModal);
    });
    if (el.mappingModal) {
      el.mappingModal.addEventListener('click', (e) => {
        if (e.target && e.target.getAttribute('data-close-modal') === 'true') {
          closeMappingModal();
        }
      });
    }
    if (el.btnApplyMapping) el.btnApplyMapping.addEventListener('click', applyMappingModal);

    if (el.mapSheetSelect) {
      el.mapSheetSelect.addEventListener('change', () => {
        if (!state.mappingDraft) return;
        state.mappingDraft.selectedSheet = el.mapSheetSelect.value;
        const rows = getMappingRows();
        const detected = Parser.detectHeaderAndColumns(rows);
        state.mappingDraft.hasHeader = detected.hasHeader;
        state.mappingDraft.headerRowIndex = detected.headerRowIndex;
        state.mappingDraft.columns = detected.columns;
        el.mapHasHeader.checked = detected.hasHeader;
        el.mapHeaderRow.value = String(detected.headerRowIndex + 1);
        el.mapHeaderRow.disabled = !detected.hasHeader;
        populateColumnSelects(rows, detected.columns);
        renderMappingPreview();
      });
    }
    if (el.mapHasHeader) {
      el.mapHasHeader.addEventListener('change', () => {
        if (!state.mappingDraft) return;
        state.mappingDraft.hasHeader = el.mapHasHeader.checked;
        el.mapHeaderRow.disabled = !el.mapHasHeader.checked;
        populateColumnSelects(getMappingRows(), state.mappingDraft.columns);
        renderMappingPreview();
      });
    }
    if (el.mapHeaderRow) {
      el.mapHeaderRow.addEventListener('change', () => {
        if (!state.mappingDraft) return;
        state.mappingDraft.headerRowIndex = Math.max(0, (Number(el.mapHeaderRow.value) || 1) - 1);
        populateColumnSelects(getMappingRows(), state.mappingDraft.columns);
        renderMappingPreview();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (!el.mappingModal || el.mappingModal.hidden) return;
      if (e.key === 'Escape') {
        closeMappingModal();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = el.mappingModal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  function init() {
    cacheElements();
    checkSheetJsAvailability();
    bindEvents();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  VC.App = {
    getState: () => state,
    loadSampleWordbooks
  };
})(typeof window !== 'undefined' ? window : globalThis);
