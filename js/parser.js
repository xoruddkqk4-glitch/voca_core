(function (root) {
  'use strict';

  const VC = (root.VocaCore = root.VocaCore || {});

  const DEFAULT_NORM_OPTIONS = {
    ignoreCase: true,
    stripLeadingIndex: true,
    stripParentheses: true,
    stripEdgePunctuation: true,
    autoFillPos: true
  };

  const HEADER_KEYWORDS = {
    word: ['word', 'voca', 'vocab', 'vocabulary', 'english', 'eng', 'term', 'headword', '단어', '영단어', '어휘', '표제어', '영어'],
    meaning: ['meaning', 'korean', 'kor', 'def', 'definition', 'gloss', 'translation', '뜻', '의미', '한글', '해석', '풀이'],
    pos: ['pos', 'part', 'partofspeech', 'wordclass', 'class', 'category', '품사', '품사구분', '어품', '품사영문', '품사한글'],
    unit: ['day', 'unit', 'chapter', 'ch', 'lesson', 'week', 'no', 'num', 'number', 'index', '번호', '단원', '과', '강', '챕터'],
    example: ['example', 'sentence', 'ex', 'sample', '예문', '문장']
  };

  function stripExtension(fileName) {
    const str = String(fileName || '').trim();
    const idx = str.lastIndexOf('.');
    return idx > 0 ? str.slice(0, idx).trim() : str;
  }

  function normalizeWord(raw, opts) {
    const options = Object.assign({}, DEFAULT_NORM_OPTIONS, opts || {});
    let text = String(raw == null ? '' : raw).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text) return { key: '', displayWord: '' };

    if (options.stripLeadingIndex) {
      // e.g. "1. abandon", "01) abandon", "③ abandon", "• abandon", "- abandon"
      text = text.replace(/^(?:[①-⑳•·▪▸\-*]+|\d+\s*[.)\]:\-])\s*/u, '').trim();
    }

    if (options.stripParentheses) {
      text = text
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    if (options.stripEdgePunctuation) {
      text = text.replace(/^["'`.,;:!?/\\~_]+|["'`.,;:!?/\\~_]+$/g, '').trim();
    }

    if (!text) return { key: '', displayWord: '' };

    const displayWord = text;
    const key = options.ignoreCase ? text.toLowerCase() : text;
    return { key, displayWord };
  }

  function splitMeaningList(raw) {
    const cleaned = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];
    return [cleaned];
  }

  function mergeMeanings(existingList, newText) {
    const seen = new Set(existingList.map((m) => m.replace(/\s+/g, '').toLowerCase()));
    const candidates = splitMeaningList(newText);
    candidates.forEach((item) => {
      const sig = item.replace(/\s+/g, '').toLowerCase();
      if (sig && !seen.has(sig)) {
        seen.add(sig);
        existingList.push(item);
      }
    });
    return existingList;
  }

  function parseCsvWithDelimiter(text, delimiter) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          row.push(cell.trim());
          cell = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(cell.trim());
          rows.push(row);
          row = [];
          cell = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(cell.trim());
          rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }

    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      rows.push(row);
    }

    return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
  }

  function detectDelimiter(text) {
    const sampleLines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 12);
    if (!sampleLines.length) return ',';

    const candidates = ['\t', ',', ';', '|'];
    let best = '';
    let bestScore = 0;

    candidates.forEach((d) => {
      const counts = sampleLines.map((l) => l.split(d).length - 1);
      const nonZero = counts.filter((c) => c > 0).length;
      const sum = counts.reduce((a, b) => a + b, 0);
      const score = nonZero * 10 + sum;
      if (nonZero >= Math.max(1, Math.floor(sampleLines.length * 0.5)) && score > bestScore) {
        best = d;
        bestScore = score;
      }
    });

    return best;
  }

  function parseDelimitedText(rawText) {
    const text = String(rawText || '').replace(/^\uFEFF/, '');
    if (!text.trim()) return [];

    const delimiter = detectDelimiter(text);
    if (delimiter) {
      return parseCsvWithDelimiter(text, delimiter);
    }

    // Fallback plain text lines: "word - meaning" or "word: meaning" or bare "word"
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines.map((line) => {
      const m = line.match(/^([A-Za-z][A-Za-z\s'\-().]*?)\s*(?:[:=\-–—]\s+|\s{2,})(.+)$/);
      if (m) {
        return [m[1].trim(), m[2].trim()];
      }
      return [line];
    });
  }

  function normalizeHeaderToken(cell) {
    return String(cell == null ? '' : cell)
      .toLowerCase()
      .replace(/[\s_\-./()[\]]+/g, '');
  }

  function matchHeaderRole(cellText) {
    const tok = normalizeHeaderToken(cellText);
    if (!tok) return null;

    const roles = ['word', 'meaning', 'pos', 'unit', 'example'];
    for (let i = 0; i < roles.length; i++) {
      const role = roles[i];
      const keywords = HEADER_KEYWORDS[role];
      for (let j = 0; j < keywords.length; j++) {
        const kw = keywords[j];
        if (tok === kw) return { role, score: 10 };
        if (tok.includes(kw) && tok.length <= kw.length + 6) return { role, score: 6 };
      }
    }
    return null;
  }

  function isEnglishWordLike(value) {
    const s = String(value == null ? '' : value).trim();
    if (!s || s.length > 60) return false;
    if (!/[A-Za-z]/.test(s)) return false;
    if (/[가-힣]/.test(s)) return false;
    const words = s.split(/\s+/);
    if (words.length > 5) return false;
    return /^[A-Za-z][A-Za-z\s'\-().]*$/.test(s);
  }

  function hasHangul(value) {
    return /[가-힣]/.test(String(value == null ? '' : value));
  }

  function detectHeaderAndColumns(rows) {
    const safeRows = Array.isArray(rows) ? rows : [];
    const scanLimit = Math.min(safeRows.length, 10);
    let maxCols = 0;
    for (let i = 0; i < Math.min(safeRows.length, 50); i++) {
      if (Array.isArray(safeRows[i]) && safeRows[i].length > maxCols) {
        maxCols = safeRows[i].length;
      }
    }

    let bestHeaderRow = -1;
    let bestScore = 0;
    let bestCols = null;

    for (let r = 0; r < scanLimit; r++) {
      const row = safeRows[r] || [];
      let rowScore = 0;
      const roleCols = { word: -1, meaning: -1, pos: -1, unit: -1, example: -1 };
      const roleScores = { word: 0, meaning: 0, pos: 0, unit: 0, example: 0 };

      for (let c = 0; c < row.length; c++) {
        const match = matchHeaderRole(row[c]);
        if (match) {
          rowScore += match.score;
          if (match.score > roleScores[match.role]) {
            roleScores[match.role] = match.score;
            roleCols[match.role] = c;
          }
        }
      }

      if (roleCols.word >= 0 && rowScore > bestScore) {
        bestScore = rowScore;
        bestHeaderRow = r;
        bestCols = roleCols;
      }
    }

    if (bestHeaderRow >= 0 && bestScore >= 10) {
      return {
        hasHeader: true,
        headerRowIndex: bestHeaderRow,
        columns: bestCols
      };
    }

    // Content-based heuristic fallback (headerless files)
    const sampleRows = safeRows.slice(0, 30);
    const colScores = [];
    const posEngine = VC.PosEngine;
    for (let c = 0; c < maxCols; c++) {
      let engCount = 0;
      let korCount = 0;
      let longEngCount = 0;
      let posCount = 0;
      let nonEmpty = 0;

      for (let r = 0; r < sampleRows.length; r++) {
        const val = String((sampleRows[r] && sampleRows[r][c]) || '').trim();
        if (!val) continue;
        nonEmpty++;
        if (posEngine && posEngine.isPosToken(val)) posCount++;
        if (isEnglishWordLike(val)) engCount++;
        if (hasHangul(val)) korCount++;
        if (/[A-Za-z]/.test(val) && val.split(/\s+/).length >= 4 && !hasHangul(val)) {
          longEngCount++;
        }
      }

      colScores.push({ col: c, engCount, korCount, longEngCount, posCount, nonEmpty });
    }

    const posCandidates = colScores
      .filter((s) => s.nonEmpty >= 3 && s.posCount >= 3 && s.posCount / s.nonEmpty >= 0.5)
      .sort((a, b) => (b.posCount / b.nonEmpty) - (a.posCount / a.nonEmpty));
    const detectedPosCol = posCandidates.length ? posCandidates[0].col : -1;

    const sortedWord = colScores
      .filter((s) => s.col !== detectedPosCol)
      .slice()
      .sort((a, b) => b.engCount - a.engCount);
    const wordCol = sortedWord.length && sortedWord[0].engCount > 0 ? sortedWord[0].col : 0;

    const sortedMeaning = colScores
      .filter((s) => s.col !== wordCol && s.col !== detectedPosCol)
      .sort((a, b) => b.korCount - a.korCount);
    let meaningCol = sortedMeaning.length && sortedMeaning[0].korCount > 0 ? sortedMeaning[0].col : -1;
    if (meaningCol === -1 && maxCols >= 2 && wordCol === 0 && detectedPosCol !== 1) {
      meaningCol = 1;
    }

    const sortedExample = colScores
      .filter((s) => s.col !== wordCol && s.col !== meaningCol && s.col !== detectedPosCol)
      .sort((a, b) => b.longEngCount - a.longEngCount);
    const exampleCol = sortedExample.length && sortedExample[0].longEngCount > 0 ? sortedExample[0].col : -1;

    return {
      hasHeader: false,
      headerRowIndex: 0,
      columns: {
        word: wordCol,
        meaning: meaningCol,
        pos: detectedPosCol,
        unit: -1,
        example: exampleCol
      }
    };
  }

  function buildEntriesFromRows(rows, headerRowIndex, hasHeader, columns, normOptions) {
    const safeRows = Array.isArray(rows) ? rows : [];
    const startRow = hasHeader ? Math.max(0, Number(headerRowIndex) + 1) : Math.max(0, Number(headerRowIndex) || 0);
    const wordCol = columns && columns.word >= 0 ? columns.word : 0;
    const meaningCol = columns ? columns.meaning : -1;
    const posCol = columns ? columns.pos : -1;
    const unitCol = columns ? columns.unit : -1;
    const exampleCol = columns ? columns.example : -1;

    const posEngine = VC.PosEngine;
    const autoFillPos = !normOptions || normOptions.autoFillPos !== false;
    const priorityMap = (posEngine && posEngine.POS_SOURCE_PRIORITY) || { column: 5, 'meaning-tag': 4, none: 0 };

    const map = new Map();
    const order = [];

    for (let r = startRow; r < safeRows.length; r++) {
      const row = safeRows[r];
      if (!Array.isArray(row)) continue;

      const rawWord = row[wordCol];
      if (rawWord == null || String(rawWord).trim() === '') continue;

      const { key, displayWord } = normalizeWord(rawWord, normOptions);
      if (!key) continue;

      const rawMeaning = meaningCol >= 0 ? String(row[meaningCol] == null ? '' : row[meaningCol]).trim() : '';
      const rawPos = posCol >= 0 ? String(row[posCol] == null ? '' : row[posCol]).trim() : '';
      const rawUnit = unitCol >= 0 ? String(row[unitCol] == null ? '' : row[unitCol]).trim() : '';
      const rawExample = exampleCol >= 0 ? String(row[exampleCol] == null ? '' : row[exampleCol]).trim() : '';

      // 1단계: 원본 품사 열 한글 표준화 → 2단계: 뜻 열 내 명시 품사 태그 추출
      let resolvedPos = '';
      let resolvedPosSource = 'none';
      if (posEngine) {
        const colPos = posEngine.normalizePosString(rawPos);
        if (colPos) {
          resolvedPos = colPos;
          resolvedPosSource = 'column';
        } else if (autoFillPos && rawMeaning) {
          const tagPos = posEngine.extractPosFromMeaning(rawMeaning);
          if (tagPos) {
            resolvedPos = tagPos;
            resolvedPosSource = 'meaning-tag';
          }
        }
      } else if (rawPos) {
        resolvedPos = rawPos;
        resolvedPosSource = 'column';
      }

      if (map.has(key)) {
        const existing = map.get(key);
        existing.duplicateCount += 1;
        mergeMeanings(existing.meanings, rawMeaning);
        if (resolvedPos) {
          const curPrio = priorityMap[existing.posSource] || 0;
          const newPrio = priorityMap[resolvedPosSource] || 0;
          if (newPrio > curPrio) {
            existing.pos = resolvedPos;
            existing.posSource = resolvedPosSource;
          } else if (newPrio === curPrio && posEngine) {
            existing.pos = posEngine.mergePosValues(existing.pos, resolvedPos);
          }
        }
        if (!existing.unit && rawUnit) existing.unit = rawUnit;
        if (!existing.example && rawExample) existing.example = rawExample;
      } else {
        const entry = {
          key,
          displayWord,
          meanings: mergeMeanings([], rawMeaning),
          pos: resolvedPos,
          posSource: resolvedPosSource,
          unit: rawUnit,
          example: rawExample,
          duplicateCount: 1
        };
        map.set(key, entry);
        order.push(entry);
      }
    }

    return order;
  }

  function decodeTextBuffer(buffer) {
    const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
    const utf8Text = utf8Decoder.decode(buffer);
    const replacementCount = (utf8Text.match(/\uFFFD/g) || []).length;

    if (replacementCount > 2) {
      try {
        const eucDecoder = new TextDecoder('euc-kr');
        const eucText = eucDecoder.decode(buffer);
        const eucReplacements = (eucText.match(/\uFFFD/g) || []).length;
        if (eucReplacements < replacementCount) {
          return eucText;
        }
      } catch (_err) {
        // Ignore unsupported encoding environments
      }
    }
    return utf8Text;
  }

  function readFileAsArrayBuffer(file) {
    if (file && typeof file.arrayBuffer === 'function') {
      return file.arrayBuffer();
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
      reader.readAsArrayBuffer(file);
    });
  }

  async function parseFile(file) {
    const fileName = String(file.name || 'wordbook');
    const name = stripExtension(fileName) || fileName;
    const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '';
    const buffer = await readFileAsArrayBuffer(file);

    if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') {
      if (!root.XLSX) {
        throw new Error('오프라인 상태에서는 Excel(.xlsx/.xls) 파일을 읽을 수 없습니다. CSV/TSV/TXT로 저장 후 업로드해 주세요.');
      }
      const workbook = root.XLSX.read(buffer, { type: 'array' });
      const sheetNames = Array.isArray(workbook.SheetNames) ? workbook.SheetNames : [];
      if (!sheetNames.length) {
        throw new Error('시트가 없는 파일입니다.');
      }
      const sheetsMap = {};
      sheetNames.forEach((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        const rows = root.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        sheetsMap[sheetName] = rows.filter((r) => Array.isArray(r) && r.some((c) => String(c).trim() !== ''));
      });

      const selectedSheet = sheetNames.find((s) => (sheetsMap[s] || []).length > 0) || sheetNames[0];
      return { name, fileName, sheetNames, selectedSheet, sheetsMap };
    }

    const text = decodeTextBuffer(buffer);
    const rows = parseDelimitedText(text);
    const sheetName = 'Sheet1';
    return {
      name,
      fileName,
      sheetNames: [sheetName],
      selectedSheet: sheetName,
      sheetsMap: { [sheetName]: rows }
    };
  }

  function createWordbookFromParsed(parsed, options) {
    const opts = options || {};
    const selectedSheet = parsed.selectedSheet || parsed.sheetNames[0];
    const rawRows = (parsed.sheetsMap && parsed.sheetsMap[selectedSheet]) || [];
    const detected = detectHeaderAndColumns(rawRows);
    const normOptions = Object.assign({}, DEFAULT_NORM_OPTIONS, opts.normOptions || {});
    const entries = buildEntriesFromRows(rawRows, detected.headerRowIndex, detected.hasHeader, detected.columns, normOptions);

    return {
      id: opts.id,
      uploadOrder: opts.uploadOrder,
      name: parsed.name || stripExtension(parsed.fileName),
      fileName: parsed.fileName || parsed.name,
      color: opts.color || '#1E7F4B',
      active: true,
      sheetNames: parsed.sheetNames.slice(),
      selectedSheet,
      sheetsMap: parsed.sheetsMap,
      rawRows,
      hasHeader: detected.hasHeader,
      headerRowIndex: detected.headerRowIndex,
      columns: Object.assign({}, detected.columns),
      entries
    };
  }

  function reparseWordbook(wordbook, normOptions) {
    const rows = (wordbook.sheetsMap && wordbook.sheetsMap[wordbook.selectedSheet]) || wordbook.rawRows || [];
    wordbook.rawRows = rows;
    wordbook.entries = buildEntriesFromRows(
      rows,
      wordbook.headerRowIndex,
      wordbook.hasHeader,
      wordbook.columns,
      normOptions
    );
    return wordbook;
  }

  VC.Parser = {
    DEFAULT_NORM_OPTIONS,
    stripExtension,
    normalizeWord,
    parseDelimitedText,
    detectHeaderAndColumns,
    buildEntriesFromRows,
    parseFile,
    createWordbookFromParsed,
    reparseWordbook
  };
})(typeof window !== 'undefined' ? window : globalThis);
