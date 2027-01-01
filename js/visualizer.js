(function (root) {
  'use strict';

  const VC = (root.VocaCore = root.VocaCore || {});

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString('ko-KR');
  }

  const COLORS = {
    forest: '#114B2C',
    emerald: '#1E7F4B',
    emeraldMid: '#267A4D',
    emeraldMidBorder: '#1E643E',
    sage: '#4DB57B',
    mint: '#9CE0B6',
    mintBorder: '#7FD19E',
    mintPale: '#E3F6EA',
    mintPaleBorder: '#C6EBD3',
    unique: '#CBD5CE',
    surfaceMuted: '#F4F7F5',
    borderMuted: '#DCE8E0',
    textDark: '#0F2418',
    textMuted: '#435A4C',
    white: '#FFFFFF',
    cobalt: '#2B6CB0',
    teal: '#0D7377'
  };

  function tierColor(tier, activeCount) {
    if (activeCount <= 1) return COLORS.forest;
    if (tier === activeCount) return COLORS.forest;
    const ratio = (tier - 1) / (activeCount - 1);
    if (ratio >= 0.65) return COLORS.emerald;
    if (ratio >= 0.35) return COLORS.sage;
    if (tier >= 2) return COLORS.mint;
    return COLORS.unique;
  }

  function heatmapStyle(pct) {
    const p = Math.max(0, Math.min(100, Number(pct || 0)));
    if (p >= 70) return { bg: COLORS.forest, fg: COLORS.white, border: COLORS.forest };
    if (p >= 50) return { bg: COLORS.emerald, fg: COLORS.white, border: COLORS.emerald };
    if (p >= 35) return { bg: COLORS.emeraldMid, fg: COLORS.white, border: COLORS.emeraldMidBorder };
    if (p >= 20) return { bg: COLORS.mint, fg: COLORS.textDark, border: COLORS.mintBorder };
    if (p > 0) return { bg: COLORS.mintPale, fg: COLORS.forest, border: COLORS.mintPaleBorder };
    return { bg: COLORS.surfaceMuted, fg: COLORS.textMuted, border: COLORS.borderMuted };
  }

  function renderKpis(container, analysis) {
    if (!container) return;
    const {
      activeCount,
      totalRawEntries,
      unionCount,
      commonCount,
      allCommonCount,
      commonRatioPercent,
      allCommonRatioPercent,
      avgJaccardPercent,
      avgWordbookCount,
      effectiveMinCount
    } = analysis;

    container.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-card__label">활성 단어장 / 총 수록 합계</div>
        <div class="kpi-card__value-row">
          <span class="kpi-card__value">${formatNumber(activeCount)}권</span>
          <span class="kpi-card__badge">${formatNumber(totalRawEntries)}단어</span>
        </div>
        <div class="kpi-card__sub">업로드 순서 고정 · 중복 포함 합계</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-card__label">전체 고유 어휘 (합집합)</div>
        <div class="kpi-card__value-row">
          <span class="kpi-card__value">${formatNumber(unionCount)}</span>
          <span class="kpi-card__badge">XLSX 기본 전체</span>
        </div>
        <div class="kpi-card__sub">평균 출현 권수 ${avgWordbookCount}권 / ${activeCount}권</div>
      </div>

      <div class="kpi-card kpi-card--accent">
        <div class="kpi-card__label">공통 어휘 (${effectiveMinCount}권 이상)</div>
        <div class="kpi-card__value-row">
          <span class="kpi-card__value">${formatNumber(commonCount)}</span>
          <span class="kpi-card__badge">${commonRatioPercent.toFixed(1)}%</span>
        </div>
        <div class="kpi-card__sub">완전 공통(${activeCount}/${activeCount}권): ${formatNumber(allCommonCount)}개 (${allCommonRatioPercent.toFixed(1)}%)</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-card__label">평균 단어장 간 중복률</div>
        <div class="kpi-card__value-row">
          <span class="kpi-card__value">${avgJaccardPercent.toFixed(1)}%</span>
          <span class="kpi-card__badge">Jaccard</span>
        </div>
        <div class="kpi-card__sub">${activeCount >= 2 ? `전체 ${(activeCount * (activeCount - 1)) / 2}개 쌍 평균 유사도` : '2권 이상 시 쌍별 계산'}</div>
      </div>
    `;
  }

  function renderBookRatios(container, analysis, activeFilter, onSelectBook) {
    if (!container) return;
    if (!analysis.perWordbook.length) {
      container.innerHTML = '<div class="table-empty">활성화된 단어장이 없습니다.</div>';
      return;
    }

    const html = analysis.perWordbook.map((wb) => {
      const isSelected = activeFilter && activeFilter.wordbookId === wb.wordbookId;
      const allW = wb.total > 0 ? (wb.allCommon / wb.total) * 100 : 0;
      const partW = wb.total > 0 ? (wb.partialCommon / wb.total) * 100 : 0;
      const uniqW = wb.total > 0 ? (wb.belowThreshold / wb.total) * 100 : 0;

      return `
        <button type="button" class="book-bar ${isSelected ? 'is-selected' : ''}" data-book-id="${escapeHtml(wb.wordbookId)}" aria-pressed="${isSelected ? 'true' : 'false'}">
          <div class="book-bar__top">
            <span class="book-bar__name">
              <span class="wb-order-badge" style="--wb-color: ${escapeHtml(wb.color)}">#${wb.uploadOrder}</span>
              <span class="book-bar__name-text" title="${escapeHtml(wb.header)}">${escapeHtml(wb.header)}</span>
            </span>
            <span class="book-bar__stats">
              <strong>${wb.commonPct.toFixed(1)}%</strong> (${formatNumber(wb.commonInBook)} / ${formatNumber(wb.total)})
            </span>
          </div>
          <div class="stacked-track" role="img" aria-label="${escapeHtml(wb.header)} 공통 비율 ${wb.commonPct.toFixed(1)}%">
            <span class="stacked-seg stacked-seg--all" style="width:${allW.toFixed(2)}%" title="완전 공통: ${wb.allCommon}개 (${wb.allPct.toFixed(1)}%)"></span>
            <span class="stacked-seg stacked-seg--k" style="width:${partW.toFixed(2)}%" title="기준 공통: ${wb.partialCommon}개 (${wb.partialPct.toFixed(1)}%)"></span>
            <span class="stacked-seg stacked-seg--unique" style="width:${uniqW.toFixed(2)}%" title="단독/미충족: ${wb.belowThreshold}개 (${wb.belowPct.toFixed(1)}%)"></span>
          </div>
          <div class="book-bar__breakdown">
            <span>완전 공통 ${wb.allCommon} (${wb.allPct.toFixed(1)}%)</span>
            <span>부분 공통 ${wb.partialCommon} (${wb.partialPct.toFixed(1)}%)</span>
            <span>단독/미충족 ${wb.belowThreshold} (${wb.belowPct.toFixed(1)}%)</span>
          </div>
        </button>
      `;
    }).join('');

    container.innerHTML = `<div class="book-bars">${html}</div>`;

    container.querySelectorAll('[data-book-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof onSelectBook === 'function') {
          onSelectBook(btn.getAttribute('data-book-id'));
        }
      });
    });
  }

  function renderTierDistribution(container, analysis, activeFilter, onSelectTier) {
    if (!container) return;
    if (!analysis.tierDistribution.length || analysis.unionCount === 0) {
      container.innerHTML = '<div class="table-empty">분포를 표시할 어휘가 없습니다.</div>';
      return;
    }

    const r = 62;
    const cx = 86;
    const cy = 86;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const segmentsSvg = analysis.tierDistribution.map((t) => {
      if (t.count <= 0) return '';
      const segLen = (t.count / analysis.unionCount) * circ;
      const color = tierColor(t.tier, analysis.activeCount);
      const isSelected = activeFilter && activeFilter.tierCount === t.tier;
      const svg = `
        <circle
          class="donut-segment"
          cx="${cx}" cy="${cy}" r="${r}"
          fill="none"
          stroke="${color}"
          stroke-width="${isSelected ? 28 : 22}"
          stroke-dasharray="${segLen.toFixed(2)} ${(circ - segLen).toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          transform="rotate(-90 ${cx} ${cy})"
          data-tier="${t.tier}"
        >
          <title>${escapeHtml(t.label)}: ${t.count}개 (${t.ratioPercent.toFixed(1)}%)</title>
        </circle>
      `;
      offset += segLen;
      return svg;
    }).join('');

    const maxCount = Math.max(1, ...analysis.tierDistribution.map((t) => t.count));

    const listHtml = analysis.tierDistribution.map((t) => {
      const color = tierColor(t.tier, analysis.activeCount);
      const widthPct = (t.count / maxCount) * 100;
      const isSelected = activeFilter && activeFilter.tierCount === t.tier;

      return `
        <button type="button" class="tier-row ${isSelected ? 'is-selected' : ''}" data-tier="${t.tier}" aria-pressed="${isSelected ? 'true' : 'false'}">
          <span class="tier-row__label">
            <span class="tier-row__dot" style="background:${color}"></span>
            <span>${escapeHtml(t.label)}</span>
          </span>
          <span class="tier-row__track">
            <span class="tier-row__fill" style="width:${widthPct.toFixed(1)}%; background:${color}"></span>
          </span>
          <span class="tier-row__count"><strong>${formatNumber(t.count)}</strong> (${t.ratioPercent.toFixed(1)}%)</span>
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <div class="tier-layout">
        <div class="donut-wrap">
          <svg class="donut-svg" viewBox="0 0 172 172" role="img" aria-label="출현 권수별 어휘 분포 도넛 차트">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EEF3F0" stroke-width="22"></circle>
            ${segmentsSvg}
            <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="22" font-weight="800" fill="#114B2C" style="font-variant-numeric:tabular-nums">${analysis.commonRatioPercent.toFixed(1)}%</text>
            <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#435A4C">${analysis.effectiveMinCount}권+ 공통 비율</text>
          </svg>
        </div>
        <div class="tier-list">${listHtml}</div>
      </div>
    `;

    container.querySelectorAll('[data-tier]').forEach((el) => {
      el.addEventListener('click', () => {
        const tier = Number(el.getAttribute('data-tier'));
        if (typeof onSelectTier === 'function' && Number.isFinite(tier)) {
          onSelectTier(tier);
        }
      });
    });
  }

  function renderHeatmap(container, analysis, metric, activeFilter, onSelectPair) {
    if (!container) return;
    const headers = analysis.fixedHeaders;
    if (headers.length < 2) {
      container.innerHTML = '<div class="venn-empty">단어장을 2권 이상 활성화하면 상호 교집합 히트맵이 표시됩니다.</div>';
      return;
    }

    const useJaccard = metric === 'jaccard';
    const pairKeySelected = activeFilter && Array.isArray(activeFilter.pairIds)
      ? activeFilter.pairIds.slice().sort().join('||')
      : '';

    const headRow = headers.map((h) => `
      <th title="${escapeHtml(h.header)}">#${h.uploadOrder} ${escapeHtml(h.header)}</th>
    `).join('');

    const bodyRows = analysis.pairwiseMatrix.map((row, i) => {
      const rh = headers[i];
      const cells = row.map((cell) => {
        if (cell.isDiag) {
          return `
            <td class="heatmap__cell is-diag" title="${escapeHtml(rh.header)} 전체 고유 어휘">
              <span class="heatmap__pct">100%</span>
              <span class="heatmap__cnt">${formatNumber(cell.intersection)}개</span>
            </td>
          `;
        }
        const pct = useJaccard ? cell.jaccardPct : cell.inclusionPct;
        const st = heatmapStyle(pct);
        const cellKey = [cell.aId, cell.bId].sort().join('||');
        const isSelected = pairKeySelected === cellKey;
        const metricName = useJaccard ? 'Jaccard 유사도' : '포함률(min 기준)';

        return `
          <td
            class="heatmap__cell ${isSelected ? 'is-selected' : ''}"
            style="background:${st.bg}; color:${st.fg}; border-color:${st.border}"
            role="button"
            tabindex="0"
            data-pair-a="${escapeHtml(cell.aId)}"
            data-pair-b="${escapeHtml(cell.bId)}"
            title="${escapeHtml(cell.aName)} ∩ ${escapeHtml(cell.bName)} : ${cell.intersection}단어 (${metricName} ${pct.toFixed(1)}%)"
          >
            <span class="heatmap__pct">${pct.toFixed(1)}%</span>
            <span class="heatmap__cnt">${formatNumber(cell.intersection)}개</span>
          </td>
        `;
      }).join('');

      return `
        <tr>
          <th title="${escapeHtml(rh.header)}">#${rh.uploadOrder} ${escapeHtml(rh.header)}</th>
          ${cells}
        </tr>
      `;
    }).join('');

    const desc = useJaccard
      ? 'Jaccard 유사도 = |A ∩ B| ÷ |A ∪ B| × 100 (두 단어장 전체 어휘의 닮음 정도)'
      : '포함률(Overlap) = |A ∩ B| ÷ min(|A|, |B|) × 100 (더 작은 단어장이 큰 단어장에 포함된 비율)';

    container.innerHTML = `
      <div class="heatmap-scroll">
        <table class="heatmap-table" aria-label="단어장 쌍별 공통 어휘 비율 히트맵">
          <thead>
            <tr>
              <th>단어장</th>
              ${headRow}
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
      <p class="heatmap-note">${desc}</p>
    `;

    container.querySelectorAll('[data-pair-a]').forEach((cell) => {
      const trigger = () => {
        if (typeof onSelectPair === 'function') {
          onSelectPair(cell.getAttribute('data-pair-a'), cell.getAttribute('data-pair-b'));
        }
      };
      cell.addEventListener('click', trigger);
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      });
    });
  }

  function renderVennDiagram(container, analysis, activeFilter, onSelectVennMask) {
    if (!container) return;
    const n = analysis.activeCount;
    const headers = analysis.fixedHeaders;

    if (n < 2 || n > 3) {
      container.innerHTML = `
        <div class="venn-empty">
          <strong>SVG 벤 다이어그램은 활성 단어장 2~3권에서 제공됩니다.</strong><br>
          현재 <strong>${n}권</strong>이 활성화되어 있습니다. 4권 이상의 상호 교집합은 <strong>쌍별 히트맵</strong> 탭에서 한눈에 확인해 보세요.
        </div>
      `;
      return;
    }

    const maskCounts = {};
    analysis.allMentionedWordsSorted.forEach((w) => {
      maskCounts[w.bitmask] = (maskCounts[w.bitmask] || 0) + 1;
    });

    const selectedMask = activeFilter ? activeFilter.vennMask : null;

    if (n === 2) {
      const regions = [
        { mask: 1, x: 130, y: 128, label: `${headers[0].header} 단독` },
        { mask: 2, x: 290, y: 128, label: `${headers[1].header} 단독` },
        { mask: 3, x: 210, y: 128, label: `${headers[0].header} ∩ ${headers[1].header}` }
      ];

      container.innerHTML = `
        <div class="venn-wrap">
          <svg class="venn-svg" viewBox="0 0 420 250" role="img" aria-label="2권 단어장 벤 다이어그램">
            <circle cx="160" cy="128" r="88" fill="#1E7F4B" fill-opacity="0.22" stroke="#114B2C" stroke-width="2.5"></circle>
            <circle cx="260" cy="128" r="88" fill="#0D7377" fill-opacity="0.22" stroke="#0D7377" stroke-width="2.5"></circle>
            <text x="115" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#114B2C">#${headers[0].uploadOrder} ${escapeHtml(headers[0].header.slice(0, 14))}</text>
            <text x="305" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0D7377">#${headers[1].uploadOrder} ${escapeHtml(headers[1].header.slice(0, 14))}</text>
            ${regions.map((reg) => {
              const cnt = maskCounts[reg.mask] || 0;
              const isSel = selectedMask === reg.mask;
              return `
                <g class="venn-region-btn" role="button" tabindex="0" data-venn-mask="${reg.mask}" aria-label="${escapeHtml(reg.label)} ${cnt}단어">
                  <rect x="${reg.x - 28}" y="${reg.y - 20}" width="56" height="40" rx="10" fill="${isSel ? '#114B2C' : '#FFFFFF'}" fill-opacity="${isSel ? '0.96' : '0.86'}" stroke="${isSel ? '#114B2C' : '#B8D2C2'}"></rect>
                  <text x="${reg.x}" y="${reg.y + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="${isSel ? '#FFFFFF' : '#114B2C'}" style="font-variant-numeric:tabular-nums">${cnt}</text>
                </g>
              `;
            }).join('')}
          </svg>
          <div class="venn-legend">
            ${regions.map((reg) => `
              <button type="button" class="venn-legend__chip ${selectedMask === reg.mask ? 'is-selected' : ''}" data-venn-mask="${reg.mask}">
                ${escapeHtml(reg.label)}: <strong>${maskCounts[reg.mask] || 0}</strong>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      const regions = [
        { mask: 1, x: 148, y: 108, label: `${headers[0].header} 단독` },
        { mask: 2, x: 272, y: 108, label: `${headers[1].header} 단독` },
        { mask: 4, x: 210, y: 220, label: `${headers[2].header} 단독` },
        { mask: 3, x: 210, y: 98, label: '#1 ∩ #2' },
        { mask: 5, x: 162, y: 175, label: '#1 ∩ #3' },
        { mask: 6, x: 258, y: 175, label: '#2 ∩ #3' },
        { mask: 7, x: 210, y: 148, label: '3권 전체 공통' }
      ];

      container.innerHTML = `
        <div class="venn-wrap">
          <svg class="venn-svg" viewBox="0 0 420 296" role="img" aria-label="3권 단어장 벤 다이어그램">
            <circle cx="166" cy="122" r="80" fill="#114B2C" fill-opacity="0.18" stroke="#114B2C" stroke-width="2.2"></circle>
            <circle cx="254" cy="122" r="80" fill="#1E7F4B" fill-opacity="0.2" stroke="#1E7F4B" stroke-width="2.2"></circle>
            <circle cx="210" cy="196" r="80" fill="#2B6CB0" fill-opacity="0.18" stroke="#2B6CB0" stroke-width="2.2"></circle>
            <text x="112" y="28" text-anchor="middle" font-size="11.5" font-weight="700" fill="#114B2C">#${headers[0].uploadOrder} ${escapeHtml(headers[0].header.slice(0, 12))}</text>
            <text x="308" y="28" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1E7F4B">#${headers[1].uploadOrder} ${escapeHtml(headers[1].header.slice(0, 12))}</text>
            <text x="210" y="290" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2B6CB0">#${headers[2].uploadOrder} ${escapeHtml(headers[2].header.slice(0, 16))}</text>
            ${regions.map((reg) => {
              const cnt = maskCounts[reg.mask] || 0;
              const isSel = selectedMask === reg.mask;
              const isCore = reg.mask === 7;
              return `
                <g class="venn-region-btn" role="button" tabindex="0" data-venn-mask="${reg.mask}" aria-label="${escapeHtml(reg.label)} ${cnt}단어">
                  <rect x="${reg.x - 21}" y="${reg.y - 14}" width="42" height="28" rx="8" fill="${isSel ? '#0F2418' : isCore ? '#114B2C' : '#FFFFFF'}" fill-opacity="${isSel || isCore ? '0.96' : '0.88'}" stroke="${isCore ? '#114B2C' : '#B8D2C2'}"></rect>
                  <text x="${reg.x}" y="${reg.y + 5}" text-anchor="middle" font-size="13.5" font-weight="800" fill="${isSel || isCore ? '#FFFFFF' : '#0F2418'}" style="font-variant-numeric:tabular-nums">${cnt}</text>
                </g>
              `;
            }).join('')}
          </svg>
          <div class="venn-legend">
            ${regions.map((reg) => `
              <button type="button" class="venn-legend__chip ${selectedMask === reg.mask ? 'is-selected' : ''}" data-venn-mask="${reg.mask}">
                ${escapeHtml(reg.label)}: <strong>${maskCounts[reg.mask] || 0}</strong>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    container.querySelectorAll('[data-venn-mask]').forEach((el) => {
      const trigger = () => {
        const mask = Number(el.getAttribute('data-venn-mask'));
        if (typeof onSelectVennMask === 'function' && Number.isFinite(mask)) {
          onSelectVennMask(mask);
        }
      };
      el.addEventListener('click', trigger);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      });
    });
  }

  function renderMetaInsights(container, analysis, onSelectWord) {
    if (!container) return;

    const topPairHtml = analysis.topPair
      ? `
        <div class="insight-stat">
          <div class="insight-stat__label">최대 중복 단어장 쌍</div>
          <div class="insight-stat__value">${analysis.topPair.jaccardPct.toFixed(1)}% · ${formatNumber(analysis.topPair.intersection)}개</div>
          <div class="insight-stat__sub" title="${escapeHtml(analysis.topPair.aName)} × ${escapeHtml(analysis.topPair.bName)}">
            ${escapeHtml(analysis.topPair.aName)} × ${escapeHtml(analysis.topPair.bName)}
          </div>
        </div>
      `
      : `
        <div class="insight-stat">
          <div class="insight-stat__label">최대 중복 단어장 쌍</div>
          <div class="insight-stat__value">-</div>
          <div class="insight-stat__sub">2권 이상 업로드 시 표시</div>
        </div>
      `;

    const cov = analysis.posCoverage;
    const covText = cov && cov.totalCount > 0
      ? (() => {
        const s = cov.bySource || {};
        const parts = [];
        if (s.column) parts.push(`원본 ${s.column}`);
        if (s['meaning-tag']) parts.push(`뜻 태그 ${s['meaning-tag']}`);
        if (s.dict) parts.push(`사전 ${s.dict}`);
        if (s['ko-heuristic']) parts.push(`어미 추론 ${s['ko-heuristic']}`);
        if (s['en-suffix']) parts.push(`접미사 ${s['en-suffix']}`);
        return `채움률 ${cov.fillRatioPercent.toFixed(1)}% (${cov.filledCount}/${cov.totalCount})${parts.length ? ' · ' + parts.join(' / ') : ''}`;
      })()
      : '';

    const posHtml = analysis.posDistribution.length
      ? `
        <div>
          <h3 class="insight-block__title">품사별 비율 (${analysis.commonCount > 0 ? `${analysis.effectiveMinCount}권+ 기준` : '전체'})</h3>
          ${covText ? `<div class="pos-source-meta">${escapeHtml(covText)}</div>` : ''}
          <div class="pos-bars">
            ${analysis.posDistribution.map((p) => `
              <div class="pos-bar-row">
                <strong>${escapeHtml(p.pos)}</strong>
                <div class="pos-bar-row__track">
                  <div class="pos-bar-row__fill" style="width:${p.ratioPercent}%"></div>
                </div>
                <span class="pos-bar-row__val">${p.count} (${p.ratioPercent.toFixed(1)}%)</span>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : `
        <div>
          <h3 class="insight-block__title">품사 분포</h3>
          <p class="heatmap-note heatmap-note--flush">품사 열을 매핑하거나 <strong>오프라인 품사 자동 채우기</strong> 옵션을 켜면 품사 비율이 표시됩니다.</p>
        </div>
      `;

    const topWordsHtml = analysis.topCommonWords.length
      ? `
        <div>
          <h3 class="insight-block__title">상위 공통 표제어 (클릭 시 검색)</h3>
          <div class="word-chips">
            ${analysis.topCommonWords.map((w) => `
              <button type="button" class="word-chip" data-insight-word="${escapeHtml(w.displayWord)}">
                <span>${escapeHtml(w.displayWord)}</span>
                <span class="word-chip__count">${w.count}/${analysis.activeCount}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `
      : '';

    container.innerHTML = `
      <div class="insight-stack">
        <div class="insight-mini-grid">
          ${topPairHtml}
          <div class="insight-stat">
            <div class="insight-stat__label">평균 출현 권수 / 글자 수</div>
            <div class="insight-stat__value">${analysis.avgWordbookCount}권 · ${analysis.avgWordLength}자</div>
            <div class="insight-stat__sub">전체 ${formatNumber(analysis.unionCount)}개 고유 표제어 기준</div>
          </div>
        </div>
        ${posHtml}
        ${topWordsHtml}
      </div>
    `;

    container.querySelectorAll('[data-insight-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof onSelectWord === 'function') {
          onSelectWord(btn.getAttribute('data-insight-word'));
        }
      });
    });
  }

  VC.Visualizer = {
    escapeHtml,
    formatNumber,
    renderKpis,
    renderBookRatios,
    renderTierDistribution,
    renderHeatmap,
    renderVennDiagram,
    renderMetaInsights
  };
})(typeof window !== 'undefined' ? window : globalThis);
