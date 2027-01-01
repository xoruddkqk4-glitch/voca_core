(function (root) {
  'use strict';

  const VC = (root.VocaCore = root.VocaCore || {});

  function round1(value) {
    return Math.round(Number(value || 0) * 10) / 10;
  }

  function mergeUniqueStrings(list) {
    const seen = new Set();
    const out = [];
    list.forEach((raw) => {
      const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
      if (!text) return;
      const sig = text.replace(/\s+/g, '').toLowerCase();
      if (!seen.has(sig)) {
        seen.add(sig);
        out.push(text);
      }
    });
    return out;
  }

  /**
   * 업로드 순서를 엄격히 유지하여 고유 XLSX 열제목을 생성한다.
   * 동일 이름이 중복되는 경우에만 두 번째부터 " (2)", " (3)" 접미사를 붙인다.
   */
  function resolveFixedHeaders(orderedWordbooks) {
    const counts = new Map();
    return (orderedWordbooks || []).map((wb) => {
      const base = String(wb.name || wb.fileName || '단어장').trim() || '단어장';
      const used = (counts.get(base) || 0) + 1;
      counts.set(base, used);
      const header = used === 1 ? base : `${base} (${used})`;
      return {
        wordbookId: wb.id,
        uploadOrder: wb.uploadOrder,
        header,
        color: wb.color
      };
    });
  }

  function getTierLabel(count, activeCount) {
    if (activeCount <= 1) return '1/1권';
    if (count === activeCount) return `${count}/${activeCount}권 (전체 공통)`;
    if (count === 1) return `1/${activeCount}권 (단독)`;
    return `${count}/${activeCount}권`;
  }

  function analyze(wordbooks, options) {
    const opts = options || {};
    const autoFillPos = opts.autoFillPos !== false;
    const posEngine = VC.PosEngine;
    const posPriority = (posEngine && posEngine.POS_SOURCE_PRIORITY) || {
      column: 5,
      'meaning-tag': 4,
      dict: 3,
      'ko-heuristic': 2,
      'en-suffix': 1,
      none: 0
    };

    const orderedWordbooks = (wordbooks || [])
      .filter((wb) => wb && wb.active)
      .slice()
      .sort((a, b) => a.uploadOrder - b.uploadOrder);

    const activeCount = orderedWordbooks.length;
    const rawMinCount = Number(opts.minCount);
    const defaultMin = activeCount >= 2 ? 2 : 1;
    const effectiveMinCount = activeCount === 0
      ? 1
      : Math.min(activeCount, Math.max(1, Number.isFinite(rawMinCount) && rawMinCount >= 1 ? Math.round(rawMinCount) : defaultMin));

    const fixedHeaders = resolveFixedHeaders(orderedWordbooks);
    const fixedHeaderMap = new Map(fixedHeaders.map((h) => [h.wordbookId, h.header]));

    if (activeCount === 0) {
      return {
        orderedWordbooks: [],
        fixedHeaders: [],
        activeCount: 0,
        effectiveMinCount: 1,
        totalRawEntries: 0,
        unionCount: 0,
        commonCount: 0,
        allCommonCount: 0,
        commonRatioPercent: 0,
        allCommonRatioPercent: 0,
        avgJaccardPercent: 0,
        avgWordbookCount: 0,
        avgWordLength: 0,
        perWordbook: [],
        tierDistribution: [],
        pairwiseMatrix: [],
        topPair: null,
        posDistribution: [],
        posCoverage: {
          enabled: autoFillPos,
          filledCount: 0,
          totalCount: 0,
          fillRatioPercent: 0,
          bySource: { column: 0, 'meaning-tag': 0, dict: 0, 'ko-heuristic': 0, 'en-suffix': 0, none: 0 }
        },
        topCommonWords: [],
        allMentionedWordsSorted: [],
        commonWords: [],
        allWordsMap: new Map()
      };
    }

    const allWordsMap = new Map();
    const bookKeySets = orderedWordbooks.map(() => new Set());
    let totalRawEntries = 0;

    orderedWordbooks.forEach((wb, bookIdx) => {
      const entries = Array.isArray(wb.entries) ? wb.entries : [];
      totalRawEntries += entries.length;
      const fixedHeader = fixedHeaderMap.get(wb.id) || wb.name;

      entries.forEach((entry) => {
        const key = entry.key;
        if (!key) return;
        bookKeySets[bookIdx].add(key);

        const meaningStr = (entry.meanings || []).join(', ');
        const entryPos = posEngine
          ? (entry.pos ? posEngine.normalizePosString(entry.pos) : '')
          : (entry.pos || '');
        const entryPosSource = entryPos ? (entry.posSource || 'column') : 'none';

        const sourceInfo = {
          wordbookId: wb.id,
          uploadOrder: wb.uploadOrder,
          name: wb.name,
          header: fixedHeader,
          color: wb.color,
          meaning: meaningStr,
          pos: entryPos,
          posSource: entryPosSource,
          unit: entry.unit || '',
          example: entry.example || ''
        };

        if (!allWordsMap.has(key)) {
          allWordsMap.set(key, {
            key,
            displayWord: entry.displayWord || key,
            sources: [sourceInfo],
            sourceMap: { [wb.id]: sourceInfo },
            bitmask: 1 << bookIdx,
            pos: entryPos,
            posSource: entryPosSource,
            meaningsRaw: entry.meanings ? entry.meanings.slice() : []
          });
        } else {
          const rec = allWordsMap.get(key);
          if (!rec.sourceMap[wb.id]) {
            rec.sources.push(sourceInfo);
            rec.sourceMap[wb.id] = sourceInfo;
            rec.bitmask |= (1 << bookIdx);
            if (entryPos) {
              const curPrio = posPriority[rec.posSource] || 0;
              const newPrio = posPriority[entryPosSource] || 0;
              if (newPrio > curPrio) {
                rec.pos = entryPos;
                rec.posSource = entryPosSource;
              } else if (newPrio === curPrio && posEngine) {
                rec.pos = posEngine.mergePosValues(rec.pos, entryPos);
              }
            }
            if (entry.meanings && entry.meanings.length) {
              rec.meaningsRaw.push(...entry.meanings);
            }
          }
        }
      });
    });

    const allMentionedWordsSorted = Array.from(allWordsMap.values()).map((rec) => {
      rec.sources.sort((a, b) => a.uploadOrder - b.uploadOrder);
      const count = rec.sources.length;
      const ratio = activeCount > 0 ? round1((count / activeCount) * 100) : 0;
      const mergedMeaning = mergeUniqueStrings(rec.meaningsRaw).join(', ');

      // 1·2단계에서 품사가 비어 있으면 모든 단어장 뜻을 모아 3단계 오프라인 추론 수행
      let finalPos = rec.pos || '';
      let finalPosSource = rec.posSource || 'none';
      if (posEngine) {
        if (finalPos) {
          finalPos = posEngine.normalizePosString(finalPos);
          if (!finalPos) finalPosSource = 'none';
        }
        if (!finalPos && autoFillPos) {
          const resolved = posEngine.resolvePos({
            word: rec.displayWord,
            rawPos: '',
            meanings: rec.meaningsRaw,
            autoFillPos: true
          });
          finalPos = resolved.pos;
          finalPosSource = resolved.source;
        }
      }

      return {
        key: rec.key,
        displayWord: rec.displayWord,
        mergedMeaning,
        pos: finalPos,
        posSource: finalPosSource,
        count,
        ratio,
        tierLabel: getTierLabel(count, activeCount),
        isAllCommon: count === activeCount,
        sources: rec.sources,
        sourceMap: rec.sourceMap,
        bitmask: rec.bitmask
      };
    });

    // N권 -> N-1권 -> N-2권 -> ... -> 2권 -> 1권, 동률 시 영단어 오름차순(A-Z)
    allMentionedWordsSorted.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.key.localeCompare(b.key);
    });

    const finalMap = new Map();
    allMentionedWordsSorted.forEach((rec) => finalMap.set(rec.key, rec));

    const unionCount = allMentionedWordsSorted.length;
    const commonWords = allMentionedWordsSorted.filter((w) => w.count >= effectiveMinCount);
    const commonCount = commonWords.length;
    const allCommonCount = allMentionedWordsSorted.filter((w) => w.count === activeCount).length;
    const commonRatioPercent = unionCount > 0 ? round1((commonCount / unionCount) * 100) : 0;
    const allCommonRatioPercent = unionCount > 0 ? round1((allCommonCount / unionCount) * 100) : 0;

    const totalCountSum = allMentionedWordsSorted.reduce((acc, w) => acc + w.count, 0);
    const avgWordbookCount = unionCount > 0 ? round1(totalCountSum / unionCount) : 0;
    const totalCharLen = allMentionedWordsSorted.reduce((acc, w) => acc + w.displayWord.length, 0);
    const avgWordLength = unionCount > 0 ? round1(totalCharLen / unionCount) : 0;

    // 단어장별 공통 비율 (업로드 순서 고정)
    const perWordbook = orderedWordbooks.map((wb, idx) => {
      const keySet = bookKeySets[idx];
      const total = keySet.size;
      let allCommon = 0;
      let partialCommon = 0;
      let belowThreshold = 0;

      keySet.forEach((k) => {
        const rec = finalMap.get(k);
        if (!rec) return;
        if (rec.count === activeCount && activeCount >= 2) {
          allCommon++;
        } else if (rec.count >= effectiveMinCount && activeCount >= 2) {
          partialCommon++;
        } else if (activeCount === 1) {
          allCommon++;
        } else {
          belowThreshold++;
        }
      });

      const commonInBook = activeCount === 1 ? total : allCommon + partialCommon;
      const allPct = total > 0 ? round1((allCommon / total) * 100) : 0;
      const partialPct = total > 0 ? round1((partialCommon / total) * 100) : 0;
      const belowPct = total > 0 ? round1((belowThreshold / total) * 100) : 0;
      const commonPct = total > 0 ? round1((commonInBook / total) * 100) : 0;

      return {
        wordbookId: wb.id,
        uploadOrder: wb.uploadOrder,
        name: wb.name,
        header: fixedHeaderMap.get(wb.id) || wb.name,
        color: wb.color,
        total,
        allCommon,
        partialCommon,
        belowThreshold,
        commonInBook,
        allPct,
        partialPct,
        belowPct,
        commonPct
      };
    });

    // 출현 권수별(Tier) 분포: N -> 1
    const tierDistribution = [];
    for (let tier = activeCount; tier >= 1; tier--) {
      const words = allMentionedWordsSorted.filter((w) => w.count === tier);
      const count = words.length;
      const ratioPercent = unionCount > 0 ? round1((count / unionCount) * 100) : 0;
      tierDistribution.push({
        tier,
        label: tier === activeCount && activeCount > 1
          ? `${tier}권 (전체 공통)`
          : tier === 1 && activeCount > 1
            ? '1권 (단독)'
            : `${tier}권 공통`,
        shortLabel: `${tier}/${activeCount}권`,
        count,
        ratioPercent,
        isCommon: tier >= effectiveMinCount,
        words
      });
    }

    // 쌍별 교집합 매트릭스 (업로드 순서 고정)
    const pairwiseMatrix = [];
    const jaccardValues = [];
    let topPair = null;

    for (let i = 0; i < activeCount; i++) {
      const row = [];
      for (let j = 0; j < activeCount; j++) {
        const setA = bookKeySets[i];
        const setB = bookKeySets[j];
        if (i === j) {
          row.push({
            i,
            j,
            aId: orderedWordbooks[i].id,
            bId: orderedWordbooks[j].id,
            intersection: setA.size,
            union: setA.size,
            inclusionPct: setA.size > 0 ? 100 : 0,
            jaccardPct: setA.size > 0 ? 100 : 0,
            isDiag: true
          });
        } else {
          let inter = 0;
          const smaller = setA.size <= setB.size ? setA : setB;
          const larger = setA.size <= setB.size ? setB : setA;
          smaller.forEach((k) => {
            if (larger.has(k)) inter++;
          });
          const unionAB = setA.size + setB.size - inter;
          const minAB = Math.min(setA.size, setB.size);
          const inclusionPct = minAB > 0 ? round1((inter / minAB) * 100) : 0;
          const jaccardPct = unionAB > 0 ? round1((inter / unionAB) * 100) : 0;

          row.push({
            i,
            j,
            aId: orderedWordbooks[i].id,
            bId: orderedWordbooks[j].id,
            aName: fixedHeaderMap.get(orderedWordbooks[i].id) || orderedWordbooks[i].name,
            bName: fixedHeaderMap.get(orderedWordbooks[j].id) || orderedWordbooks[j].name,
            intersection: inter,
            union: unionAB,
            inclusionPct,
            jaccardPct,
            isDiag: false
          });

          if (i < j) {
            jaccardValues.push(jaccardPct);
            const candidate = {
              aId: orderedWordbooks[i].id,
              bId: orderedWordbooks[j].id,
              aName: fixedHeaderMap.get(orderedWordbooks[i].id) || orderedWordbooks[i].name,
              bName: fixedHeaderMap.get(orderedWordbooks[j].id) || orderedWordbooks[j].name,
              intersection: inter,
              inclusionPct,
              jaccardPct
            };
            if (!topPair || candidate.jaccardPct > topPair.jaccardPct ||
              (candidate.jaccardPct === topPair.jaccardPct && candidate.intersection > topPair.intersection)) {
              topPair = candidate;
            }
          }
        }
      }
      pairwiseMatrix.push(row);
    }

    const avgJaccardPercent = jaccardValues.length
      ? round1(jaccardValues.reduce((a, b) => a + b, 0) / jaccardValues.length)
      : 0;

    // 품사 채움률 및 출처별 집계 (전체 고유 어휘 기준)
    const bySource = { column: 0, 'meaning-tag': 0, dict: 0, 'ko-heuristic': 0, 'en-suffix': 0, none: 0 };
    let filledPosCount = 0;
    allMentionedWordsSorted.forEach((w) => {
      const srcKey = Object.prototype.hasOwnProperty.call(bySource, w.posSource) ? w.posSource : 'none';
      if (w.pos) {
        filledPosCount++;
        bySource[srcKey] += 1;
      } else {
        bySource.none += 1;
      }
    });
    const posCoverage = {
      enabled: autoFillPos,
      filledCount: filledPosCount,
      totalCount: unionCount,
      fillRatioPercent: unionCount > 0 ? round1((filledPosCount / unionCount) * 100) : 0,
      bySource
    };

    // 품사 분포 집계 (복수 품사 "명사, 동사" 분리 집계)
    const posCounts = new Map();
    const posSource = commonWords.length ? commonWords : allMentionedWordsSorted;
    posSource.forEach((w) => {
      const raw = String(w.pos || '').trim();
      if (!raw) return;
      raw.split(',').forEach((token) => {
        const p = token.trim();
        if (!p) return;
        posCounts.set(p, (posCounts.get(p) || 0) + 1);
      });
    });
    const posTotal = Array.from(posCounts.values()).reduce((a, b) => a + b, 0);
    const posDistribution = Array.from(posCounts.entries())
      .map(([pos, count]) => ({
        pos,
        count,
        ratioPercent: posTotal > 0 ? round1((count / posTotal) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const topCommonWords = allMentionedWordsSorted.slice(0, 12);

    return {
      orderedWordbooks,
      fixedHeaders,
      activeCount,
      effectiveMinCount,
      totalRawEntries,
      unionCount,
      commonCount,
      allCommonCount,
      commonRatioPercent,
      allCommonRatioPercent,
      avgJaccardPercent,
      avgWordbookCount,
      avgWordLength,
      perWordbook,
      tierDistribution,
      pairwiseMatrix,
      topPair,
      posDistribution,
      posCoverage,
      topCommonWords,
      allMentionedWordsSorted,
      commonWords,
      allWordsMap: finalMap
    };
  }

  function filterRecords(analysis, filterState) {
    if (!analysis) return [];
    const f = filterState || {};
    let list = f.scope === 'common'
      ? analysis.commonWords.slice()
      : analysis.allMentionedWordsSorted.slice();

    if (f.tierCount != null) {
      list = list.filter((w) => w.count === f.tierCount);
    }

    if (f.wordbookId) {
      list = list.filter((w) => Boolean(w.sourceMap && w.sourceMap[f.wordbookId]));
    }

    if (Array.isArray(f.pairIds) && f.pairIds.length === 2) {
      const [idA, idB] = f.pairIds;
      list = list.filter((w) => w.sourceMap && w.sourceMap[idA] && w.sourceMap[idB]);
    }

    if (f.vennMask != null && f.vennMask > 0) {
      list = list.filter((w) => w.bitmask === f.vennMask);
    }

    const q = String(f.search || '').trim().toLowerCase();
    if (q) {
      list = list.filter((w) => {
        if (w.displayWord.toLowerCase().includes(q)) return true;
        if (w.pos && w.pos.toLowerCase().includes(q)) return true;
        if (w.mergedMeaning && w.mergedMeaning.toLowerCase().includes(q)) return true;
        return w.sources.some((s) => (s.meaning || '').toLowerCase().includes(q));
      });
    }

    const sortBy = f.sortBy || 'count-desc';
    list.sort((a, b) => {
      if (sortBy === 'count-asc') {
        return a.count !== b.count ? a.count - b.count : a.key.localeCompare(b.key);
      }
      if (sortBy === 'word-asc') {
        return a.key.localeCompare(b.key);
      }
      if (sortBy === 'word-desc') {
        return b.key.localeCompare(a.key);
      }
      // default: count-desc (N -> N-1 -> ... -> 1)
      return b.count !== a.count ? b.count - a.count : a.key.localeCompare(b.key);
    });

    return list;
  }

  VC.Analyzer = {
    resolveFixedHeaders,
    analyze,
    filterRecords
  };
})(typeof window !== 'undefined' ? window : globalThis);
