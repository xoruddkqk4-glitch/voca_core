(function (root) {
  'use strict';

  const VC = (root.VocaCore = root.VocaCore || {});

  const WORDBOOK_COLORS = [
    '#114B2C',
    '#1E7F4B',
    '#0D7377',
    '#2B6CB0',
    '#B7791F',
    '#6B46C1',
    '#C05621',
    '#2F855A'
  ];

  // 각 단어장별 의미가 실제 시중 교재처럼 조금씩 다르게 표현되도록 구성
  // [word, pos, unitPrefix, meaningsByBook{wm, nr, eh, ebs}, example]
  const SHARED_4 = [
    ['abandon', 'v.', '01', { wm: '버리다, 포기하다', nr: '단념하다, 내버려두다', eh: '포기하다, 저버리다', ebs: '유기하다, 그만두다' }, 'They had to abandon the sinking ship.'],
    ['abstract', 'adj.', '02', { wm: '추상적인', nr: '관념적인, 추상적 개념의', eh: '추상적인, 막연한', ebs: '추상적인, 요약' }, 'Freedom is an abstract concept.'],
    ['adequate', 'adj.', '03', { wm: '적절한, 충분한', nr: '알맞은, 적당한', eh: '충분한, 적절한', ebs: '타당한, 충족하는' }, 'Make sure you have adequate sleep.'],
    ['advocate', 'v.', '04', { wm: '옹호하다, 지지하다', nr: '주장하다, 변호하다', eh: '지지하다, 옹호자', ebs: '주창하다, 대변하다' }, 'She advocates equal access to education.'],
    ['ambiguous', 'adj.', '05', { wm: '모호한, 애매한', nr: '분명치 않은, 두 뜻의', eh: '애매모호한', ebs: '모호한, 불명확한' }, 'His reply was deliberately ambiguous.'],
    ['anticipate', 'v.', '06', { wm: '예상하다, 기대하다', nr: '예측하다, 내다보다', eh: '기대하다, 앞서 생각하다', ebs: '전망하다, 예기하다' }, 'We anticipate a rise in demand.'],
    ['apparent', 'adj.', '07', { wm: '분명한, 명백한', nr: '겉보기의, 뚜렷한', eh: '명백한, 외관상의', ebs: '분명한, 역력한' }, 'The error became apparent immediately.'],
    ['arbitrary', 'adj.', '08', { wm: '임의적인, 제멋대로의', nr: '자의적인, 독단적인', eh: '임의의, 근거 없는', ebs: '자의적인, 변덕스러운' }, 'The selection seemed completely arbitrary.'],
    ['attribute', 'v.', '09', { wm: '탓으로 돌리다, 귀속시키다', nr: '덕분으로 여기다, 속성', eh: '~의 탓으로 돌리다', ebs: '기인하다고 보다, 자질' }, 'He attributed his success to persistence.'],
    ['coherent', 'adj.', '10', { wm: '일관성 있는, 조리 있는', nr: '논리 정연한, 결합한', eh: '일관된, 명확한', ebs: '짜임새 있는, 통일된' }, 'She presented a coherent argument.'],
    ['comprehensive', 'adj.', '11', { wm: '포괄적인, 종합적인', nr: '광범위한, 전면적인', eh: '종합적인, 이해력 있는', ebs: '망라하는, 포괄적인' }, 'We need a comprehensive review of the data.'],
    ['contradict', 'v.', '12', { wm: '모순되다, 반박하다', nr: '부정하다, 어긋나다', eh: '반박하다, 상충하다', ebs: '모순되다, 반대되다' }, 'The new evidence contradicts the old theory.'],
    ['crucial', 'adj.', '13', { wm: '결정적인, 중대한', nr: '중요한, 핵심적인', eh: '결정적인, 중차대한', ebs: '필수적인, 중대한' }, 'Timing is crucial for this experiment.'],
    ['diminish', 'v.', '14', { wm: '줄어들다, 감소하다', nr: '약화시키다, 축소하다', eh: '줄이다, 깎아내리다', ebs: '감소시키다, 사그라들다' }, 'His influence began to diminish over time.'],
    ['elaborate', 'adj.', '15', { wm: '정교한, 공들인', nr: '상세한, 복잡하게 짠', eh: '정교한, 자세히 설명하다', ebs: '세밀한, 부연하다' }, 'They designed an elaborate security system.'],
    ['fundamental', 'adj.', '16', { wm: '근본적인, 기본적인', nr: '기초의, 본질적인', eh: '근본적인, 필수적인', ebs: '원초적인, 핵심적인' }, 'Trust is fundamental to teamwork.'],
    ['inevitable', 'adj.', '17', { wm: '피할 수 없는, 불가피한', nr: '필연적인, 어쩔 수 없는', eh: '불가피한, 당연한', ebs: '피치 못할, 필연적' }, 'Change is an inevitable part of growth.'],
    ['sustain', 'v.', '18', { wm: '유지하다, 지속하다', nr: '지탱하다, 견디다', eh: '지속시키다, 부양하다', ebs: '유지하다, 입다(피해)' }, 'The soil can no longer sustain these crops.']
  ];

  // 3권 공통 (조합 다양화)
  const SHARED_3 = [
    { word: 'accommodate', pos: 'v.', books: { wm: '수용하다, 숙박시키다', nr: '적응시키다, 편의를 제공하다', ebs: '받아들이다, 부응하다' }, example: 'The hall can accommodate 500 guests.' },
    { word: 'adjacent', pos: 'adj.', books: { wm: '인접한, 가까운', nr: '이웃한, 붙어 있는', eh: '인접한, 부근의' }, example: 'Our office is adjacent to the station.' },
    { word: 'allocate', pos: 'v.', books: { wm: '할당하다, 배분하다', eh: '배정하다, 나누어 주다', ebs: '배분하다, 책정하다' }, example: 'We must allocate resources efficiently.' },
    { word: 'assert', pos: 'v.', books: { nr: '단언하다, 주장하다', eh: '확언하다, 행사하다', ebs: '주장하다, 내세우다' }, example: 'He continued to assert his innocence.' },
    { word: 'cease', pos: 'v.', books: { wm: '중단하다, 그치다', nr: '멈추다, 끝내다', eh: '그만두다, 중지하다' }, example: 'Noise should cease after midnight.' },
    { word: 'compensate', pos: 'v.', books: { wm: '보상하다, 보충하다', nr: '만회하다, 상쇄하다', ebs: '배상하다, 벌충하다' }, example: 'Nothing can compensate for lost time.' },
    { word: 'compel', pos: 'v.', books: { wm: '강요하다, 억지로 시키다', eh: '강제하다, 부득이 ~하게 하다', ebs: '촉구하다, 강요하다' }, example: 'Heavy rain compelled us to cancel the trip.' },
    { word: 'conform', pos: 'v.', books: { nr: '따르다, 순응하다', eh: '일치하다, 준수하다', ebs: '순응하다, 맞추다' }, example: 'All products must conform to safety rules.' },
    { word: 'deduce', pos: 'v.', books: { wm: '추론하다, 연역하다', nr: '이끌어 내다, 추측하다', eh: '추론하다, 도출하다' }, example: 'From the clues, we deduced the truth.' },
    { word: 'deteriorate', pos: 'v.', books: { wm: '악화되다, 저하되다', eh: '나빠지다, 쇠퇴하다', ebs: '악화시키다, 떨어지다' }, example: 'Air quality began to deteriorate rapidly.' },
    { word: 'explicit', pos: 'adj.', books: { wm: '명백한, 분명한', nr: '노골적인, 명시적인', ebs: '명확한, 뚜렷한' }, example: 'She gave explicit instructions to the team.' },
    { word: 'fluctuate', pos: 'v.', books: { nr: '변동하다, 오르내리다', eh: '요동치다, 변하다', ebs: '등락하다, 흔들리다' }, example: 'Oil prices fluctuate every week.' },
    { word: 'incorporate', pos: 'v.', books: { wm: '포함하다, 통합하다', nr: '결합하다, 편입시키다', ebs: '반영하다, 합병하다' }, example: 'The plan incorporates user feedback.' },
    { word: 'preliminary', pos: 'adj.', books: { wm: '예비의, 사전의', eh: '임시의, 준비 단계의', ebs: '예비적인, 서론의' }, example: 'Preliminary results look very promising.' }
  ];

  // 2권 공통 (쌍별 다양화)
  const SHARED_2 = [
    { word: 'benevolent', pos: 'adj.', books: { wm: '자비로운, 인정 많은', nr: '친절한, 자애로운' }, example: 'A benevolent donor funded the library.' },
    { word: 'compile', pos: 'v.', books: { wm: '편집하다, 엮다', eh: '수집하다, 작성하다' }, example: 'She compiled a list of key terms.' },
    { word: 'constrain', pos: 'v.', books: { wm: '제약하다, 억제하다', ebs: '제한하다, 강요하다' }, example: 'Budget cuts constrained our research.' },
    { word: 'credible', pos: 'adj.', books: { nr: '신뢰할 수 있는', eh: '믿을 만한, 신빙성 있는' }, example: 'They provided a credible explanation.' },
    { word: 'deprive', pos: 'v.', books: { nr: '빼앗다, 박탈하다', ebs: '박탈하다, 결핍시키다' }, example: 'Lack of light deprives plants of energy.' },
    { word: 'discrepancy', pos: 'n.', books: { eh: '불일치, 차이', ebs: '어긋남, 모순' }, example: 'There is a discrepancy in the report.' },
    { word: 'emulate', pos: 'v.', books: { wm: '모방하다, 따라 하다', eh: '본받다, 겨루다' }, example: 'Young athletes emulate their mentors.' },
    { word: 'feasible', pos: 'adj.', books: { wm: '실현 가능한', ebs: '타당한, 실행 가능한' }, example: 'Is the proposal financially feasible?' },
    { word: 'hinder', pos: 'v.', books: { nr: '방해하다, 저해하다', wm: '막다, 지장을 주다' }, example: 'Heavy traffic hindered our arrival.' },
    { word: 'imminent', pos: 'adj.', books: { nr: '임박한, 곧 닥칠', ebs: '절박한, 눈앞의' }, example: 'The storm warning means danger is imminent.' },
    { word: 'justify', pos: 'v.', books: { eh: '정당화하다, 옳음을 증명하다', wm: '변호하다, 타당화하다' }, example: 'Nothing can justify such behavior.' },
    { word: 'mitigate', pos: 'v.', books: { eh: '완화하다, 경감하다', ebs: '줄이다, 누그러뜨리다' }, example: 'Trees help mitigate urban heat.' },
    { word: 'offset', pos: 'v.', books: { wm: '상쇄하다, 벌충하다', nr: '만회하다, 차감하다' }, example: 'Lower fuel costs offset higher wages.' },
    { word: 'pragmatic', pos: 'adj.', books: { nr: '실용적인, 현실적인', eh: '실제적인, 실무 중심의' }, example: 'We took a pragmatic approach to the issue.' },
    { word: 'redundant', pos: 'adj.', books: { eh: '불필요한, 장황한', ebs: '여분의, 중복된' }, example: 'Remove any redundant sentences.' },
    { word: 'vigorous', pos: 'adj.', books: { wm: '활발한, 격렬한', nr: '왕성한, 힘찬' }, example: 'Vigorous debate led to better ideas.' }
  ];

  // 각 단어장 단독 어휘 (1권)
  const UNIQUE_BY_BOOK = {
    wm: [
      ['abrupt', 'adj.', '갑작스러운, 퉁명스러운', 'The meeting came to an abrupt end.'],
      ['affluent', 'adj.', '부유한, 풍족한', 'They live in an affluent neighborhood.'],
      ['cautious', 'adj.', '조심스러운, 신중한', 'Be cautious when crossing the street.'],
      ['decisive', 'adj.', '결정적인, 단호한', 'She played a decisive role in the win.'],
      ['durable', 'adj.', '내구성이 있는, 튼튼한', 'Choose durable materials for hiking gear.'],
      ['exempt', 'adj.', '면제된', 'Students are exempt from this fee.'],
      ['fragile', 'adj.', '깨지기 쉬운, 취약한', 'Handle the fragile package with care.'],
      ['hostile', 'adj.', '적대적인', 'The crowd gave a hostile reaction.'],
      ['lenient', 'adj.', '관대한, 너그러운', 'The judge was lenient with first offenders.'],
      ['obsolete', 'adj.', '구식의, 쓸모없게 된', 'Floppy disks are now obsolete.'],
      ['prolific', 'adj.', '다작하는, 풍부한', 'He was a prolific novelist.'],
      ['trivial', 'adj.', '사소한, 하찮은', 'Do not argue over trivial matters.']
    ],
    nr: [
      ['aggregate', 'adj.', '총합의, 집합적인', 'The aggregate demand rose steadily.'],
      ['bilateral', 'adj.', '양자간의, 쌍방의', 'They signed a bilateral trade agreement.'],
      ['chronic', 'adj.', '만성적인, 고질적인', 'He suffers from chronic back pain.'],
      ['dormant', 'adj.', '휴면 상태의, 잠재된', 'The volcano has remained dormant for years.'],
      ['empirical', 'adj.', '경험적인, 실증적인', 'The claim lacks empirical evidence.'],
      ['fossil', 'n.', '화석', 'Researchers discovered a rare fossil.'],
      ['gregarious', 'adj.', '사교적인, 군거하는', 'She is warm and gregarious by nature.'],
      ['homogeneous', 'adj.', '동질적인, 균일한', 'The group is not culturally homogeneous.'],
      ['indigenous', 'adj.', '토착의, 원산의', 'Protect indigenous plant species.'],
      ['lucid', 'adj.', '명쾌한, 명료한', 'He gave a lucid summary of the law.'],
      ['nostalgia', 'n.', '향수, 그리움', 'The song filled him with nostalgia.'],
      ['reconcile', 'v.', '화해시키다, 조화시키다', 'They tried to reconcile their differences.']
    ],
    eh: [
      ['candid', 'adj.', '솔직한, 숨김없는', 'I appreciate your candid feedback.'],
      ['diligent', 'adj.', '근면한, 성실한', 'She is a diligent and focused student.'],
      ['eloquent', 'adj.', '웅변적인, 설득력 있는', 'He delivered an eloquent speech.'],
      ['futile', 'adj.', '헛된, 무익한', 'Further delay proved futile.'],
      ['impartial', 'adj.', '공정한, 편견 없는', 'A referee must remain impartial.'],
      ['jeopardy', 'n.', '위험, 위기', 'Thousands of jobs are in jeopardy.'],
      ['magnify', 'v.', '확대하다, 과장하다', 'The lens magnifies tiny details.'],
      ['plausible', 'adj.', '그럴듯한, 타당한', 'That sounds like a plausible theory.'],
      ['resilient', 'adj.', '회복력 있는, 탄력 있는', 'Children are remarkably resilient.'],
      ['scarce', 'adj.', '부족한, 드문', 'Fresh water is scarce in the desert.'],
      ['tenacious', 'adj.', '끈질긴, 집요한', 'She has a tenacious work ethic.'],
      ['versatile', 'adj.', '다재다능한, 다용도의', 'Bamboo is a versatile resource.']
    ],
    ebs: [
      ['anecdote', 'n.', '일화, 에피소드', 'He opened with a humorous anecdote.'],
      ['benchmark', 'n.', '기준점, 척도', 'This test serves as a global benchmark.'],
      ['catalyst', 'n.', '촉매, 기폭제', 'Innovation acted as a catalyst for growth.'],
      ['demographic', 'adj.', '인구통계학적인', 'Demographic shifts reshape the economy.'],
      ['ecosystem', 'n.', '생태계', 'Coral reefs support a rich ecosystem.'],
      ['finite', 'adj.', '유한한, 한정된', 'Fossil fuels are a finite resource.'],
      ['incentive', 'n.', '장려책, 유인', 'Tax breaks create an incentive to invest.'],
      ['milestone', 'n.', '이정표, 획기적 사건', 'The launch was a major milestone.'],
      ['paradigm', 'n.', '패러다임, 사고의 틀', 'Digital tools created a new paradigm.'],
      ['simulate', 'v.', '모의 실험하다, 흉내 내다', 'The software simulates traffic flow.'],
      ['threshold', 'n.', '문턱, 임계점', 'Noise crossed the comfort threshold.'],
      ['volatile', 'adj.', '변동성이 큰, 휘발성의', 'Tech stocks can be highly volatile.']
    ]
  };

  function getSampleWordbooks() {
    const books = [
      { key: 'wm', name: '워드마스터 수능2000', fileName: '워드마스터 수능2000.xlsx', unitPrefix: 'Day ' },
      { key: 'nr', name: '능률보카 어원편', fileName: '능률보카 어원편.xlsx', unitPrefix: 'Unit ' },
      { key: 'eh', name: '어휘끝 5.0', fileName: '어휘끝 5.0.xlsx', unitPrefix: 'Ch. ' },
      { key: 'ebs', name: 'EBS 수능특강', fileName: 'EBS 수능특강.xlsx', unitPrefix: 'Part ' }
    ];

    return books.map((book) => {
      const rows = [['영단어', '뜻', '품사', '단원', '예문']];
      let unitIdx = 1;

      const formatUnit = (i) => {
        const num = String(((i - 1) % 30) + 1).padStart(2, '0');
        return book.unitPrefix + num;
      };

      SHARED_4.forEach(([word, pos, , meanings, example]) => {
        rows.push([word, meanings[book.key], pos, formatUnit(unitIdx++), example]);
      });

      SHARED_3.forEach((item) => {
        if (item.books[book.key]) {
          rows.push([item.word, item.books[book.key], item.pos, formatUnit(unitIdx++), item.example]);
        }
      });

      SHARED_2.forEach((item) => {
        if (item.books[book.key]) {
          rows.push([item.word, item.books[book.key], item.pos, formatUnit(unitIdx++), item.example]);
        }
      });

      UNIQUE_BY_BOOK[book.key].forEach(([word, pos, meaning, example]) => {
        rows.push([word, meaning, pos, formatUnit(unitIdx++), example]);
      });

      return {
        name: book.name,
        fileName: book.fileName,
        sheetNames: ['Sheet1'],
        selectedSheet: 'Sheet1',
        sheetsMap: { Sheet1: rows }
      };
    });
  }

  VC.SampleData = {
    WORDBOOK_COLORS,
    getSampleWordbooks
  };
})(typeof window !== 'undefined' ? window : globalThis);
