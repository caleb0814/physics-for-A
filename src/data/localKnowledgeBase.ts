import { TopicId } from '../types/physics';

export interface LocalConceptEntry {
  key: string;
  topicId: TopicId;
  title: string;
  keywords: string[];
  intuitionZh: string;
  formula?: string;
  markSchemeKeywords: string[];
  commonTrapZh: string;
  realLifeExampleZh: string;
  quickFollowUps: string[];
}

export const LOCAL_CONCEPTS: LocalConceptEntry[] = [
  // =========================================================
  // 1. KINEMATICS & DYNAMICS (WPH11) — 8 entries
  // =========================================================
  {
    key: 'suvat',
    topicId: 'kinematics-dynamics',
    title: 'SUVAT Equations (勻加速直線運動公式)',
    keywords: [
      'suvat',
      'uniform acceleration',
      'constant acceleration',
      'free fall',
      'displacement',
      'velocity',
      'v = u + at',
      's = ut',
      'v^2 = u^2 + 2as',
      '勻加速',
      '自由落體',
      '位移',
    ],
    intuitionZh:
      'SUVAT 五個字母（s, u, v, a, t）其實係同一段「加速度恆定」直線運動嘅五個角度。只要題目俾齊三個量，唔理邊個未知，揀返唔包含「完全冇提過嗰個量」嘅公式就一定一步計到！記得揀定一個正方向（例如向上為正），所有矢量（s, u, v, a）都要跟足正負號。',
    formula: 'v = u + at  |  s = ut + ½at²  |  v² = u² + 2as  |  s = ½(u + v)t',
    markSchemeKeywords: [
      'constant acceleration',
      'uniform acceleration',
      'vector quantity',
      'negligible air resistance',
      'displacement (not distance)',
    ],
    commonTrapZh:
      '最大伏位有兩個：(1) 當有空氣阻力（例如跳傘或流體落球）時，加速度 a 會變，絕對唔可以用 SUVAT！(2) 向上拋物時，如果設向上為正，重力加速度必須代 a = -9.81 m s⁻²，漏咗負號成條數會錯晒。',
    realLifeExampleZh:
      '喺無空氣阻力嘅真空管入面放手跌落粒鐵珠，佢每秒速度都會穩定增加 9.81 m s⁻¹，呢個就係最典型嘅 constant acceleration 運動。',
    quickFollowUps: [
      '幾時唔可以用 SUVAT？',
      '向上拋波嘅正負號點設先唔會錯？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'vt-graph',
    topicId: 'kinematics-dynamics',
    title: 'Velocity-Time (v-t) Graphs (速度-時間圖像)',
    keywords: [
      'v-t graph',
      'vt graph',
      'velocity-time',
      'gradient',
      'area under graph',
      'deceleration',
      'displacement',
      '速度時間圖',
      '斜率',
      '面積',
    ],
    intuitionZh:
      '睇 v-t 圖只要死記兩個黃金法則：「斜率 (gradient) = 加速度 a」、「線下面積 (area under graph) = 位移 s」。如果圖線喺時間軸下面（v < 0），代表物體倒車/反方向行緊，嗰塊面積係負位移！',
    formula: 'a = gradient = Δv / Δt  |  s = area under v-t graph',
    markSchemeKeywords: [
      'gradient equals acceleration',
      'area under graph equals displacement',
      'constant gradient = uniform acceleration',
      'crosses time axis = changes direction / momentarily at rest',
    ],
    commonTrapZh:
      '學生最常將「起點速度唔係 0」嘅梯形 (trapezium) 當成三角形計面積，或者將「總路程 (total distance)」同「淨位移 (net displacement)」搞混——路程要將時間軸下面嘅面積加絕對值，淨位移就要減走！',
    realLifeExampleZh:
      '港鐵由一個站開出：加速段係斜向上直線，巡航段係水平線（a = 0），埋站減速係斜向下直線；成個梯形嘅面積就係兩站之間嘅距離。',
    quickFollowUps: [
      '點樣由 v-t 圖計總位移？',
      '曲線 v-t 圖代表咩運動？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'st-graph',
    topicId: 'kinematics-dynamics',
    title: 'Displacement-Time (s-t) Graphs (位移-時間圖像)',
    keywords: [
      's-t graph',
      'st graph',
      'displacement-time',
      'distance-time',
      'tangent',
      'instantaneous velocity',
      '位移時間圖',
      '切線',
    ],
    intuitionZh:
      's-t 圖嘅斜率 (gradient) 就係速度 v。直線代表勻速運動；向上彎越來越斜代表加速；向上彎但慢慢變平（斜率由正減到 0）代表物體仲係向前行緊，但越行越慢直至停低！',
    formula: 'v = gradient = Δs / Δt  (instantaneous v = gradient of tangent)',
    markSchemeKeywords: [
      'gradient equals velocity',
      'horizontal line = stationary / at rest',
      'decreasing gradient = decelerating',
      'draw a tangent to find instantaneous velocity',
    ],
    commonTrapZh:
      '千祈唔好睇見 s-t 圖「線係向上升」就以為佢加速緊！只要斜率越嚟越細（條線變平），其實佢係「正向減速 (decelerating in positive direction)」。另外，s-t 圖下面嘅面積係冇物理意義嘅！',
    realLifeExampleZh:
      '你推架超市手推車出去再放手，架車因為摩擦越行越慢，佢離你嘅距離 s 仲係繼續增加，但每秒增加嘅距離越嚟越少，畫出嚟就係一條慢慢變平嘅曲線。',
    quickFollowUps: [
      '點樣分清 s-t 圖同 v-t 圖嘅斜率意思？',
      '點畫 tangent 計瞬時速度？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'projectile-motion',
    topicId: 'kinematics-dynamics',
    title: 'Projectile Motion (拋體運動與水平/垂直獨立性)',
    keywords: [
      'projectile',
      'parabola',
      'range',
      'horizontal component',
      'vertical component',
      'time of flight',
      'maximum height',
      'cliff',
      '拋體',
      '射程',
      '水平分量',
      '垂直分量',
    ],
    intuitionZh:
      '拋體運動最重要嘅核心係「水平 (x) 同垂直 (y) 運動完全獨立，唯一共用嘅只有時間 t」！無空氣阻力時，水平方向冇力，所以水平速度永遠係常數 u_x = u cosθ；垂直方向就係普通自由落體，受向下重力加速度 a_y = -g。',
    formula: 'u_x = u cosθ (a_x = 0, x = u_x t)  |  u_y = u sinθ (a_y = -g, v_y = u_y - gt)',
    markSchemeKeywords: [
      'horizontal and vertical components are independent',
      'constant horizontal velocity (no horizontal force)',
      'constant downward vertical acceleration g',
      'vertical velocity is zero at maximum height',
      'same time of flight',
    ],
    commonTrapZh:
      '三大失分位：(1) 計總飛行時間 T 時忘記乘 2（只計咗上到最高點嘅時間）；(2) 計落地合速度 (resultant speed) 時只計咗 v_y 而忘記用畢氏定理 v = √(v_x² + v_y²)；(3) 最高點速度唔係 0，仲有水平速度 u_x！',
    realLifeExampleZh:
      '一粒波水平推出檯面，同另一粒喺同一高度直接放手跌落嘅波，會「完全同一時間」落地！因為兩者嘅垂直初速度都係 0，垂直下落高度一樣。',
    quickFollowUps: [
      '點樣計斜拋嘅最遠射程？',
      '點解最高點速度唔係零？',
      '有空氣阻力時拋物線會點變？',
    ],
  },
  {
    key: 'newton-second-law',
    topicId: 'kinematics-dynamics',
    title: "Newton's Second Law & Resultant Force (牛頓第二定律與升降機)",
    keywords: [
      'newton second law',
      'newton 2nd law',
      'f = ma',
      'resultant force',
      'net force',
      'lift',
      'elevator',
      'normal reaction',
      'apparent weight',
      '牛頓第二定律',
      '合力',
      '升降機',
    ],
    intuitionZh:
      'F = ma 入面嘅 F 永遠係「合外力 (resultant force)」，唔係單一一個力！做升降機或拉箱題時，第一步畫齊所有作用喺目標物體嘅力，再睇「加速度方向」（唔係運動方向！）寫出 Resultant Force = ma。',
    formula: 'ΣF = ma = Δp / Δt  |  Lift (a upwards): R - mg = ma',
    markSchemeKeywords: [
      'resultant force',
      'rate of change of momentum',
      'proportional to resultant force and in the same direction',
      'constant velocity implies resultant force = 0',
    ],
    commonTrapZh:
      '升降機經典伏位：「向下行但減速 (moving downwards and decelerating)」時，加速度方向其實係「向上」！所以 R - mg = ma，磅數讀數 R = m(g + a) 會比平時重，唔係變輕！',
    realLifeExampleZh:
      '搭升降機落去地面就快停低嗰一剎那，你會覺得對腳突然重咗（腳底支持力 R > mg），正正因為架𨋢向下減速 = 加速度向上！',
    quickFollowUps: [
      '點樣判斷升降機加速度方向？',
      '點解勻速運動時合力係零？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'newton-third-law',
    topicId: 'kinematics-dynamics',
    title: "Newton's Third Law Pairs (牛頓第三定律作用力與反作用力)",
    keywords: [
      'newton third law',
      'newton 3rd law',
      'action reaction',
      'pair force',
      'book on table',
      'same type of force',
      'different bodies',
      '牛頓第三定律',
      '作用力',
      '反作用力',
    ],
    intuitionZh:
      '識別一對真正嘅 Newton\'s Third Law pair 只有一個萬能招：將「施力者 A」同「受力者 B」互換！而且呢兩個力必須滿足四個條件：(1) 大小相等、(2) 方向相反、(3) 作用喺「兩個唔同物體」上、(4) 屬於「同一種類型嘅力」。',
    formula: 'F_(A on B) = -F_(B on A)',
    markSchemeKeywords: [
      'equal in magnitude',
      'opposite in direction',
      'act on different bodies / objects',
      'same type of force (e.g. both gravitational or both contact)',
      'act along the same line',
    ],
    commonTrapZh:
      '全香港 AS 學生中招率最高題目：書放喺檯面，地球向下拉書嘅重力 (weight) 同檯向上頂書嘅支持力 (normal contact force) **絕對唔係** N3L pair！因為佢哋作用喺「同一本書」而且唔同類型力。重力嘅 N3L pair 係「書向上拉地球嘅萬有引力」！',
    realLifeExampleZh:
      '你著住滾軸溜冰鞋推前面幅牆，牆同時以一樣大嘅接觸力向後推你，令你向後滑行——「人推牆」同「牆推人」都係接觸力，作用喺兩個唔同物體，先係真正 N3L pair。',
    quickFollowUps: [
      '點解重量同支持力唔係 N3L pair？',
      '如果兩力大小相等點解物體仲郁到？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'momentum-impulse',
    topicId: 'kinematics-dynamics',
    title: 'Momentum, Impulse & Conservation (動量、衝量與碰撞力)',
    keywords: [
      'momentum',
      'impulse',
      'conservation of momentum',
      'rebound',
      'force-time graph',
      'crumple zone',
      'airbag',
      'collision',
      '動量',
      '衝量',
      '反彈',
      '動量守恆',
    ],
    intuitionZh:
      '動量 p = mv 係矢量，有方向性！碰撞時，物體動量嘅改變量就等於衝量 Impulse = FΔt（亦係 F-t 圖線下面積）。只要無外力介入，系統總動量永遠守恆。想減細撞擊力 F？喺 Δp 固定下，拉長撞擊時間 Δt 就得！',
    formula: 'p = mv  |  Impulse = FΔt = Δp = mv - mu  |  Σp_before = Σp_after',
    markSchemeKeywords: [
      'total momentum is conserved',
      'provided no external resultant force acts',
      'impulse equals change in momentum',
      'area under force-time graph equals impulse',
      'increases time of impact so reduces average force (F = Δp/Δt)',
    ],
    commonTrapZh:
      '撞牆反彈題 90% 嘅錯誤係漏咗負號！波以 +25 m s⁻¹ 撞牆再以 -20 m s⁻¹ 反彈，速度變化係 (-20) - (+25) = -45 m s⁻¹，唔係 25 - 20 = 5 m s⁻¹！反彈嘅動量改變比停低更大。',
    realLifeExampleZh:
      '汽車安全氣袋 (airbag) 同潰縮區 (crumple zone) 唔會減少你嘅動量改變 Δp（你一樣由高速變 0），但將撞停時間 Δt 拉長幾倍，根據 F = Δp/Δt，作用喺乘客身上嘅平均撞擊力就大幅降低。',
    quickFollowUps: [
      '反彈題點設正負號最穩陣？',
      '汽車安全氣袋點樣用物理字眼答 3 分題？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'elastic-inelastic',
    topicId: 'kinematics-dynamics',
    title: 'Elastic vs Inelastic Collisions (彈性與非彈性碰撞)',
    keywords: [
      'elastic collision',
      'inelastic collision',
      'stick together',
      'kinetic energy conserved',
      'coalesce',
      'thermal energy',
      '彈性碰撞',
      '非彈性碰撞',
      '動能守恆',
    ],
    intuitionZh:
      '無論彈性定非彈性碰撞，只要無外力，「總動量」同「總能量」都一定守恆！兩者唯一分別係「總動能 (total kinetic energy)」：彈性碰撞 (elastic) 總動能守恆；非彈性碰撞 (inelastic) 會有部分動能轉化成熱能、聲能或形變能。兩車撞完黐埋一齊 (stick together) 一定係非彈性碰撞！',
    formula: 'Elastic: ΣE_k(before) = ΣE_k(after)  |  Inelastic: ΔE_k lost = ΣE_k(before) - ΣE_k(after)',
    markSchemeKeywords: [
      'momentum is conserved in all collisions (no external force)',
      'kinetic energy is conserved in an elastic collision',
      'kinetic energy is NOT conserved in an inelastic collision',
      'transferred to thermal / sound / deformation energy',
    ],
    commonTrapZh:
      '唔好答「非彈性碰撞能量唔守恆」！總能量 (total energy) 永遠守恆，唔守恆嘅只係「動能 (kinetic energy)」。如果 Edexcel 叫你 "Show whether the collision is elastic"，你必須明確計出碰撞前同碰撞後嘅總 E_k 再比較數值！',
    realLifeExampleZh:
      '桌球鋼珠硬碰硬接近彈性碰撞，幾乎冇發熱變形；兩架泥膠玩具車撞埋黐實就係典型完全非彈性碰撞，一大截動能變咗做泥膠形變同微熱。',
    quickFollowUps: [
      '點樣寫 "Show whether collision is elastic" 攞滿分？',
      '兩物體黐埋一齊之後點計損失咗幾多動能？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },

  // =========================================================
  // 2. FORCES, MOMENTS & ENERGY (WPH11) — 6 entries
  // =========================================================
  {
    key: 'inclined-plane',
    topicId: 'forces-moments-energy',
    title: 'Inclined Plane Force Resolution (斜面重力分解)',
    keywords: [
      'inclined plane',
      'slope',
      'ramp',
      'mg sin',
      'mg cos',
      'normal contact force',
      'friction',
      'sliding',
      '斜面',
      '斜坡',
      '法向力',
      '摩擦力',
    ],
    intuitionZh:
      '斜面問題永遠將坐標軸轉成「平行斜面」同「垂直斜面」兩個方向。重力 mg 垂直向下，拆成兩份：拉物體落斜嘅係 mg sinθ（角度越細 sinθ 越近 0，平面時唔會滑！）；壓住斜面嘅係 mg cosθ（平面時 θ=0，cos0=1，全部重量壓落地面！）。用極端情況 θ → 0° 檢查就永遠唔會撈亂 sin 同 cos！',
    formula: 'W_parallel = mg sinθ  |  W_perpendicular = mg cosθ  |  Normal reaction N = mg cosθ',
    markSchemeKeywords: [
      'component of weight parallel to slope = mg sinθ',
      'component of weight perpendicular to slope = mg cosθ',
      'normal contact force equals mg cosθ (no perpendicular acceleration)',
      'friction opposes motion / tendency to move',
    ],
    commonTrapZh:
      '兩大伏位：(1) 撈亂 sinθ 同 cosθ，記住「落斜用 sin（滑落去 = slide = sin）」；(2) 物體「向上拉」時，摩擦力同 mg sinθ 都係指向斜下方，所以拉力 F = mg sinθ + friction，唔係減！',
    realLifeExampleZh:
      '推行李箱上斜路，斜度 θ 越大你越覺得隻手要出更大力（mg sinθ 變大），同時箱底壓落斜路嘅力反而輕咗少少（mg cosθ 變細）。',
    quickFollowUps: [
      '點樣記實幾時用 sinθ 幾時用 cosθ？',
      '上斜同落斜時摩擦力方向點分？',
      '斜面上點用能量守恆計速度？',
    ],
  },
  {
    key: 'vector-resolution',
    topicId: 'forces-moments-energy',
    title: 'Vector Resolution & Equilibrium (矢量分解與力平衡)',
    keywords: [
      'vector',
      'scalar',
      'resolution',
      'component',
      'equilibrium',
      'triangle of forces',
      'resultant',
      'free body diagram',
      'cos',
      'sin',
      '矢量分解',
      '平衡',
      '受力分析',
    ],
    intuitionZh:
      '拆任何斜力 F 成水平同垂直分量，記住一句口訣：「貼住角 θ 嗰邊用 cosθ，對面遠離角 θ 嗰邊用 sinθ」！如果物體靜止或者勻速運動（處於平衡狀態 equilibrium），水平合力 = 0，垂直合力 = 0，所有力首尾相連會圍成一個封閉三角形 (closed triangle of forces)。',
    formula: 'F_adj = F cosθ  |  F_opp = F sinθ  |  Equilibrium: ΣF_x = 0 and ΣF_y = 0',
    markSchemeKeywords: [
      'resolve into perpendicular components',
      'resultant force is zero',
      'closed vector triangle',
      'translational equilibrium',
    ],
    commonTrapZh:
      '唔好死背「水平永遠用 cos」！如果題目俾嘅角度 θ 係同「垂直線 (vertical)」夾角，咁垂直分量先係 F cosθ，水平反而係 F sinθ！一定要睇清楚隻角 θ 貼住邊條軸。',
    realLifeExampleZh:
      '拉住繩斜向上拖行李箱，繩嘅拉力一部分向前拉郁個箱（有用），另一部分向上扯輕咗個箱，令地面嘅支持力 N 細過 mg。',
    quickFollowUps: [
      '點樣畫準確嘅 Free-body force diagram？',
      '點樣用封閉力三角形計未知拉力？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'moments',
    topicId: 'forces-moments-energy',
    title: 'Principle of Moments (力矩與力矩平衡原理)',
    keywords: [
      'moment',
      'principle of moments',
      'pivot',
      'hinge',
      'beam',
      'plank',
      'perpendicular distance',
      'clockwise',
      'anticlockwise',
      'supports',
      '力矩',
      '支點',
      '垂直距離',
    ],
    intuitionZh:
      '力矩就係力嘅「轉動效果」：力越大、離支點嘅垂直距離 d⊥ 越遠，就越易轉郁。平衡條件係「順時針總力矩 = 逆時針總力矩」，加上「向上總力 = 向下總力」。選支點 (pivot) 有絕招：專登揀喺「你唔想計嗰個未知力」嘅位置，咁嗰個力嘅距離係 0，力矩即刻消失！',
    formula: 'Moment = F × d⊥ = F d sinθ  |  ΣClockwise Moments = ΣAnticlockwise Moments',
    markSchemeKeywords: [
      'moment = force × perpendicular distance from pivot to line of action of force',
      'for a system in equilibrium, sum of clockwise moments = sum of anticlockwise moments about any point',
      'uniform beam: weight acts at the geometric centre / midpoint',
      'resultant force = 0 and resultant moment = 0',
    ],
    commonTrapZh:
      '三大失分位：(1) 題目寫 "uniform plank / uniform rod" 但忘記加返條木板自己嘅重量喺正中間 (L/2)；(2) 條繩斜斜地拉住條棍時，唔記得乘 sinθ 取垂直分量；(3) 支點喺中間時量錯距離（要由支點量起，唔係由棍尾量起！）。',
    realLifeExampleZh:
      '推重門時你會自然推門把（離門鉸最遠），因為 d⊥ 最大，只需要好細嘅力 F 就可以產生足夠嘅轉動力矩開門。',
    quickFollowUps: [
      '雙支點木板題點揀支點最快？',
      '條繩斜住拉點計垂直距離 d⊥？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'couples-cog',
    topicId: 'forces-moments-energy',
    title: 'Couples, Torque & Centre of Gravity (力偶與重心)',
    keywords: [
      'couple',
      'torque',
      'steering wheel',
      'centre of gravity',
      'centre of mass',
      'topple',
      'stability',
      '力偶',
      '扭矩',
      '重心',
    ],
    intuitionZh:
      '力偶 (couple) 係一對「大小相等、方向相反、平行但唔喺同一直線上」嘅力。佢嘅神奇之處係「合力 = 0」（唔會令物體平移），但會產生純轉動效果！計力偶嘅扭矩只需用「其中一個力 F × 兩力之間嘅垂直距離 d」（唔係 2F × d！）。重心 (centre of gravity) 係成件物體重量等效作用嘅一點。',
    formula: 'Torque of a couple = F × d  (Resultant force = 0)',
    markSchemeKeywords: [
      'pair of equal and opposite parallel forces',
      'different lines of action',
      'zero resultant force (produces pure rotation)',
      'torque = one force × perpendicular distance between the forces',
      'centre of gravity: point where the entire weight of the body appears to act',
    ],
    commonTrapZh:
      '超多人計 steering wheel 力偶時，將「兩個力加埋 (2F)」再乘直徑 d，結果變大咗兩倍！記住：用「單一邊力 F × 直徑 d」，或者「(F × 半徑) + (F × 半徑) = F × 直徑」，兩者計出嚟係一樣嘅！',
    realLifeExampleZh:
      '雙手左右轉汽車軚盤、或者用手指扭開水樽蓋，就係施加一個 couple：個蓋唔會橫移，只會原地旋轉。',
    quickFollowUps: [
      '點解力偶嘅扭矩唔係 2F × d？',
      '點樣實驗搵不規則紙板嘅重心？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'work-energy',
    topicId: 'forces-moments-energy',
    title: 'Work Done, GPE & Kinetic Energy (功與機械能守恆)',
    keywords: [
      'work done',
      'kinetic energy',
      'gravitational potential energy',
      'gpe',
      'ke',
      'conservation of energy',
      'friction',
      'cos theta',
      '功',
      '動能',
      '重力勢能',
      '能量守恆',
    ],
    intuitionZh:
      '做功 W = Fs cosθ 代表「力沿住移動方向傳遞咗幾多能量」。如果力垂直於移動方向（例如地球重力對水平推箱、或者支持力對斜面滑行），cos90° = 0，做功係零！有阻力/摩擦時，記住萬能能量帳本：損失嘅 GPE = 增加嘅 KE + 克服摩擦力做的功 (Work done against friction)。',
    formula: 'ΔW = FΔs cosθ  |  E_k = ½mv²  |  ΔE_grav = mgΔh',
    markSchemeKeywords: [
      'work done = force × distance moved in the direction of the force',
      'principle of conservation of energy',
      'loss in gravitational potential energy = gain in kinetic energy + work done against resistive forces',
      'no work done when force is perpendicular to displacement',
    ],
    commonTrapZh:
      '計拉雪橇或拖箱嘅功時，千祈唔好用 sinθ 代替 cosθ（θ 係力同移動方向嘅夾角）！另外，從山坡滑落計能量損失時，係 ΔE_p - ΔE_k，唔好唔小心將兩個數加埋！',
    realLifeExampleZh:
      '踩單車由山頂唔踩腳踏溜落山腳，如果完全冇風阻同摩擦，你嘅 GPE 會 100% 變成 KE；現實中少咗嗰截動能，就係克服風阻同輪胎摩擦轉成咗熱能。',
    quickFollowUps: [
      '點解支持力對斜面滑行物體唔做功？',
      '幾時用能量守恆比用 SUVAT 更方便？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'power-efficiency',
    topicId: 'forces-moments-energy',
    title: 'Power & Efficiency (功率 P = Fv 與機械效率)',
    keywords: [
      'power',
      'efficiency',
      'p = fv',
      'useful output',
      'total input',
      'watt',
      'motor',
      'winch',
      'top speed',
      '功率',
      '效率',
    ],
    intuitionZh:
      '功率 P 係「每秒做幾多功（能量轉換速率）」，單位係瓦特 W (J s⁻¹)。喺勻速直線運動（或者瞬時速度 v）下，P = W/t = Fs/t = Fv 非常實用！效率永遠係「有用輸出 ÷ 總輸入」，而且一定細過 100%——即係總輸入功率永遠「大過」有用輸出功率！',
    formula: 'P = ΔW / Δt = Fv  |  Efficiency = Useful Power Output / Total Power Input',
    markSchemeKeywords: [
      'rate of doing work / rate of energy transfer',
      'P = Fv (at constant velocity, driving force equals total resistive force)',
      'efficiency = useful output / total input',
      'input power is greater than useful output power due to thermal losses',
    ],
    commonTrapZh:
      '效率計算最易中伏：已知有用輸出功率 P_out 同效率 65%，求總輸入功率 P_in 時，好多人唔小心乘咗 0.65 令 P_in 變細！記住輸入一定大過輸出，所以必須係 P_in = P_out ÷ 0.65！另外，車上斜坡勻速行時，F 必須包括「mg sinθ + 空氣阻力」。',
    realLifeExampleZh:
      '吊機摩打用 3.0 kW 電功率吊重物，因為摩打發熱同齒輪摩擦，只有 65%（約 1.96 kW）真正變成重物嘅重力勢能增加速率。',
    quickFollowUps: [
      '點樣由 P = W/t 推導出 P = Fv？',
      '汽車上斜坡最高速度題點樣設方程？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },

  // =========================================================
  // 3. MATERIALS & FLUIDS (WPH11) — 7 entries
  // =========================================================
  {
    key: 'hookes-law',
    topicId: 'materials',
    title: "Hooke's Law & Spring Combinations (虎克定律與串並聯彈簧)",
    keywords: [
      'hooke',
      "hooke's law",
      'spring constant',
      'stiffness',
      'limit of proportionality',
      'extension',
      'series',
      'parallel',
      '虎克定律',
      '勁度係數',
      '伸長量',
      '串聯',
      '並聯',
    ],
    intuitionZh:
      '喺比例極限 (limit of proportionality) 以內，彈簧嘅拉力 F 同伸長量 Δx 成正比（F = kΔx），k 越大代表越硬（難拉長）。串聯兩條一樣嘅彈簧，每條都受全個拉力 F，總伸長變 2 倍，所以變軟咗（k_eff = k/2）；並聯兩條分擔拉力，每條只受 F/2，所以變硬咗（k_eff = 2k）！',
    formula: 'ΔF = kΔx  |  Parallel: k_eff = k₁ + k₂  |  Series: 1/k_eff = 1/k₁ + 1/k₂',
    markSchemeKeywords: [
      'extension is directly proportional to applied force',
      'up to the limit of proportionality',
      'gradient of F-x graph equals spring constant / stiffness k',
      'straight line passing through the origin',
    ],
    commonTrapZh:
      '兩個常見伏位：(1) Δx 係「伸長量 (extension = 新長度 - 原長)」，唔係彈簧總長度！(2) 彈簧串並聯嘅 k 公式同電阻剛好相反——串聯變軟 (k 減半)、並聯變硬 (k 加倍)，千祈唔好背錯電阻公式！',
    realLifeExampleZh:
      '床褥入面有幾百條彈簧並聯一齊承托你嘅體重，所以整體好硬淨（k_eff 極大），唔會一瞓落去就塌到底。',
    quickFollowUps: [
      '點解串聯彈簧會變軟而並聯會變硬？',
      'Limit of proportionality 同 Elastic limit 有咩分別？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'elastic-strain-energy',
    topicId: 'materials',
    title: 'Elastic Strain Energy (彈性勢能與 F-x 圖面積)',
    keywords: [
      'elastic strain energy',
      'strain energy',
      'force-extension',
      'area under force-extension',
      'hysteresis',
      'rubber',
      '½fx',
      '½kx^2',
      '彈性勢能',
      '滯後環',
    ],
    intuitionZh:
      '拉長彈簧時，拉力唔係常數，而係由 0 線性加到 F，所以平均力只係 ½F！因此儲存嘅彈性勢能係 E_el = ½FΔx（亦即 F-x 圖線下面積）。如果係非線性橡筋 (rubber)，線下面積就係載荷/卸載做功，兩條線之間夾住嘅面積 (hysteresis loop) 就係轉化咗做熱能散失嘅能量！',
    formula: 'E_el = ½FΔx = ½k(Δx)²  (linear region only)  |  General: E = area under F-x graph',
    markSchemeKeywords: [
      'area under force-extension graph equals work done / elastic strain energy',
      'average force is ½F (valid only when Hooke\'s law is obeyed)',
      'hysteresis loop area represents thermal energy dissipated per cycle',
    ],
    commonTrapZh:
      '唔好直接用 W = FΔx 漏咗前面個 ½！另外，如果題目係拉長一條橡筋或者金屬線已經超過咗比例極限（曲線），就唔可以用 ½FΔx，必須數方格計線下面積！',
    realLifeExampleZh:
      '不停快速拉放一條橡筋再貼去嘴唇，你會覺得條橡筋暖暖哋——嗰啲熱量正正嚟自每次拉放循環嘅 hysteresis loop 面積！',
    quickFollowUps: [
      '點解公式前面有個 ½？',
      '橡筋 hysteresis loop 面積代表咩？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'young-modulus',
    topicId: 'materials',
    title: 'Young Modulus & Diameter² Trap (楊氏模量與直徑平方陷阱)',
    keywords: [
      'young modulus',
      'tensile stress',
      'tensile strain',
      'cross-sectional area',
      'diameter',
      'stiffness',
      'wire',
      'e = fl/ax',
      '楊氏模量',
      '應力',
      '應變',
      '直徑',
    ],
    intuitionZh:
      '勁度係數 k 會受金屬線長短粗幼影響，唔方便比較物料；楊氏模量 E = stress / strain 就消除咗幾何尺寸影響，純粹反映「材料本身嘅剛度 (stiffness of the material)」。只要係同一種金屬，無論拉長兩倍定變粗兩倍，佢嘅 E 都係完全一樣！',
    formula: 'σ = F / A  |  ε = Δx / L  |  E = σ / ε = FL / (AΔx)  |  A = πr² = πd² / 4',
    markSchemeKeywords: [
      'ratio of tensile stress to tensile strain',
      'within the limit of proportionality / linear region',
      'material property (independent of dimensions)',
      'gradient of stress-strain graph',
    ],
    commonTrapZh:
      'WPH11 全卷頭號殺人陷阱：題目永遠俾「直徑 diameter d (mm)」唔係半徑 r，計面積 A = π(d/2)² 時記住要先除 2 再轉做米 (×10⁻³) 再平方！直徑變 2 倍 → 面積變 4 倍 → 伸長量變 1/4！',
    realLifeExampleZh:
      '鋼絲嘅 Young modulus 約 200 GPa，尼龍魚絲只得約 3 GPa，所以相同粗幼同長度下吊同一個重物，尼龍線會比鋼絲拉長差唔多 60 倍。',
    quickFollowUps: [
      '點解直徑變 2 倍面積會變 4 倍？',
      'Stress-strain 圖嘅斜率同面積分別代表咩？',
      '點樣做實驗量度金屬線嘅 Young Modulus？',
    ],
  },
  {
    key: 'stress-strain-materials',
    topicId: 'materials',
    title: 'Brittle, Ductile & Polymeric Materials (脆性、延展性與高分子材料)',
    keywords: [
      'brittle',
      'ductile',
      'malleable',
      'polymeric',
      'plastic deformation',
      'elastic deformation',
      'yield point',
      'uts',
      'ultimate tensile stress',
      'breaking stress',
      'stress-strain graph',
      'gradient',
      'area under graph',
      'area under stress-strain',
      'energy per unit volume',
      '脆性',
      '延展性',
      '塑性形變',
    ],
    intuitionZh:
      '睇 Stress-Strain 圖一眼認出三種材料：(1) Brittle（脆性，如玻璃、鑄鐵）：一條直線拉到斷，完全冇塑性變形；(2) Ductile（延展性，如銅、低碳鋼）：先線性彈性，過咗 yield point 後拉長好大段塑性形變先斷，適合拉成金屬線；(3) Polymeric（高分子，如橡筋）：好細應力已經拉長幾百 %，曲線唔遵守虎克定律。',
    formula: 'Area under σ-ε graph = ½σε = Elastic strain energy per unit volume (J m⁻³)',
    markSchemeKeywords: [
      'brittle: fractures with little or no plastic deformation',
      'ductile: undergoes large plastic deformation before fracture / can be drawn into wires',
      'elastic deformation: returns to original shape/length when load is removed',
      'plastic deformation: permanent deformation after load is removed',
      'area under stress-strain graph = energy per unit volume',
    ],
    commonTrapZh:
      '切記分清兩個圖嘅面積！Force-extension 圖面積 = 總彈性勢能 (J)；Stress-strain 圖面積 = 「單位體積」嘅彈性勢能 (energy per unit volume, J m⁻³)！漏寫 "per unit volume" 喺 Edexcel 一定扣分！',
    realLifeExampleZh:
      '跌落地即刻爆裂但碎塊仲拼得返原狀嘅陶瓷碗係 brittle；一拗就彎而且唔彈返轉頭嘅萬字夾銅線就係典型 ductile 塑性形變。',
    quickFollowUps: [
      'Stress-strain 圖上面各個特徵點點分辨？',
      'Ductile 同 Malleable 有咩唔同？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'upthrust-archimedes',
    topicId: 'materials',
    title: "Upthrust & Archimedes' Principle (浮力與阿基米德原理)",
    keywords: [
      'upthrust',
      'buoyancy',
      'archimedes',
      'displaced fluid',
      'apparent weight',
      'floating',
      'submerged',
      'density',
      '浮力',
      '阿基米德',
      '排水體積',
    ],
    intuitionZh:
      '阿基米德原理一句搞掂：「浮力 Upthrust 永遠等於物體排開嗰份流體嘅重量！」因為流體底面嘅水壓比頂面大，上下壓力差推起個物體。用彈簧秤吊住舊鐵浸落水，秤嘅讀數 (apparent weight) = 原重 W - 浮力 U。',
    formula: 'U = ρ_fluid × V_displaced × g  |  Submerged hanging: T = W - U  |  Floating: U = W',
    markSchemeKeywords: [
      'upthrust equals the weight of fluid displaced',
      'pressure increases with depth (greater upward force on bottom surface than downward force on top)',
      'use density of the FLUID (not the object)',
      'floating object: upthrust equals weight of object',
    ],
    commonTrapZh:
      '最常見兩大錯誤：(1) 代公式 U = ρVg 時誤用咗「物體密度」而唔係「液體密度 ρ_fluid」；(2) 物體浮喺水面時，V 係「浸入水中嗰部分嘅體積」，唔係成件物體嘅總體積！',
    realLifeExampleZh:
      '喺泳池水底托起一個朋友感覺好輕，唔係佢嘅重量少咗，而係佢身體排開咗大量池水，水俾佢好大嘅向上浮力 U 幫你托住一大半重量。',
    quickFollowUps: [
      '點解壓強差會產生浮力？',
      '點計浸入水中嘅視重 (apparent weight)？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'stokes-law',
    topicId: 'materials',
    title: "Stokes' Law & Terminal Velocity (斯托克斯定律與終端速度)",
    keywords: [
      'stokes',
      "stokes' law",
      'viscous drag',
      'viscosity',
      'terminal velocity',
      'glycerol',
      'sphere',
      '6πηrv',
      'temperature',
      '斯托克斯',
      '黏度',
      '黏滯阻力',
      '終端速度',
    ],
    intuitionZh:
      '細鋼珠喺甘油 (glycerol) 入面跌落時受三個力：向下重力 W、向上浮力 U、同向上黏滯阻力 F_drag = 6πηrv。一開始速度 v = 0，所以阻力係 0，合力向下令粒珠加速；v 越嚟越大，F_drag 亦越嚟越大，直至 W = U + F_drag，合力變 0，就以恆定嘅「終端速度 (terminal velocity)」勻速下落！',
    formula: 'F_drag = 6πηrv  |  Terminal velocity: W = U + 6πηrv_t  ⇒  v_t = 2r²(ρ_s - ρ_f)g / (9η)',
    markSchemeKeywords: [
      'small spherical object',
      'slow speed / laminar flow',
      'at terminal velocity, resultant force = 0 (W = U + F_drag)',
      'drag force increases with velocity so acceleration decreases to zero',
      'for liquids, higher temperature decreases viscosity η, so terminal velocity increases',
    ],
    commonTrapZh:
      'Edexcel WPH11 必考三大陷阱：(1) 問半徑 r 變 2 倍時終端速度點變？記住 W - U ∝ r³ 而 drag ∝ r·v，約簡後 v_t ∝ r²，所以 r 變 2 倍 → v_t 變 **4 倍**（唔係 2 倍亦唔係 8 倍！）；(2) 液體升溫 → 黏度 η **下降** → 終端速度 **上升**；(3) 條件必須寫齊：small sphere、slow speed、laminar flow！',
    realLifeExampleZh:
      '冬天倒蜜糖好慢（低溫黏度 η 高），放熱水座暖之後蜜糖即刻流得好順（高溫黏度 η 低），所以鋼珠喺暖甘油入面跌得快好多。',
    quickFollowUps: [
      '點解半徑變 2 倍終端速度會變 4 倍？',
      '點解溫度升高液體黏度會下降？',
      'Stokes\' Law 有邊 3 個適用條件？',
    ],
  },
  {
    key: 'laminar-turbulent',
    topicId: 'materials',
    title: 'Laminar Flow vs Turbulent Flow (層流與湍流)',
    keywords: [
      'laminar',
      'turbulent',
      'streamline',
      'eddy',
      'eddies',
      'vortex',
      'mixing',
      'fluid flow',
      '層流',
      '湍流',
      '流線',
      '漩渦',
    ],
    intuitionZh:
      '層流 (laminar flow) 好似一班訓練有素嘅士兵排隊行：流線平滑唔交叉，每一層流體各行各嘅唔溝埋，同一位置流速大小方向長期不變。湍流 (turbulent flow) 就像放學衝出校門：速度太快時流線打結出現漩渦 (eddies)，流體劇烈混合，阻力大幅飆升而且唔再遵守 Stokes\' Law！',
    markSchemeKeywords: [
      'laminar flow: streamlines do not cross / no mixing between layers',
      'velocity at any given point remains constant in magnitude and direction',
      'turbulent flow: abrupt changes in speed and direction / eddies and vortices form',
      'significant mixing between layers and greater energy dissipation',
    ],
    commonTrapZh:
      '寫 Laminar flow 定義時，唔好只寫 "smooth flow" 就完（太含糊未必俾足 2 分）！一定要寫出 "no mixing between layers / streamlines do not cross" 同 "velocity at a fixed point is constant"。',
    realLifeExampleZh:
      '開少少水龍頭，條水柱透明平滑似玻璃棒（層流）；扭大水龍頭後，水柱即刻變白起泡亂噴（湍流）。',
    quickFollowUps: [
      'Laminar flow 同 Turbulent flow 2 分題點答最穩陣？',
      '點解湍流會令 Stokes\' Law 失效？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },

  // =========================================================
  // 4. WAVES & QUANTUM (WPH12) — 5 entries
  // =========================================================
  {
    key: 'phase-path-diff',
    topicId: 'waves-quantum',
    title: 'Phase Difference, Path Difference & Superposition (相位差、波程差與干涉)',
    keywords: [
      'phase difference',
      'path difference',
      'superposition',
      'interference',
      'constructive',
      'destructive',
      'coherent',
      'in phase',
      'antiphase',
      '相位差',
      '波程差',
      '相干',
      '干涉',
    ],
    intuitionZh:
      '波程差 (path difference) 係兩束波由波源行到目標點嘅「路程差 (m)」，相位差 (phase difference) 係佢哋到達時振動節奏嘅「角度差 (rad 或 °)」。相差一個完整波長 λ = 2π rad (360°)：波程差係整數倍 nλ → 同相 (in phase) → 相長干涉 (constructive)；半奇數倍 (n + ½)λ → 反相 (antiphase, π rad) → 相消干涉 (destructive)！',
    formula: 'Δφ = (2π / λ) × Δx  |  Constructive: Δx = nλ  |  Destructive: Δx = (n + ½)λ',
    markSchemeKeywords: [
      'coherent sources: constant phase difference and same frequency',
      'principle of superposition: resultant displacement is the vector sum of individual displacements',
      'path difference = nλ for constructive interference (in phase)',
      'path difference = (n + ½)λ for destructive interference (antiphase / π rad out of phase)',
    ],
    commonTrapZh:
      '定義 Coherent（相干波源）時，只寫 "same frequency" 唔夠分！Edexcel 必睇關鍵字係 **"constant phase difference"**（恆定相位差）。另外要留意兩個波源本身係咪一開始就 in phase。',
    realLifeExampleZh:
      '降噪耳機 (ANC) 咪高峰收到環境噪音後，即刻發出一個幅度一樣但相位差 π rad (180°) 嘅反相聲波，利用相消干涉令你耳邊變靜！',
    quickFollowUps: [
      '點將波程差轉成相位差（弧度）？',
      'Coherent 嘅標準 Mark Scheme 定義係咩？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'standing-waves',
    topicId: 'waves-quantum',
    title: 'Stationary (Standing) Waves (駐波、波節與波腹)',
    keywords: [
      'stationary wave',
      'standing wave',
      'node',
      'antinode',
      'harmonic',
      'fundamental',
      'string',
      'v = sqrt(t/mu)',
      '駐波',
      '波節',
      '波腹',
      '諧波',
    ],
    intuitionZh:
      '駐波係由兩列「頻率、波長、振幅相同但方向相反」嘅行波疊加而成（例如弦上入射波同反射波）。波節 (Node) 永遠唔郁（相消干涉），波腹 (Antinode) 振幅最大（相長干涉）。超重要規律：兩個相鄰 Node 嘅距離係 **λ/2**（唔係 λ！）；同一環 (loop) 內所有點完全同相 (0 rad)，相鄰兩個環嘅點完全反相 (π rad)！',
    formula: 'Node-to-node = λ/2  |  v = fλ = √(T / μ)  |  n-th harmonic on string: L = n(λ/2)',
    markSchemeKeywords: [
      'superposition of two progressive waves of same frequency/wavelength and amplitude travelling in opposite directions',
      'node: point of zero amplitude (destructive interference)',
      'antinode: point of maximum amplitude (constructive interference)',
      'no net energy transfer along the wave',
      'all points between adjacent nodes are in phase; points in adjacent loops are π rad out of phase',
    ],
    commonTrapZh:
      '三大經典伏位：(1) 睇見 3 個 loop 嘅弦長 1.2 m，唔小心當每個 loop 係 1 個波長（正確係 3 × λ/2 = 1.2 → λ = 0.80 m！）；(2) 駐波唔會淨傳遞能量 (no net energy transfer)；(3) 同一 loop 內各點振幅唔一樣，但相位差係 0！',
    realLifeExampleZh:
      '彈結他弦時，兩端枕木固定形成 Node，中間振動最勁形成 Antinode；按住琴格縮短弦長 L，波長變短，音調頻率 f 即刻升高！',
    quickFollowUps: [
      '駐波同行波 (progressive wave) 有邊 3 個主要分別？',
      '點用 v = √(T/μ) 睇張力對基頻嘅影響？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'diffraction-grating',
    topicId: 'waves-quantum',
    title: 'Diffraction Grating (繞射光柵 nλ = d sinθ)',
    keywords: [
      'diffraction grating',
      'n lambda = d sin',
      'lines per mm',
      'highest order',
      'maximum order',
      'slit spacing',
      'spectrum',
      '繞射光柵',
      '光柵間距',
      '最高級數',
    ],
    intuitionZh:
      '繞射光柵其實係成千上萬條超幼狹縫排成一排，光穿過後只會喺特定角度 θ 滿足波程差 d sinθ = nλ 時出現極光極幼嘅亮紋！搵光柵間距 d 時，如果題目話每 mm 有 N 條線，記住 d = (1 × 10⁻³ m) / N。搵「最高級數 n_max」就代 sinθ = 1，計出 d/λ 後**必須向下取整 (round down)**！',
    formula: 'nλ = d sinθ  |  d = 1 / (lines per metre)  |  n_max = floor(d / λ)',
    markSchemeKeywords: [
      'd is the slit separation / grating spacing (in metres)',
      'constructive interference when path difference d sinθ = nλ',
      'maximum value of sinθ is 1 (θ < 90°)',
      'round DOWN to nearest integer for highest order',
      'total number of maxima = 2n_max + 1 (including zero order)',
    ],
    commonTrapZh:
      '全港學生最常跌落去嘅兩個坑：(1) 計到 d/λ = 5.66 竟然四捨五入寫 6！n = 6 會令 sinθ > 1（物理上唔可能），所以永遠要**向下取整**做 5！(2) 分清題目問 "highest order"（答 5）定係 "total number of bright fringes"（左右各 5 條加中間 0 級 = 2×5 + 1 = 11 條）！',
    realLifeExampleZh:
      '將白光照去 CD/DVD 碟背面會見到七色彩虹，正因為碟面微細光軌就好似一塊繞射光柵，紅光 λ 長偏折角 θ 大、紫光 λ 短偏折角 θ 細，成功分光！',
    quickFollowUps: [
      '點解計最高級數永遠要向下取整？',
      '用白光照光柵會見到咩顏色排列？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'photoelectric',
    topicId: 'waves-quantum',
    title: 'Photoelectric Effect & Photon Model (光電效應與光子模型)',
    keywords: [
      'photoelectric',
      'photon',
      'work function',
      'threshold frequency',
      'hf = phi',
      'stopping potential',
      'intensity',
      'ev',
      'electronvolt',
      '光電效應',
      '逸出功',
      '極限頻率',
      '光子',
    ],
    intuitionZh:
      '光唔係連續波浪，而係一粒粒能量包（光子 photon，每粒能量 E = hf），而且係「一粒光子對一粒電子 (one-to-one interaction)」！金屬表面嘅電子要交「入場費」——逸出功 φ 先走得出，淨低嘅能量就變成佢嘅最大動能 E_k(max) = hf - φ。提高光強 (intensity) 只係每秒射多咗光子，所以光電流增大，但**每粒光子能量冇變，最大動能唔會增加**！',
    formula: 'E = hf = hc / λ  |  hf = φ + ½mv²_max  |  φ = hf₀  |  1 eV = 1.60 × 10⁻¹⁹ J',
    markSchemeKeywords: [
      'light consists of discrete packets of energy called photons (E = hf)',
      'one-to-one interaction between one photon and one electron',
      'minimum energy needed to release an electron from the metal surface (work function φ)',
      'if f < f₀ (hf < φ), no photoelectrons are emitted regardless of intensity',
      'increasing intensity increases number of photons per second → more photoelectrons per second (higher current), max KE unchanged',
    ],
    commonTrapZh:
      '計算必踩陷阱：逸出功 φ 題目成日俾 **eV**，而 hf 計出嚟係 **J (joules)**！一定要先將 φ 乘以 1.60 × 10⁻¹⁹ 轉做 J 先可以相減！另外喺 E_k(max) 對 f 圖入面，斜率永遠係普朗克常數 h（跟金屬種類無關），y-截距係 -φ，x-截距係 f₀。',
    realLifeExampleZh:
      '紅外線點強都唔會曬傷皮膚（單粒光子能量唔夠打斷化學鍵），但紫外線 (UV) 頻率高，單粒光子能量超過門檻，就會誘發皮膚細胞損傷——原理同光電效應嘅 threshold frequency 一樣。',
    quickFollowUps: [
      '點解經典波動理論解釋唔到光電效應？（4分題）',
      '增加光強對光電流同最大動能有咩影響？',
      '點將 eV 同 J 互相換算？',
    ],
  },
  {
    key: 'de-broglie',
    topicId: 'waves-quantum',
    title: 'de Broglie Wavelength & Wave-Particle Duality (德布羅意波長與波粒二象性)',
    keywords: [
      'de broglie',
      'wave-particle duality',
      'electron diffraction',
      'wavelength',
      'h/p',
      'accelerating voltage',
      '德布羅意',
      '波粒二象性',
      '電子繞射',
    ],
    intuitionZh:
      '唔單止光有粒子性，電子等微觀粒子亦都有波動性！佢嘅德布羅意波長 λ = h / p = h / (mv)，動量越大波長越短。當電子經加速電壓 V 加速時，電勢能轉成動能 eV = ½mv² = p²/(2m)，所以動量 p = √(2meV)，得出 **λ ∝ 1 / √V**！電壓加到 4 倍，波長會減半！',
    formula: 'λ = h / p = h / (mv)  |  eV = ½mv²  ⇒  λ = h / √(2meV)',
    markSchemeKeywords: [
      'wave-particle duality',
      'electron diffraction through graphite provides evidence for wave nature of electrons',
      'diffraction occurs when de Broglie wavelength is comparable to atomic spacing',
      'higher accelerating voltage → greater momentum → shorter wavelength → smaller diffraction rings',
    ],
    commonTrapZh:
      '見到加速電壓 V 變 4 倍，好多同學直接以為 λ 變 1/4！記住動能係 ½mv²，所以速度 v 同動量 p 只係跟 √V 走，結果 λ ∝ 1/√V，V × 4 時 λ 變 **½**（縮細一半），繞射環直徑亦會收細！',
    realLifeExampleZh:
      '電子顯微鏡 (Electron Microscope) 利用高速電子嘅超短德布羅意波長（比可見光短幾千倍），所以解像度極高，連病毒同原子晶格都睇得清清楚楚。',
    quickFollowUps: [
      '電子穿過石墨片時提高電壓，螢光幕上嘅圓環會點變？',
      '點解足球唔會出現明顯繞射現象？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },

  // =========================================================
  // 5. ELECTRICITY (WPH12) — 5 entries
  // =========================================================
  {
    key: 'drift-velocity',
    topicId: 'electricity',
    title: 'Current & Drift Velocity I = nqvA (電流與載流子漂移速度)',
    keywords: [
      'drift velocity',
      'i = nqva',
      'charge carrier',
      'carrier density',
      'free electrons',
      'series wires',
      'semiconductor',
      '漂移速度',
      '載流子密度',
    ],
    intuitionZh:
      '銅線入面嘅自由電子其實行得好慢（通常每秒得幾分之一個毫米！），但因為單位體積內嘅自由電子數量 n 極之龐大（~10²⁸ m⁻³），所以依然可以產生大電流。記住串聯電路處處電流 I 相同：同一條銅線駁去一條「更幼」嘅銅線，好似大馬路收窄變單程路，電子要行得更快先過得切，所以 v ∝ 1/A ∝ 1/d²！',
    formula: 'I = nqvA  (for electrons, q = e = 1.60 × 10⁻¹⁹ C)  |  A = πd² / 4',
    markSchemeKeywords: [
      'n = number of charge carriers per unit volume (m⁻³)',
      'v = mean drift velocity',
      'in series, current I is the same throughout',
      'smaller cross-sectional area A requires larger drift velocity v (v ∝ 1/A)',
      'semiconductors have much smaller n than metals, so higher v for same I and A',
    ],
    commonTrapZh:
      '直徑平方陷阱又嚟！兩條串聯銅線，Y 嘅直徑係 X 嘅一半（d_Y = ½ d_X），截面積 A 變咗 **1/4**，所以漂移速度 v 係變成 **4 倍**（唔係 2 倍，亦唔係變慢）！',
    realLifeExampleZh:
      '開燈制電燈即刻著，唔係因為電子由牆掣飛過去燈泡（漂移速度超慢），而係電場幾乎以光速傳遍成條電線，令燈絲入面本身已經喺度嘅電子即時一齊郁。',
    quickFollowUps: [
      '點解開掣電燈即刻著但電子漂移速度咁慢？',
      '金屬、半導體同絕緣體嘅 n 有咩分別？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'iv-characteristics',
    topicId: 'electricity',
    title: 'I-V Characteristics (燈絲、歐姆導體與二極管特性曲線)',
    keywords: [
      'i-v',
      'iv graph',
      'filament lamp',
      'ohmic',
      'diode',
      'thermistor',
      'lattice ions',
      'resistance',
      '伏安特性',
      '燈絲',
      '二極管',
    ],
    intuitionZh:
      '睇 I-V 圖（I 喺 y 軸、V 喺 x 軸）要小心：某一點嘅電阻係 **R = V / I**（即該點同原點連線斜率嘅倒數），唔係切線斜率倒數！燈絲 (filament lamp) 電流越大越熱，金屬晶格離子振動加劇，電子碰撞更頻密，所以電阻 R 上升，I-V 曲線向 V 軸彎平。二極管 (diode) 只容許正向電流通過（超過 threshold voltage ~0.6 V 後電流急升）。',
    formula: 'R = V / I  (NOT 1 / tangent gradient for non-ohmic components!)',
    markSchemeKeywords: [
      'ohmic conductor: current directly proportional to p.d. at constant temperature (straight line through origin)',
      'filament lamp: higher current increases temperature → lattice ions vibrate with greater amplitude',
      'more frequent collisions between free electrons and lattice ions → resistance increases',
      'diode: very high resistance in reverse bias; conducts sharply above threshold p.d. in forward bias',
    ],
    commonTrapZh:
      'Edexcel 寫燈絲電阻上升解釋題時，千祈唔好寫「電子撞電子」或者「電子郁得更慢所以發熱」！正確微觀因果鏈係：**電流 ↑ → 溫度 ↑ → 金屬晶格離子 (lattice ions) 振動幅度 ↑ → 自由電子同離子碰撞頻率 ↑ → 電阻 R ↑**！',
    realLifeExampleZh:
      '屋企舊式鎢絲燈膽最易喺「啱啱開掣嗰一瞬間」燒斷，正因為冷燈絲電阻細，開掣一刻嘅瞬時電流 (surge current) 特別大！',
    quickFollowUps: [
      '點樣由非線性 I-V 圖計某電壓下嘅電阻？',
      '燈絲電阻隨溫度上升嘅 3 分微觀解釋點寫？',
      'NTC 熱敏電阻點解同燈絲相反？',
    ],
  },
  {
    key: 'resistivity',
    topicId: 'electricity',
    title: 'Resistivity R = ρL/A (電阻率與恆體積拉伸陷阱)',
    keywords: [
      'resistivity',
      'r = rho l / a',
      'stretched wire',
      'constant volume',
      'length',
      'area',
      'ohm metre',
      '電阻率',
      '拉伸導線',
    ],
    intuitionZh:
      '電阻率 ρ（單位 Ω m）係物料本身嘅導電屬性，唔受形狀影響。電線越長 L，電子行越遠撞越多，R 越大；電線越粗 A，通道越闊，R 越細。記住經典「恆體積拉伸」題：將一條金屬線拉長到 2 倍長度，因為體積 V = AL 不變，佢同時會變幼一半（A → A/2），所以新電阻變做 **4R**！',
    formula: 'R = ρL / A  |  Constant volume stretch (L → nL, A → A/n): R_new = n²R',
    markSchemeKeywords: [
      'resistivity ρ is a property of the material (at a given temperature)',
      'unit of resistivity is Ω m (ohm metre)',
      'uniform stretching at constant volume: if length doubles, cross-sectional area halves',
      'resistance increases by a factor of 4',
    ],
    commonTrapZh:
      '睇清楚題目係「駁長一條相同粗幼嘅線（A 不變 → R 變 2 倍）」定係「將同一條線拉長 (stretched uniformly at constant volume → A 減半 → R 變 4 倍)」！另外單位係 Ω m，唔係 Ω m⁻¹！',
    realLifeExampleZh:
      '大功率冷氣機用嘅電線比手機叉電線粗好多（A 大得多），正係為咗壓低電阻 R = ρL/A，減少發熱耗電同避免電線過熱起火。',
    quickFollowUps: [
      '點解將導線拉長 3 倍電阻會變 9 倍？',
      '點用 R-L 圖斜率計電阻率 ρ？',
      'Edexcel 考試常見伏位係咩？',
    ],
  },
  {
    key: 'potential-divider',
    topicId: 'electricity',
    title: 'Potential Dividers with LDR & Thermistor (分壓器與感測電路)',
    keywords: [
      'potential divider',
      'voltage divider',
      'thermistor',
      'ntc',
      'ldr',
      'light dependent resistor',
      'voltmeter',
      'share of pd',
      '分壓器',
      '熱敏電阻',
      '光敏電阻',
    ],
    intuitionZh:
      '分壓器其實就係兩個電阻串聯「分餅仔」分電源電壓：邊個電阻佔總電阻比例越大，佢分到嘅電壓就越多！記住兩個感測器特性：NTC Thermistor 越「熱」電阻越「細」（更多載流子 n 被釋放）；LDR 越「光」電阻越「細」。做題第一秒必須睇清楚「電壓表 (V_out) 駁喺感測器定係固定電阻兩端」！',
    formula: 'V_out = V_in × R_out / (R₁ + R₂)  |  V₁ / V₂ = R₁ / R₂',
    markSchemeKeywords: [
      'NTC thermistor: as temperature increases, number density of charge carriers n increases so resistance decreases',
      'LDR: as light intensity increases, resistance decreases',
      'resistors in series share the supply p.d. in the ratio of their resistances',
      'smaller resistance takes a smaller share of p.d., leaving a larger share across the fixed resistor',
    ],
    commonTrapZh:
      '全卷最陰濕伏位：學生見到「溫度上升 → NTC 電阻下降」就即刻秒選「電壓表讀數下降」！但如果電壓表係駁喺**固定電阻 R₁** 兩端，R_thermistor 跌咗，總電流 I 上升，所以 V₁ = IR₁ 反而會**上升**！一定要睇清個 V 字駁邊度！',
    realLifeExampleZh:
      '街燈自動開關就係 LDR 分壓器：入黑後光線變暗 → LDR 電阻大升 → LDR 兩端分壓升高超過啟動值 → 自動開著街燈！',
    quickFollowUps: [
      '點解溫度升高會令 NTC 熱敏電阻阻值下跌？',
      '電壓表駁喺固定電阻 vs 駁喺 LDR 結果點唔同？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
  {
    key: 'emf-internal-resistance',
    topicId: 'electricity',
    title: 'E.M.F. & Internal Resistance (電動勢、端電壓與內阻)',
    keywords: [
      'emf',
      'e.m.f.',
      'internal resistance',
      'terminal pd',
      'lost volts',
      'v = e - ir',
      'v-i graph',
      'short circuit',
      '電動勢',
      '內阻',
      '端電壓',
      '內電壓降',
    ],
    intuitionZh:
      '真實電池入面都有化學物質阻力，叫做內阻 r。電動勢 ε 係電池每庫侖電荷提供嘅「總能量 (J C⁻¹)」，但當有電流 I 流出時，一部分電壓會消耗喺電池內部（lost volts = Ir），所以外面度到嘅端電壓只剩 V = ε - Ir。電流越大，內部消耗越多，端電壓就跌得越低！',
    formula: 'ε = V + Ir = I(R + r)  |  V = -rI + ε  (y-intercept = ε, gradient = -r)',
    markSchemeKeywords: [
      'e.m.f. is the work done / energy transferred per unit charge by the source (converting chemical to electrical energy)',
      'lost volts = Ir (p.d. across internal resistance)',
      'terminal p.d. V = ε - Ir',
      'V-I graph: y-intercept = ε, gradient = -r',
      'as external resistance decreases, current increases, so lost volts Ir increases and terminal p.d. V decreases',
    ],
    commonTrapZh:
      '睇 V-I 圖計內阻 r 時，千祈唔好用某一點直接計 V / I（V / I 係外電阻 R，唔係內阻 r！），亦唔好用 ε / I（嗰個係總電阻 R + r）。必須計直線嘅**斜率 (gradient = ΔV / ΔI = -r)**！',
    realLifeExampleZh:
      '冬天撻車（啟動汽車引擎）嗰一秒，車頭大燈會突然暗一暗：因為啟動摩打抽走極大電流 I，電池內阻嘅 lost volts (Ir) 暴增，導致全車端電壓 V 暫時下跌！',
    quickFollowUps: [
      '點解開大燈撻車時車燈會暗一下？',
      'E.M.F. 同 Potential Difference 定義有咩分別？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },

  // =========================================================
  // 6. PRACTICAL SKILLS (WPH13) — 2 entries
  // =========================================================
  {
    key: 'uncertainty',
    topicId: 'practical-skills',
    title: 'Percentage Uncertainty & Propagation (誤差傳遞與合成規則)',
    keywords: [
      'uncertainty',
      'percentage uncertainty',
      'half range',
      'resolution',
      'propagation',
      'error bar',
      'micrometer',
      'vernier',
      '百分誤差',
      '不確定度',
      '解像度',
    ],
    intuitionZh:
      '做實驗量度永遠有誤差：單次讀數用儀器解像度（一般數碼錶用最小刻度，刻度尺/兩端對齊通常用最小刻度或半格）；重複多次讀數就用 **Half range = ½(max - min)**。當公式涉及乘除時，將各變量嘅「百分誤差 (%U)」直接相加；如果變量有次方（例如 d² 或 r³），記住將佢嘅 %U **乘以次方數**！',
    formula: '%U = (Δx / x) × 100%  |  Half range = ½(x_max - x_min)  |  If y = ab²/c ⇒ %U(y) = %U(a) + 2%U(b) + %U(c)',
    markSchemeKeywords: [
      'percentage uncertainty = (absolute uncertainty / measured value) × 100%',
      'for repeat readings, uncertainty = half the range = ½(max - min)',
      'add percentage uncertainties when multiplying or dividing quantities',
      'multiply percentage uncertainty by the power/exponent (e.g. ×2 for d²)',
      'largest percentage uncertainty dominates the total uncertainty',
    ],
    commonTrapZh:
      'WPH13 三大扣分坑：(1) 公式有分母（除以 Δx）時「千祈唔好減誤差」，乘除永遠係**加**！(2) d² 係將 %U(d) 乘 2，唔係將百分數自己平方！(3) 計完要檢查邊個變量 %U 最大（通常係細直徑 d 或短伸長量 Δx），改善實驗建議要針對嗰個變量！',
    realLifeExampleZh:
      '用間尺量一張紙厚度（~0.1 mm）誤差超過 500%；聰明做法係疊起 100 張一齊量再除以 100，總絕對誤差不變但測量值變大 100 倍，百分誤差即刻縮到 1/100！',
    quickFollowUps: [
      '點樣減少量度細小長度或短時間嘅百分誤差？',
      '單次讀數 vs 重複讀數點搵絕對誤差？',
      'Edexcel WPH13 考試常見伏位係咩？',
    ],
  },
  {
    key: 'systematic-random',
    topicId: 'practical-skills',
    title: 'Systematic vs Random Errors, Accuracy & Precision (系統/隨機誤差、準確度與精密度)',
    keywords: [
      'systematic error',
      'random error',
      'zero error',
      'parallax',
      'accuracy',
      'precision',
      'repeatable',
      'mean',
      '系統誤差',
      '隨機誤差',
      '零點誤差',
      '準確度',
      '精密度',
    ],
    intuitionZh:
      '系統誤差 (Systematic error，例如千分尺 zero error) 會令每一次讀數都向同一個方向偏同樣距離，拉低**準確度 (accuracy)**，重複量 100 次計平均都救唔返，必須校準儀器或者扣減零誤差！隨機誤差 (Random error，例如人手撳秒錶反應時間) 令讀數上下飄忽，拉低**精密度 (precision)**，可以靠重複測量取平均值 (repeat and average) 去減輕！',
    markSchemeKeywords: [
      'systematic error: shifts all readings by the same amount in one direction; reduces accuracy; cannot be reduced by repeating and averaging',
      'random error: unpredictable fluctuations around the true value; reduces precision; reduced by taking repeat readings and finding the mean',
      'zero error causes a y-intercept shift on a linear graph without changing the gradient',
      'precision: how close repeated measurements are to each other (small spread)',
      'accuracy: how close the measured value is to the true value',
    ],
    commonTrapZh:
      '最易混淆 Accuracy 同 Precision：射箭全部中喺靶邊同一點 = **高 Precision（集中）、低 Accuracy（偏離靶心）**！另外記住：如果題目講有 zero error，對線性圖線嘅影響係整條線上下平移（y-intercept 變咗），但**斜率 gradient 不變**！',
    realLifeExampleZh:
      '屋企體重磅無企上去已經顯示 +1.5 kg（zero error），每次磅都準準地重咗 1.5 kg——呢個就係 systematic error，連磅十次取平均依然重咗 1.5 kg！',
    quickFollowUps: [
      'Zero error 對圖像斜率同截距有咩影響？',
      '點樣寫實驗減少 parallax error 嘅方法？',
      'Mark Scheme 必寫邊啲英文關鍵字？',
    ],
  },
];

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff.+\-/\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function lookupLocalConcept(
  query: string,
  conceptKey?: string,
  topicId?: TopicId
): LocalConceptEntry | null {
  // 1. Exact key match on conceptKey first
  if (conceptKey) {
    const targetKey = conceptKey.trim().toLowerCase();
    const direct = LOCAL_CONCEPTS.find((entry) => entry.key.toLowerCase() === targetKey);
    if (direct) return direct;
  }

  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return null;

  // 2. Direct key match inside query
  const exactKeyFromQuery = LOCAL_CONCEPTS.find(
    (entry) => entry.key.toLowerCase() === normalizedQuery
  );
  if (exactKeyFromQuery) return exactKeyFromQuery;

  // 3. Normalized keyword/title scoring with topicId boost
  const queryTokens = normalizedQuery.split(' ').filter((tok) => tok.length >= 2);

  let bestEntry: LocalConceptEntry | null = null;
  let bestScore = 0;

  for (const entry of LOCAL_CONCEPTS) {
    let score = 0;
    const normKey = normalizeText(entry.key.replace(/-/g, ' '));
    const normTitle = normalizeText(entry.title);

    if (normalizedQuery.includes(entry.key.toLowerCase()) || normalizedQuery.includes(normKey)) {
      score += 12;
    }

    if (normalizedQuery.includes(normTitle) || normTitle.includes(normalizedQuery)) {
      score += 10;
    }

    for (const kw of entry.keywords) {
      const normKw = normalizeText(kw);
      if (!normKw) continue;
      if (normalizedQuery === normKw) {
        score += 14;
      } else if (normalizedQuery.includes(normKw)) {
        const isCjk = /[\u4e00-\u9fff]/.test(normKw);
        score += isCjk || normKw.length >= 5 ? 9 : 4;
      } else if (normKw.length >= 4 && normKw.includes(normalizedQuery) && normalizedQuery.length >= 3) {
        score += 4;
      }
    }

    for (const msKw of entry.markSchemeKeywords) {
      const normMs = normalizeText(msKw);
      if (normMs && normalizedQuery.includes(normMs)) {
        score += 6;
      }
    }

    if (queryTokens.length > 0) {
      const haystack = `${normKey} ${normTitle} ${entry.keywords.map(normalizeText).join(' ')}`;
      for (const tok of queryTokens) {
        if (haystack.includes(tok)) {
          score += tok.length >= 4 ? 2.5 : 1.5;
        }
      }
    }

    // Apply topicId boost only when there is already a lexical signal
    if (score > 0 && topicId && entry.topicId === topicId) {
      score += 4;
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestScore >= 2.5 ? bestEntry : null;
}
