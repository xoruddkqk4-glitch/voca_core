(function (root) {
  'use strict';

  const VC = (root.VocaCore = root.VocaCore || {});

  const POS_ORDER = ['명사', '동사', '형용사', '부사', '전치사', '접속사', '대명사', '감탄사'];

  const POS_SOURCE_PRIORITY = {
    column: 5,
    'meaning-tag': 4,
    dict: 3,
    'ko-heuristic': 2,
    'en-suffix': 1,
    none: 0
  };

  const POS_SOURCE_LABELS = {
    column: '원본 품사 열',
    'meaning-tag': '뜻 내 태그 추출',
    dict: '내장 영단어 사전',
    'ko-heuristic': '한국어 뜻 어미 추론',
    'en-suffix': '영어 접미사 추론',
    none: '미확인'
  };

  const TOKEN_TO_KOREAN = {
    n: '명사',
    noun: '명사',
    nouns: '명사',
    cn: '명사',
    un: '명사',
    c: '명사',
    u: '명사',
    명: '명사',
    명사: '명사',
    가산: '명사',
    불가산: '명사',
    가산명사: '명사',
    불가산명사: '명사',
    복수: '명사',
    v: '동사',
    vi: '동사',
    vt: '동사',
    verb: '동사',
    verbs: '동사',
    aux: '동사',
    동: '동사',
    동사: '동사',
    자: '동사',
    타: '동사',
    자동사: '동사',
    타동사: '동사',
    조동사: '동사',
    a: '형용사',
    adj: '형용사',
    adjective: '형용사',
    형: '형용사',
    형용사: '형용사',
    ad: '부사',
    adv: '부사',
    adverb: '부사',
    부: '부사',
    부사: '부사',
    prep: '전치사',
    preposition: '전치사',
    전: '전치사',
    전치사: '전치사',
    conj: '접속사',
    conjunction: '접속사',
    접: '접속사',
    접속사: '접속사',
    pron: '대명사',
    pronoun: '대명사',
    대: '대명사',
    대명사: '대명사',
    int: '감탄사',
    interj: '감탄사',
    interjection: '감탄사',
    감: '감탄사',
    감탄사: '감탄사'
  };

  // 수능·내신·토익·시중 대표 단어장 고빈도 어휘 및 기능어 내장 사전 (오프라인 압축 버킷)
  const RAW_DICT_BUCKETS = {
    '명사': `
      ability absence abuse academy accent access accident account accuracy achievement acid action activity actor
      addition address administration adult advantage adventure advice affair affection age agency agenda agent agreement
      agriculture aid aim air aircraft alarm album alcohol alliance alternative ambition amount analysis ancestor anecdote
      angle animal ankle anniversary announcement answer anxiety apartment apology appeal appearance appetite application appointment
      approval architecture area argument arm army arrangement arrival arrow article artist aspect assault assembly assessment
      asset assignment assistance association assumption atmosphere atom attack attempt attention attitude audience author authority
      availability average award awareness baby back background bag balance ban band bank barrier base basis battery
      battle beach bean bear beard beauty bed behavior belief bell belt bench benchmark benefit bias bicycle bid bill
      billion bird birth bit blade blame blanket blast block blood bloom board boat body bomb bond bone bonus book boot
      border boss bottle bottom boundary bowl brain branch brand bread breadth breath breeze brick bridge brief budget
      bug building bulb bullet burden bureau burst bus bush business button buyer cabin cable cage cake calculation calendar
      calf calm camera camp campaign campus canal cancer candidate candle canvas cap capability capacity capital caption
      car carbon card care career cargo carpet carriage carrier case cash cast castle cat catalog catalyst category
      cattle cause caution ceiling celebration cell center century ceremony chain chair challenge chamber champion chance
      channel chaos chapter character characteristic charity chart chase chat check cheek cheese chef chemical chemistry
      chest chicken chief child childhood chin chip choice choir church circle circuit circumstance citizen city civilization
      claim class classic clause clay clerk client cliff climate clinic clock cloth clothes cloud club clue coach coal
      coast coat code coffee coin coincidence collar colleague collection college collision colony color column combination
      comedy comfort command comment commerce commission commitment committee commodity communication community companion
      company comparison compass compassion compensation competition competitor complaint complement complexity component
      composition compromise computer concentration concept concern concert conclusion concrete condition conduct conference
      confidence conflict confusion congress connection conscience consensus consequence conservation consideration consistency
      constraint construction consultant consumer contact container content contest context continent contract contrast
      contribution controversy convenience convention conversation conversion conviction cookie cooperation coordinate
      copper copy core corn corner corporation corpse correction correspondence cost cotton council counsel count counter
      country county couple courage course court cousin cover cow crack craft crash cream creation creator creature credit
      crew crime criminal crisis criterion critic criticism crop cross crowd crown cruelty culture cup cure curiosity
      currency current curriculum curve custom customer cycle dad damage dance danger darkness data database date daughter
      dawn day deal dealer death debate debt decade decay decision deck declaration decline decoration decrease defeat defect
      defense deficit definition degree delay delegate delight delivery demand democracy democrat demonstration department
      departure dependence deposit depression depth deputy description desert design desire desk despair destination destiny
      destruction detail detection detective determination device devil devotion diagram dialect dialogue diamond diary
      dictator dictionary diet difference difficulty dignity dilemma dimension dining dinner direction director directory
      dirt disability disadvantage disaster discipline discount discourse discovery discrepancy discrimination disease
      dish disk disorder display dispute distance distinction distribution district diversity division divorce doctor
      document dog dollar domain donation donor door dose dot doubt draft dragon drama drawer dream dress drift drill
      drink drive driver drop drought drug drum duck duration dust duty eagle ear earth earthquake ease east echo ecology
      economics economy ecosystem edge edition editor education effect efficiency effort egg elbow election electricity
      element elephant emotion emphasis empire employee employer employment enclosure encouragement end enemy energy
      engine engineer engineering enhancement enterprise entertainment enthusiasm entity entrance entrepreneur entry envelope
      environment episode equal equation equipment era error escape essay essence estate estimate ethic evaluation event
      evidence evil evolution exam examination example excellence exception excess exchange excitement excuse executive
      exercise exhibition exile existence exit expansion expectation expedition expenditure expense experience experiment
      expert expertise explanation exploration explosion export exposure expression extension extent eye eyebrow fabric
      face facility fact factor factory faculty failure fairness faith fall fame family famine fan fantasy fare farm farmer
      fashion fate fault favor fear feast feather feature fee feedback feeling fellow female fence festival fever fiber
      fiction field figure file film filter finance finding finger fire firm fish fist fitness flag flame flash flavor
      flesh flight flock flood floor flour flow flower flu fluid focus fog fold folk follower food fool foot football
      force forecast forehead forest fork form format formation formula fortune forum fossil foundation founder fox
      fraction frame framework fraud freedom frequency friend friendship frog front frost fruit frustration fuel fun
      function fund funeral fur furniture fury future gain gallery game gap garage garbage garden garlic gas gate gathering
      gear gem gender gene generation generosity genius genre gentleman geography geology gesture ghost giant gift giraffe
      girl glance glass globe glory glove glue goal goat god gold golf goods governance government governor grace grade
      grain grammar grand grant grape graph grass gratitude grave gravity grease greed greenhouse grief grip grocery
      ground group growth guarantee guard guardian guess guest guidance guide guideline guilt guitar gulf gun guy habit
      habitat hair half hall hallway hammer hand handful handle harbor hard hardware harm harmony harvest hat hate hazard
      head headache headline headquarters health heap heart heat heaven heel height heir helicopter hell hello helmet help
      hemisphere hen herb herd heritage hero hesitation hide hierarchy highlight highway hill hint hip historian history
      hobby hole holiday home homeland homework honesty honey honor hook hope horizon horn horror horse hospital host
      hostage hostility hotel hour house household housing hub human humanity humor hunger hunt hunter hurricane hurry
      husband hut hypothesis ice icon idea ideal identity ideology ignorance illusion illustration image imagination
      imitation immigrant immigration impact implication import importance impression improvement impulse incentive incident
      income increase index indication indicator individual industry infant infection inflation influence info information
      ingredient inhabitant inheritance initiative injection injury ink inland inn innocence innovation input inquiry insect
      insight inspection inspector inspiration instance instinct institute institution instruction instructor instrument
      insult insurance intake integrity intellect intelligence intensity intent intention interaction interest interference
      interior internet interpretation interval intervention interview intimacy introduction intuition invasion invention
      inventory investigation investigator investment investor invitation iron irony island isolation issue item ivory jacket
      jail jam jar jaw jealousy jeans jelly jeopardy jet jewel jewelry job joint joke journal journalism journalist journey
      joy judge judgment juice jump junction jungle junior jury justice justification kangaroo keeper kernel kettle key
      keyboard kick kid kidney kin kind king kingdom kiss kit kitchen kite knee knife knight knot knowledge lab label labor
      laboratory lace lack ladder lady lake lamb lamp land landlord landmark landscape lane language lap laptop laser last
      laugh laughter launch laundry law lawn lawsuit lawyer layer layout lead leader leadership leaf league leak leap
      learning leather leave lecture leg legacy legend legislation leisure lemon length lens leopard lesson letter level
      liar liberty library license lid lie life lifestyle lift light lightning limb limit limitation line linen link lion
      lip liquid list listener literature liver load loan lobby local location lock lodge log logic loneliness loop lord
      loss lot lottery lounge love lover loyalty luck luggage lump lunch lung luxury machine machinery madam magazine magic
      magnet maid mail mailbox main maintenance majority maker makeup male mall mammal man management manager manner
      manufacturer manufacturing manuscript map marathon marble march margin marine mark market marketing marriage mask
      mass master masterpiece mat match mate material math mathematics matter maturity maximum mayor meadow meal meaning
      means measure measurement meat mechanic mechanism medal media medicine medium meeting melody member membership
      membrane memo memory menace menu merchant mercy merit mess message messenger metal metaphor method microscope
      middle midnight might migration mile milestone military milk mill millimeter million mind mine mineral minimum
      minister ministry minor minority miracle mirror misery missile mission mist mistake mixture mob mobility mode model
      modification moisture molecule mom moment momentum monarch money monitor monkey monster month monument mood moon
      moral morality morning mortgage mosquito mother motion motive motor mount mountain mouse mouth movement movie mud
      multiple multitude muscle museum mushroom music musician mustard mystery myth nail name nap napkin narration nation
      nationality native nature navy neck necessity needle negative neglect negotiation neighbor neighborhood nephew nerve
      nest net network newsletter newspaper nickname niece night nightmare nitrogen nobility node noise nomination nonsense
      noon norm north nose nostalgia notch note notebook nothing notice notion novel novelist novelty noun nuclear number
      nurse nursery nut nutrition oak oasis oath obedience obesity object objection objective obligation observation observer
      obstacle occasion occupation ocean odor offense offer office officer official offspring oil ointment olive omission
      onion onset opening opera operation operator opinion opponent opportunity opposition optimism option orbit orchard
      orchestra order organ organism organization origin ornament orphan outcome outline outlook output outrage outside
      oval oven overview owner ownership oxygen pace pack package packet pad page pain paint painter painting pair palace
      palm pan panel panic pants paper parade paradigm paradox paragraph parallel parcel parent park parliament part
      participant participation particle partner partnership party passage passenger passion passport password past paste
      pasture pat patch path patience patient patrol pattern pause pavement paw pay payment pea peace peak peanut pearl
      peasant pebble pedal pedestrian peek peer pen penalty pencil penguin penny pension people pepper percent percentage
      perception perfection performance perfume peril period permission permit persistence person personality perspective
      persuasion pessimism pest pet petal petition phase phenomenon philosopher philosophy phone photo photograph photographer
      phrase physician physics piano pick picnic picture pie piece pier pig pigeon pile pill pillar pillow pilot pin
      pioneer pipe pirate pit pitch pity pizza place plague plain plan planet plank plant plastic plate platform player
      plea pleasure pledge plenty plot plow plug plumber plunge pocket poem poet poetry point poison polar pole police
      policy polish politeness politician politics poll pollution pond pool pope popularity population porch pork port
      portion portrait position possession possibility post postage poster pot potato potential pottery poultry pound
      poverty powder power practice praise pray prayer precaution precedent predecessor prediction preference prefix
      prejudice premise premium preparation presence presentation preservation president press pressure prestige presumption
      pretense prevalence prevention prey price pride priest primary prime prince princess principal principle print printer
      priority prison prisoner privacy privilege prize probability problem procedure process procession producer product
      production profession professional professor profile profit program progress prohibition project promise promotion
      prompt proof propaganda property prophecy prophet proportion proposal prospect prosperity protection protein protest
      protocol proverb province provision provocation proximity psychology pub public publication publicity publisher
      pudding puff pulse pump pumpkin punch punishment pupil puppy purchase purity purpose purse pursuit puzzle pyramid
      qualification quality quantity quarrel quarter queen quest question queue quick quiet quilt quit quiz quota
      quotation quote rabbit race rack radar radiation radical radio radius rage raid rail railroad rain rainbow range
      rank ransom rap rape rat rate ratio rationale ray razor reach reaction reader reading reality realm rear reason
      receipt receiver reception recess recipe recipient recognition recommendation record recovery recreation recruit
      rectangle reduction reference referendum reflection reform refrigerator refuge refugee refusal regard regime region
      register registration regret regulation rehearsal reign reinforcement rejection relation relationship relative
      relaxation release relevance reliability relief religion remark remedy reminder removal rent repair repeat repetition
      replacement reply report reporter representation representative republic reputation request requirement rescue research
      researcher resemblance reservation reserve reservoir residence resident resignation resistance resolution resort
      resource respect respondent response responsibility rest restaurant restoration restraint restriction result retail
      retention retirement retreat return reunion revenge revenue reverse review revision revival revolution reward rhythm
      rib ribbon rice riddle ridge rifle right rim ring riot rise risk rival river road roar robbery robot rock rocket
      rod role roll romance roof room root rope rose rot rotation route routine row rubber rubbish ruby ruin rule ruler
      rumor run runner rush rust sack sacrifice saddle sadness safe safety sail sailor salad salary sale salmon salt
      salute salvation sample sand sandwich satellite satisfaction sauce sausage savings saw scale scandal scar scare scarf
      scenario scene scenery scent schedule scheme scholar scholarship school science scientist scissors scope score scorn
      scout scrap scratch scream screen script sculpture sea seal search season seat seaweed secret secretary section sector
      security seed seeker segment selection self selfishness semester semicircle senate senator sensation sense sensibility
      sensitivity sentence sentiment separation sequence series sermon servant service session set setting settlement
      settler sewage shade shadow shaft shake shame shape share shark sharp shatter shave shawl shed sheep sheet shelf
      shell shelter shepherd shield shift shine ship shirt shock shoe shop shore short shortcut shortage shot shoulder
      shout shovel show shower shrimp shrink shrine shrub shrug shuffle shutter sibling side sidewalk siege sigh sight
      sign signal signature significance silence silicon silk similarity simplicity sin sincerity singer sink sir sister
      site situation size skate skeleton sketch ski skill skin skirt skull sky slang slap slate slaughter slave slavery
      sled sleep sleeve slice slide slight slime slip slipper slope slot slum slump smell smile smoke smooth snack snail
      snake snap snare snatch sneak sneeze sniff snow soak soap sob soccer society sock socket soda sodium sofa software
      soil soldier sole solicitor solidarity solitude solo solution solvent son song sorrow soul sound soup source south
      souvenir space spaceship spade span spark sparrow speak speaker spear specialist specialization species specimen
      spectacle spectator spectrum speculation speech speed spell sphere spice spider spike spill spin spine spiral spirit
      spite splash split spoil spokesperson sponge sponsor spoon sport spot spouse spray spread spring sprint sprout spy
      squad square squeeze squirrel stab stability stadium staff stage stain stair stake stall stamp stance standard
      staple star stare start state statement statesman station statistic status statute stay steak steal steam steel
      steep steer stem step stereo stereotype stew stick sticker stiffness stigma still stimulation stimulus sting stir
      stitch stock stocking stomach stone stool stop storage store storm story stove strain strand stranger strap strategy
      straw strawberry stream street strength stress stretch stride strike string strip stripe stroke stroll structure
      struggle stubborn student studio study stuff stump stupidity style subject submarine submission subscription substance
      substitute suburb subway success succession successor suffering sugar suggestion suit suitcase suite sum summary
      summer summit sun sunlight sunrise sunset sunshine super supermarket superstition supervision supervisor supper
      supplement supply support supporter surface surgeon surgery surplus surprise surrender surroundings survey survival
      survivor suspect suspicion swamp swan swap swarm sway swear sweat sweater sweep sweet swell swift swim swing switch
      sword syllable symbol symmetry sympathy symptom syndrome synonym synthesis system table tablet tackle tact tactic
      tag tail tailor tale talent talk tall tan tank tap tape target task taste tax taxi tea teacher teaching team teamwork
      tear tease tech technique technology teenager telegram telephone telescope television temper temperature temple
      temptation tenant tendency tennis tension tent term terminal termination terrace terrain terror terrorism terrorist
      test testimony text textbook texture thank theater theft theme theory therapy thesis thief thigh thing thinker
      thinking thirst thorn thought thread threat threshold thrill throat throne thumb thunder ticket tide tie tiger tight
      tile timber time timeline timer timetable tin tip tire tissue title toast tobacco toe tolerance toll tomb tomorrow
      ton tone tongue tonic tool tooth topic torch torment tornado tortoise toss total touch tour tourism tourist tournament
      towel tower town toy trace track tractor trade tradition traffic tragedy trail train trainer training trait traitor
      transaction transcript transfer transformation transit transition translation transmission transport transportation
      trap trash travel tray treasure treasury treatment treaty tree trek trend trial triangle tribe tribute trick trigger
      trillion trim trip triumph troop trophy trouble truck trumpet trunk trust truth tub tube tuition tulip tumble tumor
      tuna tune tunnel turbine turkey turmoil turn turnip turtle tutor twilight twin twist type typewriter tyrant ulcer
      umbrella umpire uncle underground understanding undertaking underwear unemployment union unit unity universe
      university unrest update upgrade upkeep uprising uproar upset urban urge urgency urine usage user utility utmost
      vacation vacuum valley value van vandalism vanity vapor variable variation variety vase vat vault vegetable vegetation
      vehicle veil vein velvet vendor vengeance venture venue verb verdict verge verse version vessel vest veteran veto
      viaduct vibration vice victim victory video view viewer viewpoint vigor villa village villain vine vinegar vineyard
      violation violence violin virgin virtue virus visa visibility vision visit visitor visual vitality vitamin vocabulary
      vocation voice void volcano volleyball volt volume volunteer vote voter vow vowel voyage wad wager wages wagon waist
      waiter waitress wake walk walker wall wallet walnut wand wanderer war ward wardrobe warehouse warfare warmth warning
      warranty warrior warship wash waste watch water waterfall wave wax way weakness wealth weapon wear weather web
      wedding wedge weed week weekend weight welcome welfare well west whale wheat wheel wheelchair whip whisper whistle
      whole widow width wife wilderness wildlife will willow win wind window wine wing wink winner winter wire wisdom wish
      wit witch withdrawal witness wizard wolf woman wonder wood wool word work worker workforce workload workout workshop
      world worm worry worship worth wound wrap wrath wreck wrench wrinkle wrist writer writing yacht yard yawn year yeast
      yell yellow yield yogurt youth zeal zebra zero zone zoo
    `,
    '동사': `
      abandon abolish absorb abuse accelerate accept access accommodate accompany accomplish accord account accumulate accuse
      achieve acknowledge acquire act activate adapt add address adhere adjust administer admire admit adopt adore advance
      advertise advise advocate affect afford age agree aid aim alarm alert align allocate allow alter amaze amend amuse
      analyze announce annoy answer anticipate apologize appeal appear applaud apply appoint appreciate approach approve
      argue arise arm arrange arrest arrive ascend ask aspire assemble assert assess assign assist associate assume assure
      astonish attach attack attain attempt attend attract attribute audit authorize avoid await awake awaken award back
      bake balance ban bang bark base bathe battle bear beat become beg begin behave believe belong bend benefit bet betray
      beware bid bind bite blame blast bleed blend bless blink block bloom blow blush boast boil bomb bond book boom boost
      border bore borrow bother bounce bow box brace brag brake branch brave break breathe breed brew bribe bridge brighten
      bring broadcast broaden bruise brush bubble budge budget build bulge bump bundle burn burst bury button buy bypass
      calculate call calm camp campaign cancel capture care career carry carve cast catch categorize cause caution cease
      celebrate cement center certify chain challenge champion change channel characterize charge charm chart chase chat
      cheat check cheer cherish chew chill choke choose chop circle circulate cite claim clap clarify clash classify clean
      clear clench click climb cling clip clone close clothe cloud club cluster clutch coach coast coat code coil coincide
      collapse collect collide colonize color combat combine comfort command commence commend comment commit communicate
      compare compel compensate compete compile complain complement complete complicate comply compose comprehend compress
      comprise compromise compute conceal concede conceive concentrate concern conclude condemn condense condition conduct
      confer confess confide confine confirm conflict conform confront confuse congratulate connect conquer consent
      conserve consider consist console consolidate conspire constitute constrain construct consult consume contact contain
      contaminate contemplate contend content contest continue contract contradict contrast contribute control convene
      converge converse convert convey convict convince cook cool cooperate coordinate cope copy core correct correspond
      corrupt cost cough counsel count counteract counter crack cradle craft cram crash crave crawl create credit creep
      criticize crop cross crouch crowd crown cruise crumble crush cry cultivate cup curb cure curl curse curve cushion
      cut cycle damage damp dampen dance dare darken dart date dazzle deal debate decay deceive decide deck declare decline
      decorate decrease decree dedicate deduce deduct deem deepen defeat defect defend defer define defy degrade delay
      delegate delete deliberate delight deliver demand demolish demonstrate denote denounce deny depart depend depict
      deploy deposit depress deprive derive descend describe desert deserve design designate desire despair despise
      destroy detach detail detect deter deteriorate determine detest devastate develop deviate devise devote dictate die
      differ differentiate dig digest diminish dip direct disable disagree disappear disapprove disarm discard discern
      discharge discipline disclose disconnect discontinue discourage discover discriminate discuss disguise disgust
      dislike dismiss dismount disobey disorder dispatch dispel dispense disperse displace display dispose disprove
      dispute disregard disrupt dissect dissolve dissuade distance distinguish distort distract distribute distrust disturb
      dive diverge divert divide divorce do document dodge dominate donate doom double doubt doze draft drag drain dramatize
      drape draw dread dream drench dress drift drill drink drip drive droop drop drown drum dry duck dump duplicate dust
      dwell dye earn ease eat echo eclipse edge edit educate effect eject elaborate elect elevate eliminate elongate elude
      email embark embarrass embed embellish embrace emerge emigrate emit emphasize employ empower empty emulate enable
      enact enchant enclose encode encompass encounter encourage encroach end endanger endeavor endorse endure enforce
      engage engineer engrave enhance enjoy enlarge enlighten enlist enrich enroll ensure entail enter entertain entice
      entitle entrust envelop envision envy equal equip eradicate erase erect erode erupt escalate escape escort establish
      estimate etch evade evaluate evaporate even evoke evolve exaggerate examine exceed excel exchange excite exclaim
      exclude excuse execute exemplify exempt exercise exert exhale exhaust exhibit exile exist exit expand expect expel
      expend experience experiment expire explain explode exploit explore export expose express extend extinguish extract
      extrapolate eye fabricate face facilitate fade fail faint fake fall falsify falter familiarize fan fancy farm fascinate
      fashion fast fasten favor fear feast feature feed feel fell fence ferry fertilize fetch feud fiddle fidget field fight
      figure file fill film filter finalize finance find fine finger finish fire fish fit fix flag flame flank flap flare
      flash flatter flavor flaw flee flex flick flicker flinch fling flip flirt float flock flog flood floor flop flourish
      flow flower fluctuate flush flutter fly foam focus fold follow fool foot forbid force forecast foresee foreshadow
      forfeit forge forget forgive form formalize formulate forsake fortify forward foster foul found fracture frame
      free freeze frequent frighten frown frustrate fry fulfill fumble fume function fund furnish furrow further fuse fuss
      gain gamble gang gap gasp gather gauge gaze gear generalize generate gesture get giggle gild give glance glare glaze
      gleam glide glimmer glimpse glisten glitter gloat gloom glorify gloss glow glue gnaw go goad gobble gossip gouge
      govern grab grace grade graduate grant grasp grate gratify grave graze grease greet grieve grill grimace grin grind
      grip gripe groan grope ground group grovel grow growl grub grudge grumble grunt guarantee guard guess guide gulp gum
      gush gut guy habit hail halt hammer hamper hand handcuff handle hang happen harass harbor harden harm harmonize
      harness harp harrow harvest hasten hatch hate haul haunt have hawk hazard head heal heap hear heat heave heckle hedge
      heed heighten help herd hesitate hibernate hide hijack hike hinder hinge hint hire hiss hit hitch hoard hobble hoe
      hoist hold hollow holster home hone honor hook hoot hop hope horn horrify horse hose host hound house hover howl
      huddle hug hum humble humiliate humor hunch hunger hunt hurl hurry hurt hurdle hurl hush hustle hypothesize ice identify
      idle idolize ignite ignore ill illuminate illustrate imagine imitate immerse immigrate impair impart impeach impede
      impel implement implicate imply import impose impoverish impress imprint imprison improve improvise impugn inaugurate
      incense incite incline include incorporate increase incriminate incubate incur indent index indicate indict induce
      indulge industrialize infect infer infest infiltrate inflame inflate inflict influence inform infringe infuriate
      infuse ingest inhabit inhale inherit inhibit initial initiate inject injure ink inlay innovate inoculate input inquire
      inscribe insert insinuate insist inspect inspire install instigate instill institute instruct insulate insult insure
      integrate intend intensify interact intercept interchange interdict interest interfere interiorize interject interlace
      interlock intermingle intermix internalize interpret interrogate interrupt intersect intersperse intertwine intervene
      interview intimate intimidate intoxicate intrigue introduce intrude inundate invade invalidate invent inventory invert
      invest investigate invigorate invite invoke involve iron irrigate irritate isolate issue itch itemize jab jack jacket
      jail jam jar jaunt jaywalk jazz jeer jell jeopadize jerk jest jet jettison jewel jibe jig jiggle jilt jingle jinx
      jockey jog joggle join joint joke jolt jostle jot jounce journal journey joust jowl joy jubilate judge juggle juice
      jumble jump junction junket justify jut juxtapose keel keen keep ken kettle key kick kid kidnap kill kiln kindle kink
      kiss kit kite knead knee kneel knell knife knit knock knoll knot know knuckle kowtow label labor lace lacerate lack
      lacquer ladder ladle lag lambast lame lament laminate lamp lance land landscape languish lap lapse lard lark lash lassoo
      last latch lather laud laugh launch launder lave lavish law lay laze leach lead leaf league leak lean leap learn lease
      leash leave lecture leer leg legalize legislate legitimate lend lengthen lessen let letter level lever leverage levy
      libel liberate license lick lie lift light lighten like liken lilt limber lime limit limp line linger link liquefy
      lisp list listen litigate litter live liven load loaf loan loathe lob lobby localize locate lock lodge loft log loiter
      loll long look loom loop loose loosen loot lop lope lord lose lounge louse love lower lubricate lug lull lumber lump
      lunch lunge lurch lure lurk lust luxuriate lynch macerate machinate machine magnetize magnify mail maim main maintain
      major make malinger mangle manicure manifest manipulate mantle manufacture manure map mar maraud march margin marinate
      mark market maroon marry marshal marvel mash mask masquerade mass massacre massage master masticate mat match mate
      materialize matriculate matter mature maul maximize may meander mean measure meddle mediate medicate meditate meet
      meld mellow melt memorialize memorize menace mend mention mentor meow merchandise merge merit mesh mesmerize mess
      metamorphose meter methodize microwave miff migrate mike milk mill mime mimic mince mind mine mingle minimize minister
      minor mint minus minute mire mirror miscarry miscount miscue misdirect misfire misguide misinform misinterpret
      misjudge mislay mislead mismanage mismatch misname misplace misread misrepresent miss misspell misstate mistake
      mistrust misunderstand misuse mitigate mix moan mob mobilize mock model moderate modernize modify modulate moil moisten
      mold molest mollify mollycoddle molt monitor monkey monopolize moo mood moor moot mop mope moralize mortgage mortify
      mosey moss mothball mother motion motivate motor mound mount mourn mouse mouth move mow muck muddle muddy muff muffle
      mug mulch mulct mull multiply mumble mummify munch murder murmur muscle muse mushroom muster mutate mute mutilate
      mutter muzzle mystify nab nag nail name nap narrate narrow nasalize nationalize naturalize nauseate navigate near neat
      neaten necessitate neck needle negate neglect negotiate neigh nest nestle net network neuter neutralize nibble nick
      nickname niggle nip nitpick nod noise nominate noose normalize nose nosh notch note notice notify nourish nudge nuke
      nullify numb number nurse nurture nut nuzzle oar obelisk obey object obligate oblige obliterate obscure observe obsess
      obstruct obtain obtrude obviate occasion occlude occupy occur offend offer officiate offset ogle oil okay okey ok
      omit ooze open operate opine oppose oppress opt optimize orchestrate ordain order organize orient originate ornament
      orphan oscillate ostracize oust out outdo outfit outgrow outlast outlive outnumber outperform outrank outreach outrun
      outsell outshine outsmart outstrip outvote outweigh outwit overact overbalance overbear overburden overcharge overcome
      overdo overdraw overeat overestimate overexpose overfeed overflow overgrow overhang overhear overheat overindulge
      overjoy overlap overlay overload overlook overpay overpower overprice overrate overreach overreact override overrule
      overrun oversee overshadow overshoot oversimplify oversleep overspend overstate overstay overstep overstock overstretch
      overtake overtax overthrow overwork overwhelm oxidize pace pacify pack package pad paddle padlock page pain paint pair
      pal palaver pale pall palm palpate palpitate palter pamper pan pander panel pang panic pant paper par parachute parade
      paralyze paraphrase parasite pardon pare parent parlay parley parody parole parrot parry parse part partake participate
      partition partner party pass paste pasteurize pasture pat patch patent patrol patronize patter pattern pause pave paw
      pawn pay peach peak peal peanut pear peck pedal peddle peek peel peep peer peg pelt pen penalize pencil penetrate
      pepper perceive perch percolate perfect perforate perform perfume peril period perish perk perm permeate permit
      perpetrate perplex persecute persevere persist personalize personify perspire persuade pertain perturb peruse pervade
      pester pet peter petition petrify phase philosophize phone photocopy photograph phrase pick picket pickle picture piddle
      pie piece pierce pig pigeonhole pike pile pilfer pillage pillory pillow pilot pimp pin pinch pine ping pinion pink
      pioneer pip pipe pique pirate pirouette pistol pit pitch pity pivot placard place plague plain plait plan plane plank
      plant plaster plate plateau play plead please pledge plight plod plop plot plow pluck plug plumb plummet plump plunder
      plunge plunk ply poach pocket pockmark pod point poise poison poke polarize pole poleaxe police polish politicize poll
      pollinate pollute pommel ponder pooh pool pop popularize populate pore port portend portion portray pose posit position
      possess post postpone postulate pot potter pouch pounce pound pour pout powder power practice praise prance prank prate
      prattle pray preach precede precipitate preclude predetermine predicate predict predispose predominate preempt preen
      prefabricate preface prefer prefigure prefix prejudge prejudice preload premeditate premier premise prepare preoccupy
      preordain prescribe present preserve preside press pressure presume presuppose pretend prettify prevail prevaricate
      prevent preview prey price prick prickle pride prim prime primp print prioritize prise prison privatize prize probe
      proceed process proclaim procrastinate procreate proctor procumb procure prod produce profane profess proffer profile
      profit program progress prohibit project prolong promenade promise promote prompt promulgate prong pronounce proof
      proofread prop propagate propel prophesy propitiate propose propound proscribe prosecute proselytize prospect prosper
      prostitute prostrate protect protest protrude prove provide provoke prowl prune pry publicize publish pucker puddle puff
      puke pull pullet pulp pulsate pulse pulverize pummel pump punch puncture punish punt pupate purchase purge purify purl
      purloin purr purse pursue purvey push put putrefy putt putter puzzle pyramid quack quad quaff quail quake qualify
      quantify quarantine quarrel quarry quarter quash quaver quell quench query quest question queue quibble quicken quiet
      quieten quill quilt quip quire quirk quit quiver quiz quote rabbet rabbit race rack radiate radicalize radio raffle raft
      rag rage raid rail railroad rain raise rake rally ram ramble ramify ramp rampage ramrod ranch random range rank rankle
      ransack ransom rant rap rape rasp rat rate ratify ratiocinate ration rationalize rattle ravage rave ravel ravin ravish
      raze reach react read ready reaffix reaffirm realign realize ream reap reappear reappraise rear rearrange reason reassemble
      reassert reassess reassure reave rebel rebind reboot rebound rebuff rebuild rebuke rebut recall recant recap recapitulate
      recapture recast recede receive recess recharge reciprocate recite reckon reclaim recline recognize recoil recollect
      recommence recommend recompense reconcile recondition reconfirm reconnect reconsider reconstruct record recount recoup
      recover recreate recriminate recruit rectify recuperate recur recycle red redden redeem redeploy redevelop redirect
      rediscover redistribute redo redouble redound redress reduce reduplicate reecho reef reek reel reelect reenact reengage
      reenter reestablish reexamine refasten refer referee reference refill refine refit reflect refocus reforest reform
      refract refrain refresh refrigerate refuel refund refurbish refuse refute regain regale regard regenerate regiment
      register regress regret regroup regularize regulate regurgitate rehabilitate rehash rehearse reign reimburse rein
      reincarnate reinforce reinstate reintegrate reinterpret reintroduce reinvent reissue reiterate reject rejoice rejoin
      rejuvenate rekindle relabel relate relax relay release relegate relent relieve relinquish relish relive reload relocate
      rely remain remake remand remark remarry remedy remember remind reminisce remit remodel remonstrate remould remove
      remunerate rename rend render rendezvous renege renegotiate renew renounce renovate rent reopen reorder reorganize
      repack repaint repair repatriate repay repeal repeat repel repent rephrase replace replay replenish replicate reply
      report repose reposition repossess reprehend represent repress reprieve reprimand reprint reproach reproduce reprove
      repudiate repulse repute request require requite reread rerun reroute rescind rescue research resemble resent reserve
      reset resettle reshape reside resign resist resize resole resolve resort resound resource respect respire respond rest
      restart restate restock restore restrain restrict restructure result resume resurface resurrect resuscitate retail
      retain retake retaliate retard retell rethink retire retort retouch retrace retract retrain retrench retrieve retrofit
      retry return reunite reuse revamp reveal revel revenge reverberate revere reverse revert review revile revise revisit
      revitalize revive revoke revolt revolve reward reword rework rewrite rhyme rib ribbon rid riddle ride ridge ridicule
      riffle rifle rig right rim ring rinse riot rip ripen ripple rise risk rival rive rivet roam roar roast rob rock rocket
      roil roll rollick romance romp roof room root rope rose rot rotate rough roughen round rouse rout route rove row rub
      rubberize ruck rue ruff ruffle ruin rule rumble ruminate rummage rumor rumple run rupture rush rust rustle rut sabatage
      sabotage sack sacrifice saddle sadden safe safeguard sag sail saint salivate salt salute salvage salve sample sanctify
      sanction sand sandwich sap sashay sass sate satiate satirize satisfy saturate saute save savor savvy saw say scald scale
      scallop scalp scam scamper scan scandalize scar scare scarf scarify scarp scat scatter scavenge scent schedule scheme
      schmooze school scold scoop scoot scorch score scorn scour scourge scout scowl scrabble scram scramble scrap scrape
      scratch scrawl scream screech screen screw scribble scribe scrimmage scrimp script scroll scrounge scrub scruff scrunch
      scruple scrutinize scud scuff scuffle scull sculpt sculpture scum scurry scuttle scythe seal seam sear search season seat
      secede seclude second secret secrete section secularize secure sedate seduce see seed seek seem seep seethe segment
      segregate seize select sell semaphore send sense sensitize sentence separate sequester serialize serenade sermonize serve
      service set settle sever sew shack shackle shade shadow shaft shake shamble shame shampoo sham shape share sharpen
      shatter shave shear sheathe shed sheer shell shelter shelve shepherd shield shift shimmer shin shine shingle ship shirk
      shit shiver shock shoe shoo shoot shop shore short shorten shoulder shout shove shovel show shower shred shriek shrill
      shrink shrivel shroud shrug shuck shudder shuffle shun shunt shush shut shuttle shy sicken side sidestep sidetrack
      sidle siege sift sigh sight sign signal signify silence silhouette silk silt silver simmer simper simplify simulate sin
      sing singe single sink sip siphon sire sit site situate size sizzle skate sketch skew skewer ski skid skim skimp skin
      skip skirmish skirr skirt skitter skulk skull sky skyrocket slab slack slacken slag slake slam slander slant slap slash
      slat slate slaughter slave slaver slay sled sledge sleek sleep sleet sleeve slice slick slide slight slim slime sling
      slink slip slither sliver slobber slog slop slope slosh slot slouch slough slow slug sluice slum slump slur slurp slush
      smack small smart smash smatter smear smell smelt smile smirk smite smoke smolder smooch smooth smother smudge smuggle
      snack snaffle snag snake snap snare snarl snatch sneak sneer sneeze snicker sniff sniffle sniggle snip snipe snitch
      snivel snook snoop snooze snore snort snot snow snub snuck snuff snuffle snug snuggle soak soap soar sob sober sock
      sodden soften soil sojourn solace solder soldier sole solemnize solicit solidify solo solve somersault soothe sorn sort
      sough sound soup sour source souse sow space spade span spank spar spare spark sparkle spatter spawn speak spear
      spearhead spec specialize specify speck speckle speculate speed spell spend spew spice spider spike spill spin spiral
      spirit spit spite splash splat splatter splay splice splint splinter split splodge splotch splurge splutter spoil spoke
      sponge sponsor spoof spook spool spoon sport spot spouse spout sprain sprawl spray spread sprig spring sprinkle sprint
      sprout spruce spud spue spume spun spurn spurt sputter spy squabble squad squall squander square squash squat squawk
      squeak squeal squeeze squelch squint squirm squirt squish stab stabilize stable stack staff stage stagger stagnate stain
      stake stalk stall stamp stampede stanch stand standardize staple star starch stare stark start startle starve stash
      state station stave stay steady steal steam steamroll steel steep steer stem stencil step stereotype sterilize stew stick
      stiffen stifle stigmatize still stilt stimulate sting stink stint stipple stipulate stir stitch stock stoke stomach stomp
      stone stool stoop stop stopper store storm story stow straddle strafe straggle straighten strain strand strangle strap
      strategize stratify straw stray streak stream streamline strengthen stress stretch strew stride strike string strip
      stripe strive stroke stroll structure struggle strum strut stub stucco stuck stud study stuff stumble stump stun stunt
      stupefy stutter style stymie sub submerge submit subscribe subside subsidize subsist substitute subtract subvert succeed
      succor succumb suck suckle suction sue suffer suffice suffocate suffuse sugar suggest suit sulk sully summarize summer
      summon sun sunbathe sunder superannuate superimpose superintend supersede supervise supplant supplement supply support
      suppose suppress supplicate supputare surface surge surmise surmount surpass surprise surrender surround survey survive
      suspect suspend sustain swab swaddle swagger swallow swamp swan swank swap swarm swash swath swathe sway swear sweat
      sweep sweeten swell swelter swerve swig swill swim swindle swing swipe swirl swish switch swivel swoon swoop swoosh
      symbolize sympathize symptomize synchronize syndicate synthesize synergize syringe systemize tab tabby table tabulate
      tack tackle tag tail tailor taint take talk tally tame tamp tamper tan tangle tango tank tantalize tap tape taper tar
      target tarnish tarry taste tat tattle tattoo taunt tauten tax taxi teach team tear tease teem teeter teethe telegraph
      telephone telescope televise tell temper tempest tempt tenable tend tender tense tent tenter term terminate terraform
      terrify terrorize test testify tether thank thatch thaw thicken thief thin think thirst thrash thread threaten thresh
      thrill thrive throb throng throttle throw thrum thrust thud thump thunder thwack thwart tick ticket tickle tide tidy tie
      tighten tile till tilt timber time tincture tingle tinker tinkle tint tip tiptoe tire tithe title titter toast toddle
      toe toggle toil token tolerate toll tone tong tongue toot tooth top topple torch torment torpedo torque toss tot total
      tote totter touch toughen tour tout tow towel tower toy trace track trade trademark trail train traipse trammel tramp
      trample tranquilize transact transcend transcribe transfer transfigure transform transfuse transgress transit translate
      transliterate transmute transpire transplant transport transpose trap trash travel traverse trawl tread treasure treat
      tremble trench trend trespass trick trickle trifle trigger trill trim trip triple triumph troll tromp troop trot trouble
      trounce trowel truant trudge true trump trumpet truncate trundle truss trust try tuck tuft tug tumble tune tunnel turn
      tutor twang tweak tweedle tweet twiddle twig twill twin twine twinge twinkle twirl twist twitch twitter type typify
      tyrannize ulcerate umpire unbalance unbar unbelt unbend unbind unblock unbolt unbuckle unbutton uncap unchain unclasp
      unclench uncloak unclog uncoil uncover uncross uncurl undercut underrate undergo underline undermine underpay underrun
      underscore undersell understand undertake undervalue underwrite undo undress undulate unearth unfasten unfold unfurl
      unhook unify uninstall unionize unite unlace unleash unlock unloose unmake unmask unpack unpick unpin unplug unravel
      unroll unseal unsettle unshackle unsnarl unspool untangle untie untuck untwist unveil unwind unwrap unzip up updated
      update upgrade uphold uplift upload uproot upset urinate urge use usher usurp utilize utter vacate vaccinate vacillate
      vacuum vagabondage valedict validate value vamp vamper vandalize vanish vanquish vaporize variegate vary vault veer
      vegetate veil vend veneer venerate vent ventilate venture verbalize verge verify vermiculate verse versify vest vet
      veteranize veto vex vibrate victimize video view vilify vindicate violate visit visualize vitiate vivify vocalize voice
      void volatilize volley volunteer vomit vouch vouchsafe vow voyage vulgarize wad waddle wade waff waffle waft wag wage
      wager waggle wail wait waive wake waken walk wall wallop wallow waltz wander wane want warble ward warm warn warp warrant
      wash wassail waste watch water waterproof wave waver wax waylay weaken wean weapon wear weary weather weave wed wedge
      weed week weep weigh weight welcome weld well welt welter wench wend west wet whack wheedle wheel wheeze whelm whelp
      whet whiff while whim whimper whine whinny whip whir whirl whirr whisk whisper whistle white whiten whitewash whittle
      whiz whizz whoop whop whore whup wick widen wield wife wiggle wild wilt win wince winch wind wink winnow winter wipe
      wire wise wish wisp wit witch withdraw wither withhold withstand witness wobble wolf womanize wonder woo wood wool word
      work worm worry worsen worship worst worth wound wrangle wrap wreak wreck wrench wrest wrestle wriggle wring wrinkle
      write writhe wrong xerox yak yank yap yarn yaw yawn yean yearn yell yelp yield yodel yoke yowl yuck zag zap zero zig
      zigzag zinc zip zone zoom
    `,
    '형용사': `
      able abnormal abrupt absent absolute abstract absurd abundant academic acceptable accessible accidental accurate
      accustomed acid acoustic active actual acute adequate adjacent administrative admirable adorable adult advanced
      advantageous adverse aesthetic afraid aggressive agile agreeable agricultural alive allergic alone alternative
      amateur amazing ambiguous ambitious ample amused amusing ancient angry angular annual anonymous anxious apparent
      appealing applicable appropriate approximate arbitrary arctic arid armed aromatic arrogant artificial artistic
      ashamed asleep assertive astonishing athletic atomic attentive attractive audible authentic automatic available
      average awake aware awesome awful awkward back bad balanced bald bare basic beautiful beneficial benevolent best
      better big bilateral binding biological bitter bizarre blank bleak blind blonde bloody blue blunt blurred bold
      boring bound brave brief bright brilliant broad broken brown brutal bulky bumpy busy calm candid capable capital
      careful careless casual catastrophic cautious central certain characteristic charming cheap cheerful chemical chief
      chilly chronic circular civil civilian classic classical clean clear clever clinical close closed clumsy coastal
      coherent cold collective colonial colorful colossal comfortable comic comical commercial common comparable compatible
      competitive complete complex complicated comprehensive compulsory concave conceptual concrete conditional confident
      confidential confined confused confusing conscious consecutive conservative considerable consistent constant
      constitutional constructive contagious contemporary content continuous contradictory contrary convenient conventional
      convincing cool cooperative coordinate core corporate correct corrupt cosmic costly cozy crazy creative credible
      criminal critical crucial cruel cultural curious current curved custom cute cynical daily damp dangerous dark dead
      deadly deaf dear decent decisive deep defective defensive deficient definite delicate delicious delighted delightful
      democratic demographic dense dental dependent depressed depressing desperate destructive detailed determined devastating
      different difficult digital diligent dim diplomatic direct dirty disabled disappointed disappointing disastrous
      discreet distinct distinctive distinguished diverse divine dizzy domestic dominant dormant double doubtful dramatic
      drastic dreary driving dry dual due dull dumb durable dusty dynamic eager early earnest earthly eastern easy
      ecological economic economical edible editorial educational effective efficient elaborate elastic elderly electric
      electrical electronic elegant elementary eligible eloquent embarrassed embarrassing emotional empirical empty
      endless energetic enormous enough enthusiastic entire environmental equal equivalent erect erratic essential
      eternal ethical ethnic even eventual everyday evident evil exact exaggerated excellent exceptional excessive excited
      exciting exclusive executive exotic expensive experimental expert explicit explosive express exquisite extended
      extensive external extinct extra extraordinary extreme fabulous faint fair faithful fake false familiar famous fancy
      far fascinating fashionable fast fat fatal favorable favorite fearful feasible federal feeble female fertile fierce
      fiercely final financial fine finite firm first fiscal fit fixed flat flexible floral fluent fluffy fluid foggy fond
      foolish forbidden foreign foremost formal former fortunate fossil foul fragile fragrant frank frantic free frequent
      fresh friendly frightened frightening front frosty frozen frugal full functional fundamental funny furious further
      futile future fuzzy gallant general generous genetic gentle genuine giant gigantic glad global glorious golden good
      gorgeous graceful gracious gradual grand grateful grave gray great greedy green gregarious grim gross grotesque
      guilty hairy handsome handy happy hard harsh hazardous healthy heavy helpful helpless heroic hesitant hidden high
      historic historical hollow holy home homogeneous honest horizontal horrible hospitable hostile hot huge human humane
      humble humid humorous hungry icy ideal identical idle illegal illegible illiterate illogical imaginary imaginative
      imitate immediate immense imminent immoral immortal immune impartial impatient imperfect imperial implicit important
      impossible impressive improper impulsive inaccessible inaccurate inadequate inappropriate incapable incompatible
      incomplete inconsistent inconvenient incorrect incredible independent indifferent indirect indispensable individual
      indoor industrial inevitable inexpensive inferior infinite informal inherent initial inner innocent innovative
      insane insecure inside insight instant instantaneous instinctive institutional instructional instrumental insufficient
      intact intellectual intelligent intense intensive intentional interactive interesting interior internal international
      intimate intricate intrinsic invalid invaluable inverse invisible involuntary ironic irrational irregular irrelevant
      irresistible irresponsible irritating isolated jealous joint jolly joyful joyous juicy junior just keen kind kindred
      known large last late latest Latin latter lavish lawful lazy leading lean learned left legal legendary legitimate
      lenient less lesser level liable liberal lifeless light likely likewise limited linear linguistic liquid literal
      literary little live lively local lofty logical lonely long loose loud lovely low lower loyal lucid lucky lunar
      lush luxurious mad magic magical magnificent main major male malicious manual many marginal marine maritime marked
      married marvelous masculine massive material maternal mathematical mature maximum mean meaningful meaningless mechanical
      medical medieval medium melancholy mellow mental merciful mere merry messy metallic mid middle mighty mild military
      minimal minimum minor minute miraculous miserable misleading missing mistaken mixed mobile mock moderate modern
      modest moist molecular monetary monthly moral mortal mutual mysterious naive naked narrow nasty national native
      natural naughty naval near neat necessary negative negligible neighboring nervous net neutral new next nice nimble
      noble noisy nominal nonstop normal northern notable noted notorious novel nuclear numerous nursing nutritious obedient
      objective obligatory obscure observable obsolete obvious occasional odd offensive official okay old olive olympic
      ongoing online open operational opposite optical optimal optimistic optional oral orange orbital ordinary organic
      oriental original orthodox other outdoor outer outgoing outline outside outstanding overall overhead overnight overseas
      overwhelming own painful painless pale parallel parental partial particular passionate passive past pathetic patient
      patriotic peaceful peculiar pending perfect periodic permanent permissible persistent personal persuasive pessimistic
      petty physical picturesque pink pioneer pitiful plain plastic plausible pleasant pleased pleasing plentiful plump
      plural poetic pointless polite political poor popular portable positive possible postal potential potent powerful
      practical pragmatic precious precise predictable predominant preferable pregnant preliminary premature premier premium
      prepared present presidential prestigious pretty previous priceless primary prime primitive principal prior private
      probable productive professional profitable profound progressive prominent promising prompt prone proper proportional
      prospective prosperous protective proud psychological public punctual pure purple qualified quality quantitative quiet
      racial radiant radical rainy random rapid rare rash rational raw reactive ready real realistic reasonable rebellious
      recent receptive reciprocal reckless recognizable rectangular red redundant refined regional regular regulatory
      related relative relaxed relaxing relevant reliable relieved religious reluctant remarkable remote renewable renowned
      repeated repetitive representative republican reputable residential residual resilient resistant resolute resonant
      resourceful respectable respected respective responsible responsive restful restless restricted retail retired
      retrospective revolutionary rich ridiculous right righteous rigid rigorous ripe risky rival robust rocky romantic
      rosy rotten rough round routine royal rubber rude rugged rural sacred sad safe salty same sandy sanitary sarcastic
      satanic satisfied satisfying savage scarce scary scattered scenic skeptical scholarly scientific scorched scrap
      scratchy scrawny scared seamless seasonal second secondary secret secular secure seductive selective self selfish
      senior sensational sensible sensitive sensual sensory separate sequential serene serious severe shabby shadowy
      shaky shallow shameless sharp sheer shiny shiny shocking short sighted silent silky silly silver similar simple
      simultaneous sincere single singular sinister skeletal skeptical skinny slim slippery slow sluggish sly small smart
      smooth snug sober social societal soft solar sole solemn solid solitary soluble somber sonic sophisticated sore
      sorry sound sour southern spare sparkling spatial special specific spectacular speedy spicy spiral spiritual splendid
      spontaneous sporting spotless stable stale standard stark static statistical steady steep sterile sticky stiff still
      stimulating stingy stormy straight strange strategic strict striking stringent strong stubborn stuck stunning stupid
      sturdy stylish subjective sublime subordinate subsequent substantial subtle suburban successful successive sudden
      sufficient suitable sunny super superb superficial superior superstitious supportive supposed supreme sure surprising
      surrounding susceptible suspicious sustainable sweeping sweet swift symbolic sympathetic systematic tactical tactile
      tall tame tangled tart tasty technical technological tedious temperamental temporary tempting tenacious tender tense
      tentative terminal terrible terrific terrified terrifying textual thankful theoretical therapeutic thermal thick thin
      thirsty thorough thoughtful thoughtless thrilling tidy tight timely timid tiny tired tiring tolerant top topical
      torrid tortuous total touchy tough toxic traditional tragic tranquil transparent traumatic tremendous trendy triangular
      tribal trivial tropical troubled true trustworthy truthful ultimate unable unacceptable unaware unbearable unbelievable
      uncertain unclear uncomfortable uncommon unconscious unconstitutional unconventional undeniable underground underlying
      understandable undesirable uneasy unemployed unexpected unfair unfavorable unforgettable unfortunate unhappy unhealthy
      uniform unique united universal unjust unknown unlawful unlikely unlimited unlucky unnecessary unpleasant unpredictable
      unreasonable unreliable unsafe unsatisfactory unstable unsuccessful unsure unusual unwilling upper upright upset
      upward urban urgent usable useful useless usual vacant vague valid valuable variable varied various vast verbal
      versatile vertical very veteran vibrant vicious victorious vigorous violent virtual virtuous visible visual vital
      vivid vocal volatile volcanic voluntary vulnerable warm wary wasteful watery wavy weak wealthy weary weekly weird
      welcome well western wet white whole wholesale wholesome wicked wide widespread wild willing windy wise witty
      wonderful wooden woolen worldly worn worried worrisome worse worst worth worthless worthwhile worthy wounded wrong
      yellow young youthful
    `,
    '부사': `
      abroad absolutely accidentally accordingly accurately across actually additionally adequately admittedly
      afterward again against ago ahead alike almost alone along aloud already also altogether always amazingly
      angrily annually anyhow anymore anyway anywhere apart apparently approximately aside asleep automatically away
      awfully back backward badly barely basically beautifully behind below beneath beside besides best better between
      beyond bitterly boldly briefly brightly broadly brutally calmly carefully carelessly certainly cheaply cheerfully
      clearly closely commonly comparatively completely consequently considerably consistently constantly continually
      continuously conversely correctly critically currently daily deeply definitely deliberately desperately differently
      directly distinctly doubly down dramatically drastically eagerly early easily effectively efficiently else elsewhere
      emotionally endlessly enormously enough entirely equally especially essentially even eventually ever everywhere
      evidently exactly exceedingly exceptionally exclusively extremely fairly faithfully far fast finally firmly firstly
      forever formally formerly fortunately frankly freely frequently fully fundamentally generally gently genuinely
      gladly globally gracefully gradually greatly happily hardly heavily heavily helpfully here highly honestly hopefully
      horribly however hugely humbly immediately immensely impatiently importantly impossibly increasingly indeed
      independently indirectly individually inevitably infinitely initially innocently inside instantly instead intensely
      intentionally internally ironically jointly just justly keenly kindly largely lastly lately later least left legally
      less likely literally little locally logically loudly luckily mainly manually markedly maybe meanwhile merely
      mildly mindfully moderately monthly moreover mostly mutually namely naturally nearly neatly necessarily negatively
      neither nevertheless newly next nicely nightly nonetheless normally notably notably noticeably nowhere obviously
      occasionally off often once online only openly originally otherwise out outdoors outside outward overall overnight
      overseas overwhelmingly partly particularly partly patiently peacefully perfectly perhaps permanently personally
      physically plainly pleasantly politely poorly positively possibly potentially practically precisely predominantly
      preferably presently presumably pretty previously primarily probably promptly properly proudly publicly purely
      quickly quietly quite radially radically rapidly rarely rather readily really reasonably recently recklessly
      regularly relatively remarkably repeatedly respectively right rightly roughly round routinely sadly safely scarcely
      scientifically secondly secretly seemingly seldom self selfishly separately seriously severely sharply shortly
      significantly silently similarly simply simultaneously sincerely slightly slowly smoothly so softly solely somehow
      somewhat somewhere soon sorely specially specifically steadily strictly strongly subsequently substantially subtly
      successfully suddenly sufficiently surely surprisingly supposedly supposedly surely swiftly symmetrically systematically
      temporarily terribly thankfully then there thereby therefore thoroughly thoughtfully thus tightly today together
      tomorrow tonight too totally traditionally tremendously truly typically ultimately unanimously unaware unconditionally
      underneath undoubtedly unexpectedly unfortunately uniformly uniquely universally unnecessarily unusually up upstairs
      upward urgently usually utterly vaguely vastly verbally virtually visibly vividly warmly weakly weekly well whatsoever
      when whenever where whereas whereby wherever whether while wholly widely wildly wisely wonderfully worse worst
      yearly yesterday yet
    `,
    '전치사': `
      aboard about above across after against along amid amidst among amongst around as astride at atop bar barring before
      behind below beneath beside besides between beyond but by circa concerning considering despite down during except
      excluding failing following for from given in including inside into less like minus near next notwithstanding of off
      on onto opposite out outside over past pending per plus regarding respecting round save since than through throughout
      till times to toward towards under underneath unlike until unto up upon versus via with within without worth
    `,
    '접속사': `
      after albeit although and as because before but either for how however if lest neither nor once only or provided
      since so than that though till unless until when whenever where whereas wherever whether while yet
    `,
    '대명사': `
      all another any anybody anyone anything both each either everybody everyone everything few he her hers herself him
      himself his i it its itself many me mine myself neither nobody none nothing one other others our ours ourselves
      several she some somebody someone something such that their theirs them themselves these they this those us we
      what whatever which whichever who whoever whom whomever whose you your yours yourself yourselves
    `,
    '감탄사': `
      ah aha alas amen bravo cheers congrats darn eh gee gosh ha hello hey hi hooray huh indeed oh ok okay oops ouch
      phew please shh ugh uh-oh welcome well whoa wow yay yeah yes yikes
    `
  };

  let DICT_INDEX = null;

  function buildDictIndex() {
    if (DICT_INDEX) return DICT_INDEX;
    const map = new Map();
    POS_ORDER.forEach((posName) => {
      const raw = RAW_DICT_BUCKETS[posName] || '';
      const words = raw.split(/\s+/).filter(Boolean);
      words.forEach((w) => {
        const key = w.toLowerCase();
        if (!map.has(key)) {
          map.set(key, [posName]);
        } else {
          const arr = map.get(key);
          if (!arr.includes(posName)) arr.push(posName);
        }
      });
    });
    DICT_INDEX = map;
    return map;
  }

  function sortAndJoinPos(posSet) {
    const ordered = POS_ORDER.filter((p) => posSet.has(p));
    return ordered.join(', ');
  }

  function normalizePosString(raw) {
    const text = String(raw == null ? '' : raw).trim();
    if (!text) return '';

    const found = new Set();
    const parts = text
      .split(/[,/|;·ㆍ+\s()[\]{}【】〈〉《》<>:]+/)
      .map((p) => p.replace(/[.。]+$/g, '').trim().toLowerCase())
      .filter(Boolean);

    parts.forEach((tok) => {
      if (TOKEN_TO_KOREAN[tok]) {
        found.add(TOKEN_TO_KOREAN[tok]);
      }
    });

    return sortAndJoinPos(found);
  }

  function isPosToken(cell) {
    const text = String(cell == null ? '' : cell).trim();
    if (!text || text.length > 24) return false;
    const normalized = normalizePosString(text);
    if (!normalized) return false;
    // Ensure most of the cell consists of POS markers rather than full meaning prose
    const stripped = text.replace(/[,/|;·ㆍ+\s()[\]{}【】〈〉《》<>:.。]+/g, '');
    if (stripped.length > 14) return false;
    const parts = text
      .split(/[,/|;·ㆍ+\s()[\]{}【】〈〉《》<>:]+/)
      .map((p) => p.replace(/[.。]+$/g, '').trim().toLowerCase())
      .filter(Boolean);
    return parts.length > 0 && parts.every((p) => Boolean(TOKEN_TO_KOREAN[p]));
  }

  function extractPosFromMeaning(meaningsInput) {
    const texts = Array.isArray(meaningsInput) ? meaningsInput : [meaningsInput];
    const found = new Set();

    const engAbbrRe = /(?:^|[\s([{\/;,·①-⑳])(adj|adv|prep|conj|pron|interj|int|vt|vi|aux|noun|verb|n|v|a)\.(?=$|[\s)\]}\/;,·가-힣])/gi;
    const bracketRe = /[(［\[【〈《]\s*(명사|동사|형용사|부사|전치사|접속사|대명사|감탄사|자동사|타동사|조동사|명|동|형|부|전|접|대|감|자|타|adj|adv|prep|conj|pron|interj|int|vt|vi|aux|n|v|a)\.?(\s*[,/·]\s*(명사|동사|형용사|부사|전치사|접속사|대명사|감탄사|명|동|형|부|전|접|대|감|adj|adv|prep|conj|pron|interj|int|vt|vi|n|v|a)\.?)?\s*[)］\]】〉》]/gi;
    const leadKorRe = /(?:^|[①-⑳;/\n]|\s{2,})\s*(명사|동사|형용사|부사|전치사|접속사|대명사|감탄사|명|동|형|부|전|접|대|감)\s*[.:：]\s*/g;

    texts.forEach((raw) => {
      const s = String(raw == null ? '' : raw);
      if (!s.trim()) return;

      let m;
      engAbbrRe.lastIndex = 0;
      while ((m = engAbbrRe.exec(s)) !== null) {
        const mapped = TOKEN_TO_KOREAN[m[1].toLowerCase()];
        if (mapped) found.add(mapped);
      }

      bracketRe.lastIndex = 0;
      while ((m = bracketRe.exec(s)) !== null) {
        const m1 = m[1] ? TOKEN_TO_KOREAN[m[1].toLowerCase()] : '';
        const m2 = m[3] ? TOKEN_TO_KOREAN[m[3].toLowerCase()] : '';
        if (m1) found.add(m1);
        if (m2) found.add(m2);
      }

      leadKorRe.lastIndex = 0;
      while ((m = leadKorRe.exec(s)) !== null) {
        const mapped = TOKEN_TO_KOREAN[m[1].toLowerCase()];
        if (mapped) found.add(mapped);
      }
    });

    return sortAndJoinPos(found);
  }

  function getLemmaCandidates(word) {
    const w = String(word || '').toLowerCase().replace(/[^a-z'\-]/g, '');
    if (!w) return [];
    const list = [w];

    if (w.length > 4 && w.endsWith('ies')) {
      list.push(w.slice(0, -3) + 'y');
    }
    if (w.length > 4 && (w.endsWith('ses') || w.endsWith('xes') || w.endsWith('zes') || w.endsWith('ches') || w.endsWith('shes'))) {
      list.push(w.slice(0, -2));
    }
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) {
      list.push(w.slice(0, -1));
    }
    if (w.length > 5 && w.endsWith('ing')) {
      const base = w.slice(0, -3);
      list.push(base);
      list.push(base + 'e');
      if (base.length >= 3 && base[base.length - 1] === base[base.length - 2]) {
        list.push(base.slice(0, -1));
      }
    }
    if (w.length > 4 && w.endsWith('ed')) {
      const base = w.slice(0, -2);
      list.push(base);
      list.push(base + 'e');
      if (base.length >= 3 && base[base.length - 1] === base[base.length - 2]) {
        list.push(base.slice(0, -1));
      }
      if (w.endsWith('ied') && w.length > 4) {
        list.push(w.slice(0, -3) + 'y');
      }
    }

    return list;
  }

  function lookupDict(word) {
    const index = buildDictIndex();
    const candidates = getLemmaCandidates(word);
    for (let i = 0; i < candidates.length; i++) {
      const hit = index.get(candidates[i]);
      if (hit && hit.length) {
        return sortAndJoinPos(new Set(hit));
      }
    }
    return '';
  }

  function inferPosFromKoreanMeaning(meaningsInput) {
    const texts = Array.isArray(meaningsInput) ? meaningsInput : [meaningsInput];
    const votes = { '명사': 0, '동사': 0, '형용사': 0, '부사': 0 };

    const verbRe = /(?:하다|되다|시키다|지다|받다|나다|가다|오다|내다|두다|주다|치다|뜨다|쓰다|짓다|먹다|보다|잡다|들다|밀다|끌다|놓다|서다|살다|죽다|다)$/;
    const copulaExcludeRe = /(?:이다|아니다|없다|있다|같다|크다|작다|높다|낮다|좋다|나쁘다|길다|짧다|많다|적다|빠르다|느리다|쉽다|어렵다|밝다|어둡다|무겁다|가볍다|따뜻하다|차갑다|넓다|좁다)$/;
    const adjRe = /(?:적인|스러운|로운|없는|있는|같은|만한|당한|되는|하는|했던|된|한|운|인|의)$/;
    const advRe = /(?:하게|히|적으로|로써|없이|스럽게|롭게|껏|대로|채로|리)$/;

    texts.forEach((raw) => {
      const cleaned = String(raw == null ? '' : raw)
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\[[^\]]*\]/g, ' ');
      const clauses = cleaned.split(/[,/;·\n]+/).map((c) => c.trim()).filter(Boolean);

      clauses.forEach((clause) => {
        const phrase = clause.replace(/[~.\s]+$/g, '').trim();
        if (!phrase || !/[가-힣]/.test(phrase)) return;

        // Pick last Hangul word token for ending check
        const tokens = phrase.split(/\s+/).filter((t) => /[가-힣]/.test(t));
        const last = tokens.length ? tokens[tokens.length - 1] : phrase;

        if (copulaExcludeRe.test(last) && !/(?:하다|되다|시키다)$/.test(last)) {
          votes['형용사'] += 2;
        } else if (advRe.test(last) && last.length >= 2) {
          votes['부사'] += 2;
        } else if (adjRe.test(last) && last.length >= 2 && !/(?:원인|범인|요인|개인|타인|군인|성인|거인|노인|신인|주인|여인|시인|애인|법인|부인|확인|승인|할인|공인|봉인|각인|낙인|인한)$/.test(last)) {
          votes['형용사'] += 2;
        } else if (verbRe.test(last) && last.length >= 2 && !/(?:바다|마다|보다\s*더)$/.test(last)) {
          votes['동사'] += 2;
        } else if (/^[가-힣\s·]+$/.test(phrase) && phrase.replace(/\s+/g, '').length >= 2) {
          votes['명사'] += 1;
        }
      });
    });

    const ranked = Object.entries(votes)
      .filter(([, score]) => score > 0)
      .sort((a, b) => b[1] - a[1]);

    if (!ranked.length) return '';
    const topScore = ranked[0][1];
    const winners = ranked
      .filter(([, score]) => score >= Math.max(2, Math.ceil(topScore * 0.75)))
      .slice(0, 2)
      .map(([pos]) => pos);

    // If only weak noun votes (score 1) matched, still return 명사
    if (!winners.length) return ranked[0][0];
    return sortAndJoinPos(new Set(winners));
  }

  const LY_ADJ_EXCEPTIONS = new Set([
    'friendly', 'likely', 'unlikely', 'lovely', 'lively', 'lonely', 'costly',
    'deadly', 'elderly', 'daily', 'weekly', 'monthly', 'yearly', 'early',
    'ugly', 'silly', 'holy', 'timely', 'orderly', 'worldly', 'chilly', 'jelly', 'ally', 'bully'
  ]);

  function inferPosFromEnglishSuffix(word) {
    const w = String(word || '').toLowerCase().trim();
    if (!w || !/^[a-z]+$/.test(w) || w.length < 4) return '';

    if (LY_ADJ_EXCEPTIONS.has(w)) return '형용사';
    if (w.endsWith('ly') && w.length >= 5) return '부사';

    if (/(?:tion|sion|ment|ness|ity|ance|ence|ism|ist|ship|hood|logy|graphy|dom|tude|ure)$/.test(w)) {
      return '명사';
    }
    if (/(?:ize|ise|ify|efy)$/.test(w)) {
      return '동사';
    }
    if (/(?:ous|ious|eous|ful|less|able|ible|ive|ative|al|ial|ic|ical|ary|ory|ish|esque)$/.test(w)) {
      return '형용사';
    }

    return '';
  }

  function mergePosValues(existingPos, newPos) {
    const set = new Set();
    [existingPos, newPos].forEach((val) => {
      const normalized = normalizePosString(val);
      if (!normalized) return;
      normalized.split(',').forEach((p) => {
        const trimmed = p.trim();
        if (trimmed) set.add(trimmed);
      });
    });
    return sortAndJoinPos(set);
  }

  function resolvePos(params) {
    const { word, rawPos, meanings, autoFillPos = true } = params || {};

    // 1단계: 원본 품사 열 우선 사용 & 한글 표준화
    const colPos = normalizePosString(rawPos);
    if (colPos) {
      return { pos: colPos, source: 'column' };
    }

    if (!autoFillPos) {
      return { pos: '', source: 'none' };
    }

    // 2단계: 뜻 열 내부 명시 품사 태그 추출
    const tagPos = extractPosFromMeaning(meanings);
    if (tagPos) {
      return { pos: tagPos, source: 'meaning-tag' };
    }

    // 3-A단계: 내장 경량 영단어 품사 사전
    const dictPos = lookupDict(word);
    if (dictPos) {
      return { pos: dictPos, source: 'dict' };
    }

    // 3-B단계: 한국어 뜻 어미 휴리스틱
    const koPos = inferPosFromKoreanMeaning(meanings);
    if (koPos) {
      return { pos: koPos, source: 'ko-heuristic' };
    }

    // 3-C단계: 영어 접미사 형태소 규칙
    const suffixPos = inferPosFromEnglishSuffix(word);
    if (suffixPos) {
      return { pos: suffixPos, source: 'en-suffix' };
    }

    return { pos: '', source: 'none' };
  }

  function cleanAndExpandPhrase(rawPhrase) {
    let base = String(rawPhrase == null ? '' : rawPhrase)
      .replace(/^(?:[①-⑳•·▪▸\-*]+|\(\d{1,2}\)|\d{1,2}\s*[.)\]:\-])\s*/u, '')
      .replace(/\s*(?:[①-⑳]|\(\d{1,2}\)|\d{1,2}[.)])\s*$/u, '')
      .trim();
    if (!base) return [];

    // 괄호 보충 설명 제거 (제거 후 내용이 남는 경우에만 적용)
    const withoutParens = base
      .replace(/\([^)]*\)|（[^）]*）|〈[^〉]*〉|《[^》]*》/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (withoutParens) {
      base = withoutParens;
    }

    // 대괄호 대체어 확장: 예) "보상[배상]하다" -> ["보상하다", "배상하다"]
    let queue = [base];
    const altRe = /^(.*?)([가-힣]+)\[([가-힣,/·\s]+)\]([가-힣]*)(.*)$/;
    for (let iter = 0; iter < 4; iter++) {
      let expandedAny = false;
      const nextQueue = [];
      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        const m = altRe.exec(item);
        if (!m) {
          nextQueue.push(item);
          continue;
        }
        const before = m[1];
        const head = m[2];
        const inner = m[3];
        const tail = m[4];
        const after = m[5];
        const alts = inner
          .split(/[,/·]+/)
          .map((a) => a.trim())
          .filter((a) => a && !isPosToken(a));
        if (!alts.length) {
          nextQueue.push(item);
          continue;
        }
        expandedAny = true;
        nextQueue.push(before + head + tail + after);
        alts.forEach((alt) => {
          nextQueue.push(before + alt + tail + after);
        });
      }
      queue = nextQueue;
      if (!expandedAny) break;
    }

    const cleanedList = [];
    const seen = new Set();
    queue.forEach((item) => {
      let text = String(item || '');
      const withoutBrackets = text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
      if (withoutBrackets) {
        text = withoutBrackets;
      }
      text = text
        .replace(/^(?:[①-⑳•·▪▸\-*]+|\(\d{1,2}\)|\d{1,2}\s*[.)\]:\-])\s*/u, '')
        .replace(/\s*(?:[①-⑳]|\(\d{1,2}\)|\d{1,2}[.)])\s*$/u, '')
        .replace(/^[,;/·:\-\s]+|[,;/·:\-\s]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text || !/[가-힣a-zA-Z]/.test(text)) return;
      const sig = text.replace(/[~.\s]+/g, '').toLowerCase();
      if (!seen.has(sig)) {
        seen.add(sig);
        cleanedList.push(text);
      }
    });

    return cleanedList;
  }

  function splitMeaningPhrases(text) {
    let str = String(text == null ? '' : text);
    if (!str.trim()) return [];

    // 문장 중간 의미 번호를 줄바꿈 구분자로 변환
    str = str
      .replace(/[①-⑳]/gu, '\n')
      .replace(/(^|[\s,;/·])(?:\(\d{1,2}\)|\d{1,2}[.)])\s*(?=[가-힣~(\[a-zA-Z])/g, '$1\n')
      .replace(/\s*(?:[①-⑳]|\(\d{1,2}\)|\d{1,2}[.)])\s*$/u, '');

    const rawChunks = [];
    let current = '';
    let depth = 0;

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(' || ch === '[' || ch === '［' || ch === '【' || ch === '〈' || ch === '《') {
        depth++;
        current += ch;
      } else if (ch === ')' || ch === ']' || ch === '］' || ch === '】' || ch === '〉' || ch === '》') {
        depth = Math.max(0, depth - 1);
        current += ch;
      } else if (depth === 0 && (ch === ',' || ch === ';' || ch === '/' || ch === '·' || ch === '\n')) {
        const trimmed = current.trim();
        if (trimmed) rawChunks.push(trimmed);
        current = '';
      } else {
        current += ch;
      }
    }

    const tail = current.trim();
    if (tail) rawChunks.push(tail);

    const out = [];
    rawChunks.forEach((chunk) => {
      cleanAndExpandPhrase(chunk).forEach((p) => out.push(p));
    });
    return out;
  }

  function parseTaggedMeaningSegments(rawMeaning) {
    const s = String(rawMeaning == null ? '' : rawMeaning);
    if (!s.trim()) return [];

    const bracketRe = /[(［\[【〈《]\s*([가-힣a-zA-Z.,/·\s]+?)\s*[)］\]】〉》]/g;
    const engAbbrRe = /(?:^|[\s([{\/;,·①-⑳])(adj|adv|prep|conj|pron|interj|int|vt|vi|aux|noun|verb|n|v|a)\.(?=$|[\s)\]}\/;,·가-힣])/gi;
    const leadKorRe = /(?:^|[①-⑳;/\n]|\s{2,})\s*(명사|동사|형용사|부사|전치사|접속사|대명사|감탄사|명|동|형|부|전|접|대|감)\s*[.:：]\s*/g;

    const candidates = [];
    let m;

    bracketRe.lastIndex = 0;
    while ((m = bracketRe.exec(s)) !== null) {
      const inner = m[1].trim();
      if (!isPosToken(inner)) continue;
      const norm = normalizePosString(inner);
      if (!norm) continue;
      candidates.push({
        start: m.index,
        end: m.index + m[0].length,
        pos: norm.includes(',') ? '' : norm
      });
    }

    engAbbrRe.lastIndex = 0;
    while ((m = engAbbrRe.exec(s)) !== null) {
      const mapped = TOKEN_TO_KOREAN[m[1].toLowerCase()];
      if (!mapped) continue;
      const fullStart = m.index;
      const fullEnd = m.index + m[0].length;
      const tokenStart = fullEnd - (m[1].length + 1);
      candidates.push({
        start: Math.max(fullStart, tokenStart),
        end: fullEnd,
        pos: mapped
      });
    }

    leadKorRe.lastIndex = 0;
    while ((m = leadKorRe.exec(s)) !== null) {
      const mapped = TOKEN_TO_KOREAN[m[1].toLowerCase()];
      if (!mapped) continue;
      const leadIdx = m[0].indexOf(m[1]);
      candidates.push({
        start: leadIdx >= 0 ? m.index + leadIdx : m.index,
        end: m.index + m[0].length,
        pos: mapped
      });
    }

    if (!candidates.length) {
      return [{ pos: '', text: s.trim() }];
    }

    candidates.sort((a, b) => (a.start !== b.start ? a.start - b.start : b.end - a.end));
    const tags = [];
    let lastEnd = -1;
    candidates.forEach((cand) => {
      if (cand.start < lastEnd) return;
      tags.push(cand);
      lastEnd = cand.end;
    });

    const segments = [];
    const prefix = s.slice(0, tags[0].start).replace(/[,;/·\s]+$/g, '').trim();
    if (prefix) {
      segments.push({ pos: '', text: prefix });
    }

    for (let i = 0; i < tags.length; i++) {
      const textEnd = i + 1 < tags.length ? tags[i + 1].start : s.length;
      const text = s.slice(tags[i].end, textEnd).replace(/^[,;/·:\s]+|[,;/·\s]+$/g, '').trim();
      if (text) {
        segments.push({ pos: tags[i].pos, text });
      }
    }

    return segments.length ? segments : [{ pos: '', text: s.trim() }];
  }

  function classifyKoreanPhrasePos(phrase) {
    const raw = String(phrase == null ? '' : phrase).trim();
    if (!raw || !/[가-힣]/.test(raw)) return '';

    const hasTilde = /~/.test(raw);
    const stripped = raw
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/[~.\s]+$/g, '')
      .replace(/^[~\s]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!stripped || !/[가-힣]/.test(stripped)) return '';

    const tokens = stripped.split(/\s+/).filter((t) => /[가-힣]/.test(t));
    const last = tokens.length ? tokens[tokens.length - 1] : stripped;

    // 접속사
    const conjEndRe = /(?:하지만|그러나|비록|일지라도|때문에|이므로|할\s*때|하는\s*동안|한다면|인지|뿐만\s*아니라|또는|혹은|그리고|게다가|따라서|그러므로|반면에|만약|왜냐하면)$/;
    const conjStartRe = /^(?:비록|만약|왜냐하면|그러나|하지만)(?:\s|$)/;
    if (conjEndRe.test(stripped) || conjStartRe.test(stripped)) {
      return '접속사';
    }

    // 전치사
    const prepEndRe = /(?:에|에서|으로|로|까지|부터|동안|사이에|위에|아래에|앞에|뒤에|옆에|안에|밖에|대해|대하여|관해|관하여|위해|위하여|통해|통하여|따라|따라서|없이|함께|대신에|불구하고|때문에|에도|로서|로써|처럼|같이|보다|향해|넘어|지나|근처에|주위에)$/;
    if (hasTilde && prepEndRe.test(last)) {
      return '전치사';
    }

    // 형용사 (~다 형용 어간)
    const adjDaRe = /(?:이다|아니다|없다|있다|같다|크다|작다|높다|낮다|좋다|나쁘다|길다|짧다|많다|적다|빠르다|느리다|쉽다|어렵다|밝다|어둡다|무겁다|가볍다|따뜻하다|차갑다|넓다|좁다|다르다|비슷하다|중요하다|필요하다|가능하다|분명하다|명확하다|충분하다|적절하다|정확하다|복잡하다|단순하다|유사하다|동일하다|심각하다|위험하다|안전하다|편리하다|불편하다|유용하다|부족하다|풍부하다|강하다|약하다|깊다|얕다)$/;
    if (adjDaRe.test(last)) {
      return '형용사';
    }

    // 부사
    const advExactRe = /^(?:매우|아주|항상|자주|이미|아직|곧|또한|특히|결코|전혀|겨우|문득|갑자기|서로|함께|직접|대체로|보통|흔히|가끔|종종|거의|매번|더욱|훨씬|너무)$/;
    const advEndRe = /(?:하게|히|적으로|로써|없이|스럽게|롭게|껏|대로|채로|듯이|리)$/;
    const advRiNounExcludeRe = /^(?:거리|자리|소리|머리|허리|다리|꼬리|뿌리|유리|요리|수리|관리|원리|진리|권리|분리|정리|처리|심리|논리|물리|지리|윤리|대리|승리|금리|복리|사리|무리|비리|도리|고리|오리|파리|우리|마리|보리|서리|피리|구리)$/;
    if (advExactRe.test(last) || (last.length >= 2 && advEndRe.test(last) && !advRiNounExcludeRe.test(last))) {
      return '부사';
    }

    // 형용사 (관형형/수식형)
    const adjModRe = /(?:적인|스러운|로운|없는|있는|같은|만한|당한|되는|하는|했던|알맞은|많은|적은|작은|높은|낮은|깊은|넓은|좁은|짧은|밝은|어두운|가까운|쉬운|어려운|새로운|부드러운|할|될|된|한|운|인|의|적)$/;
    const adjInNounExcludeRe = /^(?:원인|범인|요인|개인|타인|군인|성인|거인|노인|신인|주인|여인|시인|애인|법인|부인|확인|승인|할인|공인|봉인|각인|낙인|유인|증인|죄인|지인|상인|장인|변호인|대리인|후견인|관리인|발기인|보증인|신청인|참고인|수취인|발신인)$/;
    const adjHanNounExcludeRe = /^(?:제한|기한|시한|국한|극한|하한|상한|권한|원한|북한|남한)$/;
    const adjJeokNounExcludeRe = /^(?:목적|성적|실적|업적|기적|흔적|면적|유적|서적|국적)$/;
    const adjUnNounExcludeRe = /^(?:행운|기운)$/;
    const adjHalNounExcludeRe = /^(?:역할|분할|할)$/;
    const adjUiNounExcludeRe = /^(?:주의|의의|동의|합의|회의|강의|정의|항의|결의|심의|건의|예의|호의|악의|성의|선의|경의|도의|대의|진의|본의|자의|타의|명의|고의|상의|하의|내의|모의|논의|토의|협의|질의|문의|편의|창의|취의)$/;
    if (
      last.length >= 2 &&
      adjModRe.test(last) &&
      !adjInNounExcludeRe.test(last) &&
      !adjHanNounExcludeRe.test(last) &&
      !adjJeokNounExcludeRe.test(last) &&
      !adjUnNounExcludeRe.test(last) &&
      !adjHalNounExcludeRe.test(last) &&
      !adjUiNounExcludeRe.test(last)
    ) {
      return '형용사';
    }

    // 동사
    const verbEndRe = /(?:하다|되다|시키다|지다|받다|나다|가다|오다|내다|두다|주다|치다|뜨다|쓰다|짓다|먹다|보다|잡다|들다|밀다|끌다|놓다|서다|살다|죽다|다)$/;
    const verbExcludeRe = /(?:바다|마다|사이다|판다|팬다)$/;
    if (last.length >= 2 && verbEndRe.test(last) && !verbExcludeRe.test(last)) {
      return '동사';
    }

    return '명사';
  }

  function buildPosMatchedMeaning(record) {
    if (!record) return '';
    const targetPosList = String(record.pos || '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    const sources = Array.isArray(record.sources) ? record.sources : [];
    const candidates = [];
    const fallbackMap = new Map();
    let seqCounter = 0;

    sources.forEach((src) => {
      const bookId = src.wordbookId || String(src.uploadOrder || '');
      const bookOrder = Number(src.uploadOrder || 0);
      const normSrcPos = normalizePosString(src.pos || '');
      const srcSinglePos = normSrcPos && !normSrcPos.includes(',') ? normSrcPos : '';
      const segments = parseTaggedMeaningSegments(src.meaning || '');

      segments.forEach((seg) => {
        const phrases = splitMeaningPhrases(seg.text);
        phrases.forEach((phrase) => {
          const text = phrase.replace(/\s+/g, ' ').trim();
          if (!text) return;
          const sig = text.replace(/[~.\s]+/g, '').toLowerCase();
          const seq = seqCounter++;
          const explicitPos = seg.pos || '';
          const inferredPos = classifyKoreanPhrasePos(text);

          candidates.push({
            text,
            sig,
            explicitPos,
            srcSinglePos,
            inferredPos,
            bookId,
            bookOrder,
            seq
          });

          if (!fallbackMap.has(sig)) {
            fallbackMap.set(sig, {
              text,
              bookIds: new Set([bookId]),
              bookOrder,
              seq
            });
          } else {
            const existing = fallbackMap.get(sig);
            existing.bookIds.add(bookId);
            if (bookOrder < existing.bookOrder) existing.bookOrder = bookOrder;
            if (seq < existing.seq) existing.seq = seq;
          }
        });
      });
    });

    const getTopFallback = (limit) => {
      const sorted = Array.from(fallbackMap.values()).sort((a, b) => {
        if (b.bookIds.size !== a.bookIds.size) return b.bookIds.size - a.bookIds.size;
        if (a.bookOrder !== b.bookOrder) return a.bookOrder - b.bookOrder;
        return a.seq - b.seq;
      });
      if (!sorted.length) return String(record.mergedMeaning || '').trim();
      return sorted.slice(0, limit).map((item) => item.text).join(', ');
    };

    if (!targetPosList.length) {
      return getTopFallback(2);
    }

    const pickForPos = (targetPos, maxCount) => {
      const aggMap = new Map();
      candidates.forEach((cand) => {
        let priority = 0;
        if (cand.explicitPos === targetPos) {
          priority = 1;
        } else if (!cand.explicitPos && cand.inferredPos === targetPos) {
          priority = 2;
        } else if (
          !cand.explicitPos &&
          cand.srcSinglePos === targetPos &&
          (
            !cand.inferredPos ||
            cand.inferredPos === targetPos ||
            (targetPos !== '명사' && targetPos !== '동사' && targetPos !== '형용사' && targetPos !== '부사')
          )
        ) {
          priority = 3;
        }

        if (!priority) return;

        if (!aggMap.has(cand.sig)) {
          aggMap.set(cand.sig, {
            text: cand.text,
            bookIds: new Set([cand.bookId]),
            bestPriority: priority,
            bookOrder: cand.bookOrder,
            seq: cand.seq
          });
        } else {
          const existing = aggMap.get(cand.sig);
          existing.bookIds.add(cand.bookId);
          if (priority < existing.bestPriority) existing.bestPriority = priority;
          if (cand.bookOrder < existing.bookOrder) existing.bookOrder = cand.bookOrder;
          if (cand.seq < existing.seq) existing.seq = cand.seq;
        }
      });

      return Array.from(aggMap.values())
        .sort((a, b) => {
          if (a.bestPriority !== b.bestPriority) return a.bestPriority - b.bestPriority;
          if (b.bookIds.size !== a.bookIds.size) return b.bookIds.size - a.bookIds.size;
          if (a.bookOrder !== b.bookOrder) return a.bookOrder - b.bookOrder;
          return a.seq - b.seq;
        })
        .slice(0, maxCount)
        .map((item) => item.text);
    };

    if (targetPosList.length === 1) {
      const pos = targetPosList[0];
      const matched = pickForPos(pos, 2);
      const body = matched.length ? matched.join(', ') : getTopFallback(2);
      return body ? `[${pos}] ${body}` : '';
    }

    const parts = [];
    targetPosList.forEach((pos) => {
      const matched = pickForPos(pos, 2);
      if (matched.length) {
        parts.push(`[${pos}] ${matched.join(', ')}`);
      }
    });

    return parts.length ? parts.join(' / ') : getTopFallback(2);
  }

  VC.PosEngine = {
    POS_ORDER,
    POS_SOURCE_PRIORITY,
    POS_SOURCE_LABELS,
    normalizePosString,
    isPosToken,
    extractPosFromMeaning,
    parseTaggedMeaningSegments,
    classifyKoreanPhrasePos,
    buildPosMatchedMeaning,
    lookupDict,
    inferPosFromKoreanMeaning,
    inferPosFromEnglishSuffix,
    mergePosValues,
    resolvePos
  };
})(typeof window !== 'undefined' ? window : globalThis);
