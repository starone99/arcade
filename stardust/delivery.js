'use strict';

const routes = [
  { name:'마을', target:120, payout:1, stops:['골목 빵집','언덕 천문대','등대집'], sign:'우체국 골목', zones:[.58,.58,.58] },
  { name:'해안', target:360, payout:3, stops:['조개 상점','갈매기 부두','우편선'], sign:'노을 해안', zones:[.58,.18,.42] },
  { name:'섬 일주', target:1200, payout:8, stops:['귤밭','풍차 언덕','섬 학교'], sign:'바람섬', zones:[.20,.62,.29] },
  { name:'밤하늘', target:3600, payout:18, stops:['구름역','고리별','달 우체국'], sign:'은하수 길', zones:[.40,.12,.60] }
];

const letters = [
  { id:'bread', from:'골목 빵집', writer:'햄스터 빵실', to:'수달 달랑에게', sign:'두 볼 가득, 햄스터 빵실', ink:'clay', condition:'마을 노선에서 빵집까지 배달하세요.',
    body:'달랑아, 소금빵 두 개 다 구웠어! 네가 돌아온단 소식은 볼주머니 깊숙이 숨겨 뒀지. 근데 네 아빠만 지나가면 오른쪽 볼이 자꾸 실룩해.' },
  { id:'stars', from:'언덕 천문대', writer:'부엉이 끔뻑', to:'등대 아래 둥돌 씨께', sign:'아직 왼눈은 뜬 부엉이 끔뻑', ink:'night', condition:'금빛에 3번 연속 맞혀 특급 배달을 보내세요.',
    body:'오른눈을 감자 바다에서 반짝, 반짝, 반짝. 왼눈을 감자 등대 밑에서도 세 번. 두 눈을 다 감았을 때 무슨 일이 있었는지 혹시 아십니까?' },
  { id:'keeper', from:'등대지기', writer:'수달 둥돌', to:'우리 달랑이 보아라', sign:'등대 밑에서, 아빠 수달 둥돌', ink:'blue', condition:'마을 노선 120통을 완주하세요.',
    body:'열쇠는 다리 밑에 매뒀다. 또 물속을 다 뒤질까 봐 적는다. 배를 하늘로 하고 둥둥 떠 봐라. 네 코끝에 빨간 리본이 닿을 게다.' },
  { id:'shell', from:'조개 상점', writer:'소라게 또각', to:'갈매기 끼룩 단골님께', sign:'집도 같이 가는 소라게 또각', ink:'clay', condition:'해안 노선에서 조개 상점까지 배달하세요.',
    body:'줄무늬 소라, 빌려 드립지요. 다만 안에서 똑똑 소리가 나면 잠깐 내려놔 주세요. 그게 제 집이라서요. 저녁엔 저도 산책을 좀 해야지요.' },
  { id:'gull', from:'갈매기 부두', writer:'갈매기 끼룩', to:'나래 누나만 읽어!', sign:'아직 솜털인 갈매기 끼룩', ink:'blue', condition:'준비 세 칸을 채우고 함께 배달하세요.',
    body:'나 어제 딱 요만큼 날았어. 조개 한 알만큼! 웃지 마. 세로로 세운 조개야. 누나가 보내 준 파란 깃털 하나만 더 있으면 배까지 갈 수 있을 텐데.' },
  { id:'flight', from:'섬마을 우편선', writer:'펠리컨 넙죽', to:'갈매기 남매 끼룩과 나래에게', sign:'부리 닫고 출항! 펠리컨 넙죽', ink:'blue', condition:'해안 노선 360통을 완주하세요.',
    body:'오늘 갑판은 맞바람. 날갯짓 연습을 허가한다. 풍덩할 것 같으면 아래를 보라. 선장이 부리를 쩍 벌리고 따라갈 테니. 단, 물고기는 탑승 금지.' },
  { id:'fruit', from:'귤밭 나무 구멍', writer:'다람쥐 톨할매', to:'볼 한쪽만 통통한 우리 알밤아', sign:'귤밭 다람쥐 톨할매가', ink:'leaf', condition:'섬 일주 노선에서 귤밭까지 배달하세요.',
    body:'섬 지도가 필요하다기에 귤 한 알 넣었다. 꼭지부터 돌돌 까 보거라. 길이 끊긴 데가 있거든 그건 할미가 겨울에 숨겨 둔 도토리를 파낸 자리다.' },
  { id:'mill', from:'풍차 언덕', writer:'딱따구리 딱콩', to:'섬 학교 비행기 접는 녀석들아', sign:'딱딱, 딱따구리 딱콩', ink:'leaf', condition:'한 근무에서 인주와 자전거를 각각 3번 강화하세요.',
    body:'딱딱딱. 멀쩡한 나무. 통통통. 속이 빈 나무. 휘이잉? 이건 처음 듣는데! 부리 넣은 구멍에서 달 냄새 나는 바람이 불어온다. 비행기 얼른 가져와!' },
  { id:'school', from:'섬 학교', writer:'다람쥐 알밤', to:'달에 사는 긴 귀님께', sign:'꼬리 반장 다람쥐 알밤 올림', ink:'clay', condition:'섬 일주 노선 1,200통을 완주하세요.',
    body:'달한테 물어볼 게 있어서 종이비행기를 띄워요. 꼬리 든 친구가 열, 가시를 잔뜩 세운 선생님이 하나. 다들 궁금하대요. 질문은 날개 안에 써 뒀어요.' },
  { id:'cloud', from:'구름역', writer:'두루미 길쭉', to:'섬 학교 솔솔 선생님께', sign:'목을 길게 빼고, 두루미 길쭉', ink:'night', condition:'밤하늘 노선에서 구름역까지 배달하세요.',
    body:'종이 승객 한 분, 막차를 놓치셨습니다. 해서 제 부리 끝에 잠시 앉혀 드렸지요. 목을 쭉 펴니 다음 역이길래 거기서 내려 드렸습니다.' },
  { id:'planet', from:'고리별 화실', writer:'카멜레온 오팔', to:'달 우체국 초승 님께', sign:'아직 꼬리는 빨간 카멜레온 오팔', ink:'plum', condition:'금빛 도장을 6회 연속 찍으세요. 설정에서 도장을 예약할 수 있어요.',
    body:'왼눈은 보라색 고리를, 오른눈은 하얀 비행기를 따라갔어요. 꼬리 끝만 새빨개졌네요. 날개 밑에 조그만 하트가 숨어 있나 봐요.' },
  { id:'moon', from:'달 우체국', writer:'달토끼 초승', to:'섬 학교의 꼬리 열 개와 가시 한 뭉치에게', sign:'두 귀 모아, 달토끼 초승 드림', ink:'night', condition:'밤하늘 노선 3,600통을 완주하세요.',
    body:'“달도 쉬는 날이 있나요?” 왼귀로 한 번, 오른귀로 한 번 읽어 보았습니다. 두 귀 모두 쉬고 싶다네요. 초하루에는 달을 잠깐 꺼 두기로 했습니다.' }
];

const starTrips = [
  { route:0, target:10800, name:'숲', sign:'반딧불 숲', stops:['이슬잎','버섯집','유리 온실'], zones:[.55,.34,.16] },
  { route:1, target:16800, name:'바다', sign:'고래 바다', stops:['소라섬','산호등','고래섬'], zones:[.22,.57,.22] },
  { route:2, target:25200, name:'산길', sign:'단풍 산길', stops:['밤나무','돌다리','단풍역'], zones:[.14,.35,.59] },
  { route:3, target:36000, name:'설원', sign:'눈꽃 마을', stops:['눈사람','전나무','시계탑'], zones:[.37,.58,.18] },
  { route:1, target:48600, name:'축제', sign:'구름 축제', stops:['풍선 가게','솜사탕집','관람차'], zones:[.54,.17,.54] },
  { route:2, target:63000, name:'사막', sign:'노을 사막', stops:['선인장','샘터','열기구'], zones:[.25,.51,.37] },
  { route:3, target:81000, name:'북극', sign:'오로라 만', stops:['얼음굴','별등대','별빛 산장'], zones:[.59,.15,.37] }
];
const starEffects = {
  wide:{effect:'금빛 구간이 넓어져요', width:.40},
  auto:{effect:'리트리버의 자동 배달량 2배', auto:2},
  express:{effect:'특급 배달에 자동 9회분 추가', express:9},
  coins:{effect:'편지 한 통에 수당 2냥', income:2},
  pair:{effect:'함께 배달로 자동 15회분 추가', partner:15},
  seal:{effect:'몰티즈의 도장 배달량 2배', stamp:2},
  both:{effect:'두 우체부의 배달량 모두 2배', stamp:2, auto:2},
  lantern:{effect:'경유지 도착 후 첫 도장 금빛 확정', stopGold:true},
  breeze:{effect:'금빛 어디든 함께 배달 +1칸', chargeOnGold:true}
};
const starSeasons = [
  ['wide','auto','express','coins','pair','seal','both'],
  ['lantern','pair','auto','seal','breeze','both','express'],
  ['breeze','wide','seal','lantern','auto','express','both']
];
const tripOf = stars => starTrips[stars % starTrips.length];
const rounds = stars => Math.floor(stars / starTrips.length);
const effectOf = stars => starEffects[starSeasons[rounds(stars) % starSeasons.length][stars % starTrips.length]];
const starPayout = stars => 24 + (stars % starTrips.length) * 6;
const starTarget = stars => tripOf(stars).target + 84000 * rounds(stars);

// Each place has three positions for the gold zone. Goals keep growing
// across laps and stay divisible by three (stops) and by 100 (bonuses).
const diveZones = [
  [.47,.36,.25], [.26,.48,.62], [.56,.20,.44], [.16,.40,.60],
  [.57,.31,.14], [.22,.58,.23], [.46,.15,.52], [.61,.13,.37]
];
// Region 1 keeps the original trench fields so a pre-expansion save can
// resume even between finishing a shift and choosing the next destination.
const outpostRules = [
  null,
  {name:'등불해구', base:270000, step:18000, stamps:32},
  {name:'이슬정원', base:432000, step:21000, stamps:48},
  {name:'빙하역', base:450000, step:24000, stamps:48, perk:{auto:2}},
  {name:'구름군도', base:468000, step:24000, stamps:48},
  {name:'빗소리밀림', base:486000, step:27000, stamps:48, perk:{width:.40, stopGold:true}}
];
const otherOutposts = [2,3,4,5];
const regionOf = state => state.dive ? state.region || 1 : 0;
const visits = (state, r = regionOf(state)) => r===1 ? state.dives : state.regionVisits?.[r-2] ?? 0;
const diveLeg = state => visits(state,regionOf(state) || 1) % diveZones.length;
const regionTarget = (r,n) => outpostRules[r].base + outpostRules[r].step * n;
const regionPayout = (r,n) => outpostRules[r].stamps + 4 * (n % diveZones.length);
const diveTarget = n => regionTarget(1,n);
const divePayout = n => regionPayout(1,n);
const perk = state => state.tour ? effectOf(state.stars) : outpostRules[regionOf(state)]?.perk ?? null;
const targetOf = state => state.dive ? regionTarget(regionOf(state),visits(state)) :
  state.tour ? starTarget(state.stars) : routes[state.route].target;
const payoutOf = state => state.dive ? regionPayout(regionOf(state),visits(state)) :
  state.tour ? starPayout(state.stars) : routes[state.route].payout;
const lightBonus = state => regionOf(state)===1 ? targetOf(state) / 100 * 3 : 0;
const dewBonus = state => regionOf(state)===2 ? targetOf(state) / 100 * 4 : 0;
const cloudBonus = state => regionOf(state)===4 ? targetOf(state) / 100 * 2 : 0;
const completedStars = state => state.stars + Number(state.tour && state.mail === targetOf(state));
// Include a finished shift immediately. Commit its counter only on departure,
// so saving, reopening a letter and changing the preview cannot double count it.
const completedRegion = (state, r = regionOf(state)) =>
  visits(state,r) + Number(state.dive && regionOf(state)===r && state.mail===targetOf(state));
const unlockedRegion = (state, r = regionOf(state)) => Math.min(completedRegion(state,r), diveZones.length);
const completedDives = state => completedRegion(state,1);
const canDive = state => completedStars(state) >= starStories.length;
const unlockedDives = state => unlockedRegion(state,1);
const canVisit = (state,r) => canDive(state) &&
  (r===1 || (otherOutposts.includes(r) && completedDives(state)>=diveZones.length));
const bookmarkOf = (state,r) => r===1 ? state.divePage : state.regionPages?.[r-2] ?? null;

function markRegion(state,r,index) {
  if (!canVisit(state,r) || !Number.isInteger(index) || index<0 || index>=unlockedRegion(state,r)) return false;
  if (r===1) state.divePage = index;
  else state.regionPages[r-2] = index;
  return true;
}

const storyBooks = ['별의 주소','길고 긴 목도리','소리를 담는 소포'];
const starStories = [
  {title:'화분에서 난 빛', writer:'청개구리 퐁당', to:'고래섬 물뿜이에게', sign:'연잎 아래 청개구리 퐁당', ink:'leaf',
    body:'반딧불인 줄 알고 혀를 쏙 내밀었는데, 아이쿠. 별이 혀끝에 붙었어! 화분에서 싹튼 별이 집에 가고 싶대. 바다에 비치는 별 중에 얘네 집도 있을까?'},
  {title:'등에 쓴 주소', writer:'고래 물뿜', to:'단풍역 드릉이 앞으로', sign:'숨 한 번 크게, 고래 물뿜', ink:'blue',
    body:'내 등에다 집을 그려 보랬지. 빨간 지붕까지는 간질간질 참았거든? 굴뚝을 그리다 그만 숨구멍을 콕! 푸아아. 그쪽 단풍나무에 별 하나 안 걸렸어?'},
  {title:'세모난 지붕', writer:'멧돼지 드릉', to:'눈꽃 마을 시계탑으로', sign:'킁킁, 멧돼지 드릉', ink:'clay',
    body:'단풍잎 더미에서 짠내가 나길래 코로 들춰 봤소. 별이 하나 나왔지 뭐요. 집 냄새를 물으니 저녁 여섯 시 냄새라는데, 그게 무슨 냄새요?'},
  {title:'저녁 여섯 시', writer:'뻐꾸기 똑딱', to:'관람차 위 빼꼼 님께', sign:'여섯 번만 우는 뻐꾸기 똑딱', ink:'night',
    body:'다섯 번 울 때까진 얌전히 제 둥지에 있었습니다. 여섯 번째에 알처럼 톡 깨더니 환해지더군요. 집에 불 켤 시간이래요. 불 꺼진 빨간 지붕이 보이십니까?'},
  {title:'한 바퀴만 더', writer:'기린 빼꼼', to:'노을호 살랑아, 위를 봐!', sign:'목이 살짝 꼬인 기린 빼꼼', ink:'clay',
    body:'맨 꼭대기 칸에 별을 태웠어. 난 아래서 목만 쭉! 북쪽에 빨간 지붕 하나 보여. 근데 별이 한 바퀴 더 타재. 오는 칸마다 코를 맞대 줬더니 그게 재밌나 봐.'},
  {title:'북쪽으로 부탁해요', writer:'사막여우 살랑', to:'빨간 지붕 산장, 들리나요?', sign:'두 귀 활짝, 사막여우 살랑', ink:'blue',
    body:'왼귀엔 모래바람. 오른귀엔 누가 눈밭에서 발을 동동 구르는 소리. 노을호는 오른쪽으로 틀게요. 마중 나온 친구, 조금만 더 구르세요. 그 소리 따라갈게요.'},
  {title:'첫 번째로 켜는 불', writer:'순록 가지', to:'연잎 밑의 퐁당이에게', sign:'눈 쌓인 산장에서 순록 가지', ink:'leaf',
    body:'잘 왔단다. 해 질 무렵이면 내 뿔을 한 칸씩 밟고 지붕에 오르는 녀석이야. 오늘은 얼마나 서두르는지, 아직 왼쪽 뿔에 있는데 벌써 산 아래가 다 환하구나.'},

  {title:'끝을 잡아 줘', writer:'양 몽실', to:'산호초의 꼬물이에게', sign:'한 뭉치 가벼워진 양 몽실', ink:'plum',
    body:'별등대가 춥다기에 내 겨울털로 목도리를 뜨려던 참이네. 아차차, 바람에 실 한 올이 바다까지 풀려 갔어. 난 이쪽 끝을 물었으니 그쪽 끝 좀 잡아 주겠나?'},
  {title:'바다 밑의 매듭', writer:'문어 꼬물이', to:'돌다리 빨래터의 쓱싹에게', sign:'한 팔은 편지 쓰는 문어 꼬물이', ink:'blue',
    body:'한 팔로 잡고, 두 팔로 풀고, 네 팔로 감았어요. 가만, 그럼 남는 팔이 하나인데 지금 그 팔로 편지를 쓰고 있잖아요? 대체 누가 내 등을 긁어 주고 있지?'},
  {title:'다리 위의 두 코', writer:'라쿤 쓱싹', to:'전나무 사이 코코 선생님께', sign:'앞발이 근질근질한 라쿤 쓱싹', ink:'leaf',
    body:'젖은 실을 딱 두 번만 비비려고 했어요. 진짜예요. 근데 빼 보니 앞발이 쏙 들어가는 주머니가 생겼어요. 반대쪽도 해 봤는데 또 오른발 거예요.'},
  {title:'전나무의 답장', writer:'거미 코코', to:'앞발이 바쁜 쓱싹에게', sign:'가지 사이에서 거미 코코', ink:'leaf',
    body:'풀지 말고 두렴. 나도 첫 거미줄에 구멍이 여덟 개나 났단다. 아침에 보니 그 자리마다 이슬이 하나씩 열렸지. 네 주머니엔 뭐가 들어올까?'},
  {title:'분홍색 한 줄', writer:'알파카 후와', to:'샘터의 봉봉 씨에게', sign:'콧김 한 바퀴, 알파카 후와', ink:'clay',
    body:'제 앞머리 한 올이 솜사탕에 섞였나 봐요. 아무리 먹어도 안 줄어서 알았죠. 어라? 그럼 목도리에 넣은 이 분홍 실은… 비 오기 전에 얼른 펴 주세요!'},
  {title:'너무 긴가 봐', writer:'낙타 봉봉', to:'북쪽 바다 별등대 앞', sign:'두 혹 사이에서 낙타 봉봉', ink:'blue',
    body:'앞혹에 걸었다. 뒷혹에 걸었다. 해 질 때까지 빙빙 감았다. 아직 끝이 안 보인다. 이 목도리 두를 녀석, 대체 목이 얼마나 굵은 거냐.'},
  {title:'등대도 추워', writer:'물범 둥실', to:'첫 실을 내준 몽실 어르신께', sign:'바위 위 물범 둥실 올림', ink:'night',
    body:'우리 별등대에 꼭 맞아요. 바람만 불면 달달 떨던 유리가 조용해졌어요. 아래쪽에 주머니 두 개를 내 주셨더군요. 저녁마다 거기 지느러미를 넣고 노을을 봅니다.'},

  {title:'텅 빈 상자', writer:'달팽이 또르르', to:'소라섬 부엌의 찰칵에게', sign:'잎맥 세 칸째, 달팽이 또르르', ink:'leaf',
    body:'섬 학교에서 밤에만 들리는 소리를 모은대. 잎 끝까지 기어가서 이슬이 떨어지는 소리를 담았어. 한 방울 더 받으러 돌아섰는데… 벌써 아침이네.'},
  {title:'파도 한 숟갈', writer:'꽃게 찰칵', to:'단풍 숲 밤나무 밑 우적 형님께', sign:'옆걸음 두 걸음, 꽃게 찰칵', ink:'blue',
    body:'왼쪽 집게로 파도 끝을 살짝 집고 오른쪽으로 싹둑! 딱 한 숟갈씩 담았어요. 뚜껑을 비스듬히 여세요. 한꺼번에 쏟아지면 식탁이 밀물이에요.'},
  {title:'토독, 와그작', writer:'곰 우적', to:'눈밭 지키는 사뿐이에게', sign:'입가에 밤가루 묻은 곰 우적', ink:'clay',
    body:'토독은 밤 떨어지는 소리요. 와그작은, 흠, 숲에선 흔히 나는 소리요. 그 뒤에 꼬르륵은 못 들었겠지? 상자에서 배를 한참 떼고 있었는데.'},
  {title:'아무 소리 없는 눈', writer:'북극여우 사뿐', to:'구름 축제의 뽁이에게', sign:'발끝으로 쓴 북극여우 사뿐', ink:'night',
    body:'쉿. 눈 위를 천 걸음이나 걸었는데 아무것도 안 담겼어. 발밑에 털이 너무 보송해서 그런가 봐. 대신 잠깐 꼬리에 코를 묻었을 때 난 소리가 하나 들어갔어.'},
  {title:'작아지는 웃음', writer:'복어 뽁', to:'밤에 피는 꽃을 기다리는 소록에게', sign:'아직 반쯤 부푼 복어 뽁', ink:'clay',
    body:'풍선들 틈에 둥둥 떠서 누가 날 찾나 기다렸지. 한참을 못 찾더라? 킥, 한 번 웃었더니 피유우우. 들킨 건 나 하나인데 왜 다들 배가 빵빵해졌지?'},
  {title:'쉿, 피고 있어', writer:'나방 소록', to:'얼음굴 천장의 울림이에게', sign:'달빛에 날개 말리는 나방 소록', ink:'plum',
    body:'꽃이 열리는 소리를 담으려고 밤새 날개를 접고 있었어. 딱 한 번 살짝 떨었는데 그새 피었지 뭐야. 꽃이 들은 내 소리도 괜찮다면 이대로 보낼게.'},
  {title:'제일 좋아하는 소리', writer:'박쥐 울림', to:'섬 학교 친구들, 거꾸로 읽어 줘!', sign:'천장에 매달린 박쥐 울림', ink:'blue',
    body:'얼음굴에서 상자한테 물어봤어. 무슨 소리가 제일 좋았어? 내 메아리가 채 오기도 전에 안에서 대답하더라. “다 왔어?” 다들 목소리를 조금씩 넣어 뒀구나!'}
];
const unlockedStories = state => Math.min(completedStars(state), starStories.length);

const diary = [
  { id:'keeper', from:'소금빵 두 개', writer:'수달 달랑', hint:'마을 노선을 완주하세요.',
    art:'빨간 등대가 보이는 창가에 소금빵 두 개, 서로 다른 머그잔과 빨간 리본 열쇠가 놓여 있다.',
    body:'바다에 등을 대고 누워 아빠랑 나란히 배에 빵을 하나씩 올렸다. 파도 한 번에 서로의 빵이 바뀌었다.\n아빠가 슬쩍 꼬리를 저었다. 또 바뀌었다. 셋째 번엔 내가 먼저 저었다.' },
  { id:'flight', from:'바람 한 칸', writer:'갈매기 나래', hint:'해안 노선을 완주하세요.',
    art:'우편선 난간에 푸른 손잡이 종, 나란히 놓인 배표 두 장과 푸른 깃털이 있다.',
    body:'끼룩이랑 난간에 나란히 앉았다. 바람에 녀석이 한 뼘 떠올랐다.\n“누나, 방금 배가 내려갔지?” 응. 내일은 배가 조금 더 내려가겠네.' },
  { id:'school', from:'달까지 부탁해', writer:'고슴도치 솔솔', hint:'섬 일주 노선을 완주하세요.',
    art:'귤밭의 우편함 옆 바람개비가 돌고 종이비행기가 저녁 하늘로 날아간다.',
    body:'등에 꽂힌 종이비행기를 한 대씩 날려 줬다. 다 갔다고 생각하고 몸을 동그랗게 말았는데 바스락.\n내 소원도 하나 쓰라고 빼 둔 종이였다.' },
  { id:'moon', from:'초승달 우편함', writer:'두더지 땅콩', hint:'밤하늘 노선을 완주하세요.',
    art:'분홍 구름 위로 열차가 달리고 하트가 그려진 종이비행기가 초승달에 걸렸다.',
    body:'깜깜한 굴에서 앞발을 레일에 댔다. 달에 편지가 닿으면 꼭 알려 달랬거든.\n사각, 사각. 답장을 쓰는 소리까지 발톱 끝에 고스란히 전해졌다.' },
  { id:'bundle', from:'빨랫줄 전시회', writer:'햄스터 빵실', hint:'답장 12통을 모두 모으세요.',
    art:'영업을 마친 빵집 창가에 등대와 유성, 고리별이 그려진 엽서들이 빨랫집게로 걸려 있다.',
    body:'열두 장 다 걸었는데 자꾸 한 장만 축축해져. 범인은 나야.\n귤 그림만 보면 입에 침이 고이는데, 왜 꼭 그걸 볼주머니에 넣고 집에 가는 걸까?' },
  { id:'dawn', from:'우체국의 첫 휴일', writer:'달토끼 초승', hint:'답장 12통을 모으고 북두칠성을 완성하세요.',
    art:'별이 보이는 달 우체국 다락방에 노란 이불이 깔려 있고 베개에는 별무늬 수면 모자가 놓여 있다.',
    body:'왼귀를 접어 베개로 썼다. 오른귀는 혹시 편지가 올까 봐 세워 뒀다.\n아침에 보니 두 귀 다 베개 밑에 있었다. 푹 잤다.' }
];

function availablePages(state) {
  const complete = state.letters.length === letters.length;
  return diary.filter(entry => {
    if (entry.id === 'dawn') return complete && completedStars(state) >= starTrips.length;
    if (entry.id === 'bundle') return complete;
    return state.letters.includes(entry.id);
  });
}

// Every row ends in a keepsake shared by the whole set. Nothing needs to
// be claimed, so unopened mail and saves from before the drawer both count.
function pocketRows(state) {
  const rows = routes.map((_, route) => letters.slice(route * 3, route * 3 + 3)
    .map(({id}) => state.letters.includes(id) ? id : null));
  const pages = unlockedStories(state);
  storyBooks.forEach((_, volume) => {
    rows.push(starTrips.map((_, place) => {
      const page = volume * starTrips.length + place;
      return page < pages ? 'star-' + page : null;
    }));
  });
  return rows.map((keys, index) => [...keys, keys.every(Boolean) ? 'bundle-' + index : null]);
}

const cycleMs = 2000;
const stampRecoveryMs = 480;
const expressBatches = state => perk(state)?.express ?? 3;
const partnerBatches = state => perk(state)?.partner ?? 5;
const goldMultiplier = 3;
const maxCharge = 3;
const canAimStar = state => state.shifts > 0 && !state.together && state.charge < maxCharge && !perk(state)?.chargeOnGold;
const goldWidth = state => perk(state)?.width ?? .26;
const stampFactor = state => perk(state)?.stamp ?? 1;
const autoFactor = state => perk(state)?.auto ?? 1;
const nowStamp = state => (3 + 2 * (state.wand + state.seal)) * stampFactor(state);
const nowAuto = state => (1 + state.bag + state.wheel) * autoFactor(state);
const partnerGain = state => nowAuto(state) * partnerBatches(state) + dewBonus(state);
const costOf = (state, id) => 8 * (1 + state[id]) + 4 * Math.max(0, state[id] - 2) * (state[id] - 1);
const plans = ['manual', 'wand', 'bag', 'both'];
function outpostLetter(state) {
  const r = regionOf(state);
  return (r===1 ? deepLetters : regionLetters(r))[diveLeg(state)];
}
function routeOf(state) {
  if (!state.dive) return state.tour ? tripOf(state.stars) : routes[state.route];
  const r = regionOf(state);
  const letter = outpostLetter(state);
  const zones = diveZones[(diveLeg(state) + (r-1)*3) % diveZones.length];
  return {name:outpostRules[r].name, sign:letter.from, stops:letter.stops, zones, depth:letter.depth};
}
// After the third book, the same residents receive visits again. Only
// the name cycles. Collected stories and the bookmark never wrap around.
const recipientOf = state => state.dive ? outpostLetter(state).writer : state.tour
  ? starStories[state.stars % starStories.length].writer
  : letters[state.route * 3 + 2].writer;
const legOf = state => Math.min(2, Math.floor(state.mail / (targetOf(state) / 3)));

function initial(time = Date.now()) {
  return {
    mail:0, coins:0, wand:0, bag:0, seal:0, wheel:0, streak:0, charge:0, together:false,
    time, started:time, duration:null, best:{}, route:0, unlocked:0, shifts:0, letters:[], unread:[], plan:'manual',
    tour:false, stars:0, seen:[], storyPage:null, favorite:null,
    dive:false, dives:0, divePage:null, introLevel:0,
    region:0, regionVisits:otherOutposts.map(()=>0), regionPages:otherOutposts.map(()=>null)
  };
}

function collect(state, id) {
  if (state.dive || state.letters.includes(id)) return;
  state.letters.push(id);
  state.unread.push(id);
}

function restore(record, time = Date.now()) {
  const state = initial(time);
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Invalid shift');
  for (const field of Object.keys(state)) if (Object.hasOwn(record, field)) state[field] = record[field];
  if (!Object.hasOwn(record,'region')) state.region = state.dive ? 1 : 0;
  const whole = value => Number.isSafeInteger(value) && value >= 0;
  const fields = ['mail','coins','wand','bag','seal','wheel','streak','time','charge','route','unlocked','shifts','stars','dives'];
  if (!whole(record.mail) || !whole(record.time)
      || !fields.every(field => whole(state[field])) || !routes[state.route] || !routes[state.unlocked]
      || typeof state.tour !== 'boolean' || (state.tour && tripOf(state.stars).route !== state.route)
      || !Number.isSafeInteger(starTarget(state.stars) * 2 + 16)
      || typeof state.dive !== 'boolean' || (state.tour && state.dive)
      || !whole(state.region) || state.region >= outpostRules.length || state.dive !== (state.region>0)
      || !Array.isArray(state.regionVisits) || state.regionVisits.length !== otherOutposts.length
      || !otherOutposts.every(r => whole(state.regionVisits[r-2]) && Number.isSafeInteger(regionTarget(r,visits(state,r)) + 16))
      || ((state.region>1 || state.regionVisits.some(n=>n>0)) && state.dives < diveZones.length)
      || ((state.dive || state.dives > 0) && state.stars < starStories.length)
      || !Number.isSafeInteger(diveTarget(state.dives) + 16)
      || state.mail > targetOf(state) || state.charge > maxCharge || typeof state.together !== 'boolean'
      || !plans.includes(state.plan) || !Number.isSafeInteger(nowStamp(state) * 5 + nowAuto(state) * 5 + 5)
      || !Number.isSafeInteger(costOf(state,'bag')) || !Number.isSafeInteger(costOf(state,'wand'))) throw new Error('Invalid shift');
  state.shifts = record.shifts ?? state.seal + state.wheel;
  state.regionVisits = [...state.regionVisits];
  state.regionPages = otherOutposts.map(r => {
    const page = Array.isArray(record.regionPages) ? record.regionPages[r-2] : null;
    return whole(page) && page<unlockedRegion(state,r) ? page : null;
  });
  // Old saves that already have progress never replay the opening.
  if (state.shifts || state.route || state.tour || state.dive || state.mail===targetOf(state) ||
      !whole(record.introLevel) || record.introLevel>4) {
    state.introLevel = (state.shifts || state.route || state.tour || state.dive || state.mail || state.wand || state.bag) ? 4 : 0;
  }
  if (state.mail>=40 && !state.introLevel) state.introLevel = 1;
  const cleared = state.mail === targetOf(state);
  state.unlocked = canDive(state) ? routes.length - 1 :
    Math.max(state.unlocked, state.shifts ? 1 : 0, Math.min(routes.length - 1, state.route + Number(cleared)));
  state.started = whole(record.started) ? Math.min(time, record.started) : null;
  state.duration = cleared && whole(record.duration) ? record.duration : null;
  state.time = Math.min(state.time, time);
  state.best = {};
  routes.forEach((_, i) => {
    if (whole(record.best?.[i])) state.best[i] = record.best[i];
  });
  const filtered = (list, entries) => list.filter(id => Array.isArray(entries) && entries.includes(id));
  state.letters = filtered(letters.map(item => item.id), record.letters);
  state.unread = filtered(state.letters, record.unread);
  if (state.shifts) {
    collect(state, 'bread');
    collect(state, 'keeper');
  }
  if (state.mail >= targetOf(state) / 3) collect(state, letters[3 * state.route].id);
  if (cleared) collect(state, letters[3 * state.route + 2].id);
  if (state.streak >= 3) collect(state, 'stars');
  if (state.streak >= 6) collect(state, 'planet');
  if (state.wand >= 3 && state.bag >= 3) collect(state, 'mill');
  state.seen = filtered(availablePages(state).map(page => page.id), record.seen);
  if (!whole(state.storyPage) || state.storyPage >= unlockedStories(state)) state.storyPage = null;
  if (!whole(state.divePage) || state.divePage >= unlockedDives(state)) state.divePage = null;
  if (typeof state.favorite !== 'string' || !pocketRows(state).flat().includes(state.favorite)) state.favorite = null;
  return state;
}

function credit(state, amount, time) {
  const target = targetOf(state);
  const previous = state.mail;
  const gain = Math.min(amount, target - previous);
  if (gain <= 0) return null;
  state.mail += gain;
  // Waiting at the counter can reach the bakery. Don't teach all controls at once.
  if (state.mail >= target) state.introLevel = 4;
  else if (state.mail >= 40 && !state.introLevel) state.introLevel = 1;
  state.coins += gain * (perk(state)?.income ?? 1);
  const passed = [];
  for (const index of [0, 1]) {
    const threshold = (index + 1) * target / 3;
    if (previous < threshold && state.mail >= threshold) {
      state.coins += 8;
      passed.push(index);
      if (perk(state)?.stopGold) state.together = true;
      if (index === 0) collect(state, letters[state.route * 3].id);
    }
  }
  const done = state.mail === target;
  if (done) {
    collect(state, letters[state.route * 3 + 2].id);
    state.unlocked = Math.max(state.unlocked, Math.min(routes.length - 1, state.route + 1));
    if (state.started !== null) {
      state.duration = Math.max(0, time - state.started);
      if (!state.tour && !state.dive) state.best[state.route] = Math.min(state.best[state.route] ?? Infinity, state.duration);
    }
    state.streak = 0;
    state.together = false;
    state.charge = 0;
  }
  const spent = done ? 0 : supply(state);
  return {gain, passed, done, spent};
}

function advance(state, time) {
  const limit = targetOf(state);
  if (state.mail === limit) return null;
  if (state.time > time) state.time = time;
  let left = Math.floor((time - state.time) / cycleMs);
  if (left < 1) return null;
  const summary = {gain:0, passed:[], done:false, spent:0};
  while (left > 0 && state.mail < limit) {
    const batch = nowAuto(state);
    let count = Math.min(left, Math.ceil((limit - state.mail) / batch));
    if (state.plan !== 'manual') {
      const toStop = (legOf(state) + 1) * limit / 3 - state.mail;
      const toGear = (costOf(state, nextItem(state)) - state.coins) / (perk(state)?.income ?? 1);
      count = Math.min(count, Math.max(1, Math.ceil(Math.min(toStop, toGear) / batch)));
    }
    state.time += count * cycleMs;
    state.charge = Math.min(maxCharge, state.charge + count);
    const result = credit(state, count * batch, state.time);
    summary.gain += result.gain;
    summary.spent += result.spent;
    summary.passed.push(...result.passed);
    summary.done = result.done;
    left -= count;
  }
  return summary;
}

function previewStamp(state, gold, amount = nowStamp(state)) {
  const streak = gold ? state.streak + 1 : 0;
  const express = streak > 0 && streak % 3 === 0;
  const multiplier = streak > 1 ? 5 : gold ? goldMultiplier : 1;
  const light = express ? lightBonus(state) : 0;
  const cloud = streak > 0 && streak % 2 === 0 ? cloudBonus(state) : 0;
  const gain = amount * multiplier + Math.min(5, Math.max(0, streak - 1)) +
    (express ? expressBatches(state) * nowAuto(state) : 0) + light + cloud;
  return {streak, express, gain, light, cloud};
}

function stampMail(state, hit, time, center = false) {
  if (state.mail === targetOf(state)) return null;
  if (state.introLevel < 3 || (state.introLevel === 3 && state.mail >= 40)) state.introLevel++;
  const assisted = state.together;
  const gold = hit || assisted;
  const charged = gold && state.charge < maxCharge && (perk(state)?.chargeOnGold || (center && canAimStar(state)));
  if (charged) state.charge++;
  const preview = previewStamp(state, gold);
  state.streak = preview.streak;
  state.together = false;
  if (preview.express) collect(state, 'stars');
  if (state.streak === 6) collect(state, 'planet');
  return {...credit(state, preview.gain, time), gold, assisted, charged,
    express:preview.express, light:preview.light, cloud:preview.cloud};
}

function partnerMail(state, time) {
  if (state.charge < maxCharge || state.mail === targetOf(state)) return null;
  state.introLevel = Math.max(2,state.introLevel);
  state.charge = 0;
  state.together = true;
  collect(state, 'gull');
  return credit(state, partnerGain(state), time);
}

function buy(state, id) {
  if (!['wand','bag'].includes(id) || state.mail === targetOf(state) || state.coins < costOf(state, id)) return false;
  state.coins -= costOf(state, id);
  state[id]++;
  state.introLevel = Math.max(2,state.introLevel);
  if (state.wand >= 3 && state.bag >= 3) collect(state, 'mill');
  return true;
}

function nextItem(state) {
  return state.plan === 'both' ? (state.wand <= state.bag ? 'wand' : 'bag') : state.plan;
}

function supply(state) {
  const before = state.coins;
  if (state.plan !== 'manual') {
    while (buy(state, nextItem(state))) {}
  }
  return before - state.coins;
}

function nextShift(state, id, route, time, split) {
  if (state.mail !== targetOf(state) || !['seal','wheel','split'].includes(id) || !Number.isInteger(route)) return null;
  const tour = route === routes.length;
  const region = Math.max(0, route - routes.length);
  const dive = region > 0;
  if (dive && !canVisit(state,region)) return null;
  if (tour && !state.letters.includes('moon') && !canDive(state)) return null;
  if (!dive && !tour && (!routes[route] || route > state.unlocked)) return null;
  const payout = payoutOf(state);
  if (id === 'split' && (!Number.isInteger(split) || split < 1 || split >= payout)) return null;
  const stamps = id === 'split' ? split : id === 'seal' ? payout : 0;
  const stars = completedStars(state);
  const next = {
    ...initial(time), route:dive ? routes.length - 1 : tour ? tripOf(stars).route : route,
    unlocked:state.unlocked, shifts:state.shifts + 1,
    tour, stars, together:rounds(stars) > 0, storyPage:state.storyPage, favorite:state.favorite,
    dive, dives:completedDives(state), divePage:state.divePage, introLevel:4,
    region, regionVisits:otherOutposts.map(r=>completedRegion(state,r)),
    regionPages:otherOutposts.map(r=>bookmarkOf(state,r)),
    seal:state.seal + stamps, wheel:state.wheel + payout - stamps,
    best:{...state.best}, letters:[...state.letters], unread:[...state.unread], seen:[...state.seen],
    coins:state.letters.length === letters.length ? 8 : 0, plan:state.plan
  };
  supply(next);
  return next;
}

function idleDuration(state) {
  const remaining = targetOf(state) - state.mail;
  if (!remaining) return 0;
  const maxDuration = Math.ceil(remaining / nowAuto(state)) * cycleMs;
  if (state.plan === 'manual' || state.plan === 'wand') return maxDuration;
  const projected = {
    ...state, time:0, started:0, duration:null, best:{},
    letters:[...state.letters], unread:[...state.unread]
  };
  advance(projected, Math.min(maxDuration, 365 * 86400000));
  return projected.duration;
}

function previewShift(state, id, route, split) {
  const next = nextShift(state, id, route, 0, split);
  if (!next) return null;
  const stamp = nowStamp(next), auto = nowAuto(next);
  const firstGold = Math.min(targetOf(next), previewStamp(next, true).gain);
  return {stamp, auto, firstGold, idleTime:idleDuration(next)};
}
