/* Feature-local tactical rules: unique roles, authored lessons and bounded UI skills. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:PreviousGame,UNITS:U,ENEMIES:E,ORDER,CAMPAIGN}=A;
  const combatRank=u=>A.effectiveRank?A.effectiveRank(u):u.rank||1;
  const legacyCampaign=CAMPAIGN.map(s=>({...s,rewards:[...(s.rewards||[])]}));
  const newHeroes=['elyms','exe'];
  Object.assign(U,{
    elyms:{name:'曳尔沐',role:'界面 · 自动跨路支援',cost:175,hp:250,cooldown:8,interval:2,damage:24,range:6,attribute:'light',damageClass:'ranged',color:'#72bea9',sheet:'heroes-a',row:0,maxRank:3,
      description:'场上有敌人时，界面信号每4秒恢复一点。消耗6点信号，可将一名射手的后续攻击转播到另一条路，造成75%伤害，持续8秒；也可将一名队友拉进卡栏暂存3秒，躲避落点攻击。两种操作共用28秒冷却，全队只能开启一个窗口；窗口开启期间停止充能。暂存期间停止一切产出，不会清除灼烧或追债。'},
    exe:{name:'Exe',role:'帧数 · 残像与修复',cost:225,hp:270,cooldown:9,interval:1.6,damage:30,range:7,attribute:'dark',damageClass:'ranged',color:'#9e86d0',sheet:'heroes-a',row:0,maxRank:3,
      description:'普攻有效命中后积累帧数，满6帧时追加一次基础伤害为60的残像攻击。每4次命中提升评分，最多增加15%攻速。也可保留满帧，用于修复错误格；这样会消耗帧数，不触发本次残像。三叠残像额外命中一个目标。残像攻击不会积累帧数，也没有按生命百分比处决的效果。'}
  });
  for(const k of newHeroes)if(!ORDER.includes(k))ORDER.push(k);
  Object.assign(U.zero,{hp:800,damage:48,cost:225,role:'主角 · 双向四连斩',description:'拥有较高生命、减伤能力和双向四连斩，优先保护身边最接近的队友。可攻击前后3格内最多四个目标；二叠覆盖相邻路，三叠强化最后一斩。受到重伤时触发紧急护盾，12秒内不会再次触发。远程对空、破盾、净化和水下作战仍需对应角色负责。仅可在商店永久购买，是可选的强力角色。'});
  Object.assign(U.blackFeather,{range:4.5,role:'后卫 · 双向标记',description:'可向前后4.5格内的敌人射击，优先处理绕进后排的敌人，对背袭敌人的伤害翻倍。二叠可攻击相邻路，并留下5秒标记；三叠击败被标记的目标时，会引爆其附近敌人。可以对空，但没有娜娜莉的对空加成；持续识破仍需九原负责。'});
  Object.assign(U.iroi,{role:'回复 · 压制灼烧',description:'每3.2秒治疗附近三路、前后两格内的队友。每名队友实际恢复生命时，会消退一层灼烧；三叠仍可为重伤队友提供持续回复。无法解除沉睡、惑音、封技或禁疗。若禁疗阻止了治疗，也无法消退灼烧。'});
  Object.assign(U.edgar,{role:'净化 · 行动恢复',description:'发现沉睡、惑音、封技或禁疗时立即净化，随后冷却5秒；没有异常时保留技能。优先清除惑音和沉睡。一叠、二叠、三叠分别净化1/3/6名队友，并使其短暂免疫异常。自身沉睡或封技时无法施放。灼烧需由伊洛伊通过治疗逐层消退。'});
  Object.assign(U.skia,{role:'地刺 · 掠行拦截',description:'敌人经过时，以穿甲地刺造成伤害。不阻挡敌人，可与普通角色部署在同一格。对背袭梦猎造成3倍伤害，对加急信使造成2倍伤害；每5秒最多绊停同一名背袭敌人一次。二叠附加减速。适合部署在后门入口，无法攻击飞行敌人。'});
  U.requiem.description='向敌人抛射攻击，并在地面留下持续伤害区域。可攻击前方敌人，以及身后2.5格内的地面敌人。二叠扩大攻击范围，三叠生成构造物。能应付近处绕后的敌人；远处的经济区仍需后卫、地刺保护，或及时撤离。';
  U.jiuyuan.description='持续识破本路的遮蔽与幻象，二叠扩大至相邻路；攻击真身时可暴露其弱点。也能揭示黑夜中的目标，普通攻击无法替代这种侦测。不具备后卫向前后双向射击的能力。';
  U.hania.description='每6秒为附近最多两名需要充能的队友缩短特殊技能冷却，优先选择剩余冷却较长的队友。可加速安魂曲的构造物和哈索尔的换位。同一队友6秒内只接受一次充能，多名哈尼娅的效果不叠加。';
  const upgrades={
    zero:['前后3格四连斩 · 800点生命','双向斩击覆盖相邻路','末斩强化 · 保留重伤护盾'],
    blackFeather:['本路双向射击 · 背袭双倍','兼顾邻路 · 标记5秒','击败标记目标触发范围爆发'],
    iroi:['治疗并消退一层灼烧','加强治疗量','重伤目标获得持续回复'],
    edgar:['异常出现即净化1人','净化邻路最多3人','净化最多6人 · 更长免疫'],
    skia:['背袭3倍 · 信使2倍 · 绊停有间隔','地刺附加减速','减速延长'],
    elyms:['相邻路转播 · 画外暂存','可以转播到任意路','窗口结束给予60护盾4秒'],
    exe:['6帧残像或修复1格','修复最多2格','残像追加第二目标 · 修复3格']
  };
  for(const [k,value]of Object.entries(upgrades)){A.UPGRADE_RULES[k]=value;U[k].upgrades=value;}
  for(const k of newHeroes)U[k].upgrades=upgrades[k];
  Object.assign(E,{
    emberCourier:{...E.fireRunner,name:'余火信使',hp:520,damage:20,rank:'normal',variant:'emberCourier',swallowable:true,lessonBurn:true,skill:'余火投递 · 五格预警',advice:'向同路五格内的前排投递余火，提前1.2秒预告。伊洛伊治疗逐层消退灼烧；撤回预警格也能避开。'},
    dreamCourier:{...E.weatherGirl,name:'梦呓信使',hp:540,damage:15,rank:'normal',variant:'dreamCourier',swallowable:true,lessonSleep:true,skill:'梦呓投递 · 五格预警',advice:'向同路五格内的前排投递梦呓，提前1.2秒预告，命中后使目标沉睡4秒。埃德嘉及时净化；治疗无法叫醒。'},
    genesisShell:{...E.bin,name:'荒芽壳兽',hp:400,armor:0,rank:'normal',reactionShell:'genesis',swallowable:false,weakness:['genesis']},
    delayRunner:{...E.runner,name:'瞬步信使',hp:210,speed:.28,rank:'normal',reactionShell:'delay',swallowable:true,weakness:['delay']},
    burnHealer:{...E.healer,name:'回生花仆',hp:420,rank:'elite',reactionShell:'burn',swallowable:true,weakness:['burn']},
    starShell:{...E.bin,name:'积影壳兽',hp:600,armor:0,rank:'elite',reactionShell:'star',swallowable:false,weakness:['star']},
    errorDrone:{...E.echoDrone,name:'错帧飞箱',hp:240,rank:'normal',air:true,variant:'errorDrone',swallowable:false}
  });
  A.ELITE_COUNTERS.rearHound=['skia','blackFeather','zero','requiem'];
  Object.assign(E.rearHound,{hp:900,armor:10,damage:42,advice:'从后门进入并向右离开。翳地刺3倍伤害，黑羽双向射击2倍；零与近处范围攻击可以补救。无法应对时可撤空该路，离开本身不扣店铺生命。'});
  A.ENVIRONMENTS.morpheus.counter=['fadeya','skia','blackFeather','zero'];
  A.ENVIRONMENTS.rider.counter=['iroi','fadeya'];
  A.ENVIRONMENTS.butterfly.counter=['jiuyuan'];
  A.BOSS_COUNTER_GUIDANCE.rider=[{label:'灼烧回复',choices:[['iroi']]},{label:'灼地减伤',choices:[['fadeya']]}];
  A.BOSS_COUNTER_GUIDANCE.butterfly=[{label:'持续识破',choices:[['jiuyuan']],note:'缺少九原时可用照明补给打开短暂窗口。黑羽已改为后卫。'}];
  A.BOSS_COUNTER_GUIDANCE.morpheus=[{label:'侵蚀续航',choices:[['fadeya'],['iroi']]},{label:'后门防线',choices:[['skia'],['blackFeather'],['zero'],['requiem']],note:'也可以提前撤空一路，让背袭梦猎离开；这会牺牲该路产出与正面防线。'}];

  const BOSS_TACTICAL_ADVICE={
    rider:'双翼鬼火攻击两侧，中间路安全；浊燃/浸染可压低大范围伤害。灼地可由法帝娅锚定减伤，灼烧靠伊洛伊治疗逐层压制。分散站位，横扫预警落下前撤回脆弱队友。',
    blackBook:'双线锁链扫两条路，中间留空；弱势环合可压制范围伤害。埃德嘉解除封技，普通攻击仍能继续。白藏打断的是精英施法；首领锁页用净化、换格或撤回应对。',
    bird:'娜娜莉优先对空；其他远程能补位但效率较低。避开风区，不用地刺承担空中火力。',
    butterfly:'九原可持续识破蝶影；没有九原时，可花费本局75方斯购买照明，获得10秒输出机会。黑羽负责守住后门，不能替代侦测。',
    serenetti:'用埃德嘉清除沉睡、惑音和禁疗；没有净化角色时，可花费本局100方斯购买消解。先解除禁疗，再为队友治疗。',
    musicKing:'错拍落点交错，格间留有空隙；延滞/浸染压制范围技。看节拍格预警，留后方空格给哈索尔；也可主动撤回。浔只暂停时间，不能永久取消首领技能。',
    morpheus:'法帝娅降低侵蚀，伊洛伊恢复生命。翳或黑羽拦后门；安魂曲补近处范围，或撤空一路止损。',
    whale:'海月可直接攻击水下目标，普通远程需等敌人浮出。鲸鱼吐浪前预警3.6秒，在两行三列形成6格水域，持续14秒；没有水上支撑的陆地角色会被卷走。鲸鱼随后游入水域连击，再跃回潜没。延滞或创生可降低范围伤害。',
    arachne:'赤幕合围会在中心格周围织网，中心格安全；延滞或覆纹可压制该范围技能。把薄荷放在后方、真红放在前方，让旋风转为火焰烧掉蛛网。无法转焰时，可换格或等蛛网消失后再升级。',
    mammon:'卡厄斯负责破能量盾，达芙蒂尔削甲，二叠灵可也能协助。保留周转金，击破钱袋可追回被抽走的方斯。',
    debtCollector:'追债标记可通过撤回、哈索尔换位或击破目标解除。提前留出空格，供哈索尔搬运或撤回后重建。',
    boss:'分散火力清理部属，用阿德勒在前排承伤；自身护盾不能替后排挡技能。观察罐头齐射落点，必要时撤回。',
    parcelKing:'翳可拦截高速信使，浔提供短暂停顿。优先清理运输部属，避免多路同时被近身。',
    foreman:'用达芙蒂尔或二叠灵可削甲；队友受到禁疗时，先由埃德嘉清除，再进行治疗。震地预警期间可撤回队友。'
  };
  for(const [kind,advice]of Object.entries(BOSS_TACTICAL_ADVICE))E[kind].advice=advice;
  const lessonData=[
    ['mint','开店与经济',['box'],'先用小吱生产方斯，再用薄荷守住两路。波次预告会提示敌人从哪条路来。'],
    ['adler','让护盾站在前面',['auraGloves'],'阿德勒用自身护盾在前排承伤；后排仍需避开技能落点，护盾不能挡住所有地形伤害。'],
    ['mint','三路布防与支援',['box','bill'],'将薄荷分配到三条来敌路线，阿德勒站在前方承伤。用经济、护盾与输出配合完成布防。'],
    ['requiem','爆炸覆盖一群敌人',['box','bill'],'安魂曲的抛射与地面持续伤害适合对付成群敌人；近处身后的敌人也会被波及。'],
    ['iroi','回复压住灼烧',['emberCourier'],'余火信使会给前排叠加灼烧。把伊洛伊放在受击前排后方一至两列；实际治疗会消退一层灼烧，范围外的队友无法受益。'],
    ['edgar','叫醒你的队友',['dreamCourier'],'梦呓信使会提前1.2秒预告沉睡落点。把埃德嘉放在受击者同路后方一至两列，二叠才覆盖邻路；治疗无法叫醒沉睡的同事。'],
    ['daffodil','拆掉重甲',['bin'],'达芙蒂尔贴近削甲，后排再集中输出。用普通伤害硬磨重甲会更慢。'],
    ['sakiri','吞噬与消化空窗',['bin','bandage'],'早雾可直接吞掉普通地面目标；精英需先削减至低生命。消化期间，要由队友挡住下一名敌人。'],
    ['nanally','空中的另一条战线',['paperSquadron','flyer'],'地刺和近地阻挡不能处理飞兵。娜娜莉优先对空，其他远程角色可以低效率补救。'],
    ['skia','地刺不需要挡路',['runner','rearHound'],'地刺与普通角色共格，对高速信使和从后方进入的梦猎特别有效；飞兵不会踩中。'],
    ['blackFeather','后门与撤离',['rearHound'],'黑羽向前后两侧射击。没有后卫时，可让零回防、用安魂曲覆盖近处，或撤空一路让梦猎离开。'],
    ['jiuyuan','看见才有机会',['prismMoth'],'九原可揭示幻象与黑暗；黑羽擅长后卫输出，不能替代持续侦测。'],
    ['crimson','把旋风接成火焰',['bopp'],'真红放在薄荷前方接风。火焰可以清理涂鸦，直接增加角色数量不能解除封格。'],
    ['xun','高速目标与时间窗口',['rainman','runner'],'浔可暂停本路，为迎击高速敌人争取时间；同路多人共享冷却，不能无限时停。'],
    ['lingko','攻击节奏形成连携',['bin','shield'],'灵可跟随前方输出；二叠分身帮助削甲。先建好攻击链，再花钱升叠。'],
    ['haiyue','水下与浮出窗口',['cascadeKoi','diver'],'海月对水下目标有优势。没有海月时，可等敌人浮出后集火，但时间和防线压力更大。'],
    ['fadeya','环境伤害需要锚定',['fireRunner'],'法帝娅保护一片地形内的队友，伊洛伊负责恢复已损失的生命；只堆护盾不够。'],
    ['hathor','给搬运留一个空位',['veilDoll','trailerOctopus'],'哈索尔把危险格队友搬到后方空位。提前留空格，也可以主动撤离受威胁队友。'],
    ['chaos','能量盾不是护甲',['cardboardCastle','shield'],'卡厄斯拆能量盾，达芙蒂尔拆护甲；混合敌人需要选择先处理哪一个。'],
    ['baicang','打断正在发生的事',['cursedBlade','decomposer'],'白藏可取消精英蓄力，时停只是暂停。先读预警，再决定打断、撤离或硬扛。'],
    ['hania','构造物的工作周期',['bin','box'],'三叠安魂曲生成构造物，哈尼娅缩短等待。同一目标不能靠多个哈尼娅无限充能。'],
    ['elyms','空路火力自动支援',['runner','box'],'曳尔沐本路来敌时，邻路最多三名空闲远程会自动支援；来源路出现敌人立即回防。角色保持原位与攻击节奏，三叠扩大到两路距离。'],
    ['exe','帧数自动修复',['errorDrone','bin'],'Exe满6帧优先自动修复附近错误格，没有可修复格时自动释放残像；两者消耗同一份帧数。靠近传送门会自动修门6秒，期间停止攻击。']
  ];
  const chapters=lessonData.map(([kind,title,enemies,tip],i)=>({id:i===2?'formation-basics':'role-'+kind,name:title,phase:'lesson',trial:i===2?['mint','adler']:[kind],reward:i===0||i===2?null:kind,rewards:i===0||i===2?[]:[kind],
    waves:3,money:i<3?375:i<8?450:550,hp:i<3?.7:i<10?.82:1,count:4,
    pool:['box','bill',...enemies],encounters:enemies.slice(),lesson:{title,tip,enemies,partners:kind==='crimson'?['mint']:kind==='lingko'?['nanally']:kind==='hania'?['requiem']:[],mirrors:kind==='jiuyuan',fire:kind==='fadeya'},
    intro:tip+' 第一波建立防线，第二波观察机制，第三波组合运用。',space:kind==='haiyue'?'pond':kind==='jiuyuan'?'night':kind==='elyms'?'offline':kind==='exe'?'error':null}));
  const exams=[
    ['reaction-light','创生与延滞','xun',['mint','skia'],['genesisShell','delayRunner'],null,null,'用光与灵形成创生，打开荒芽护壳；光与相形成延滞，限制瞬步信使。先在同路搭出属性组合，再让相关属性的攻击命中。'],
    ['reaction-dark','浊燃与黯星','requiem',['adler','haiyue'],['burnHealer','starShell'],null,null,'咒与暗的浊燃可压制恢复；暗与魂的黯星积蓄后爆发，打开积影护壳。'],
    ['exam-fire','余烬中的交接','iroi',['fadeya','edgar'],['emberCourier','fireRunner'],'rider',null,'治疗可压住灼烧，锚定可减轻灼地；躲避大范围预警，不要把所有辅助挤在同一格附近。'],
    ['exam-air','空中与地面的取舍','nanally',['daffodil'],['flyer','bin'],'bird',null,'对空与破甲同时出现。用护盾与破甲队友守住地面，给娜娜莉留出输出环境。'],
    ['exam-night','失电街区','jiuyuan',['blackFeather'],['prismMoth','rearHound'],'butterfly','night','识破负责正面幻象，后卫照顾背袭；资源不够时撤空一条后门路线。'],
    ['exam-pond','倒映莲池','haiyue',['hathor','iroi'],['diver','cascadeKoi'],'whale','pond','固定水路与海囚跃击会交替出现。海月可抢水下窗口输出，也可在浮出时集中火力。'],
    ['exam-offline','断讯下的锁页','elyms',['edgar'],['chainAcolyte','runner'],'blackBook','offline','断讯会限制跨路支援，锁页会封住人物技能；专线不能替代净化。'],
    ['exam-rear','选择守住谁','blackFeather',['fadeya','skia'],['rearHound','box'],'morpheus',null,'侵蚀与后门会同时施压。可以守住重要产出，也可以提前撤空被绕后的路线，让梦猎向右离开。'],
    ['exam-errors','修复最后的通道','exe',['chaos','daffodil'],['errorDrone','coinImp'],'mammon','error','错误格、护盾与重甲会共同出现。让Exe靠近错误格自动修复，击破钱袋，并安排不同角色分工。']
  ];
  for(const [id,name,trial,partners,enemies,boss,space,tip]of exams)chapters.push({id,name,phase:'exam',trial:[trial],rewards:[],reward:null,waves:4,money:700,hp:1.04,count:6,boss,space,bossHealth:boss==='morpheus'?6000:12000,
    pool:['box',...enemies],encounters:enemies.slice(),lesson:{title:name,tip,enemies,partners},intro:tip});
  const legacyTactical=chapters.slice();
  // Authored campaign: an opening, a developing front and a final push; relief remains deliberate.
  const act=(id,name,rhythm,trial,rewards,enemies,tip,options={})=>({id,name,rhythm,phase:options.boss?'exam':'mission',trial,rewards,reward:rewards[0]||null,
    waves:4,money:500,hp:1.18,damage:1.12,count:5,lanes:[0,1,2,3,4],counts:[7,11,15,19],gaps:[4,3.2,2.8,2.5],
    pool:['box','bill',...enemies],encounters:enemies.slice(),lesson:{title:name,tip,enemies,partners:options.partners||[],mirrors:enemies.includes('prismMoth'),fire:enemies.includes('fireRunner')},intro:tip,...options});
  chapters.splice(0,chapters.length,
    act('shift-opening','最后一单','热身',['adler'],['adler'],['box','bill'],'小吱维持收入，薄荷看住来路，阿德勒站在需要保护的射手前一格。第一波守两侧，第二波起中央来路也会开放；后半段会成组送达，留钱补防。',{waveLanes:[[1,3],[1,2,3],[1,2,3]],normalGrowth:0.16,waves:3,money:375,hp:1.1,damage:1.16,lanes:[1,3],counts:[5,9,14],gaps:[4.5,3,2.5]}),
    act('shift-rush','晚高峰','敌潮',['requiem','sakiri'],['requiem','sakiri'],['box','bill','bandage'],'第三波起五条来路都会进货，及时补上两侧空路。用爆炸覆盖密集敌群；早雾消化时，让其他队友接住空窗。',{waveLanes:[[1,2,3],[1,2,3],[0,1,2,3,4],[0,1,2,3,4]],normalGrowth:0.12,money:450,hp:1.15,damage:1.2,lanes:[1,2,3],counts:[7,11,16,20],gaps:[3.2,2.3,1.9,1.75]}),
    act('shift-armor','重甲封街','破阵',['daffodil','lingko'],['daffodil','lingko'],['bin','runner'],'达芙蒂尔站在盾手同列或前一列，贴近重甲拆甲；灵可放在输出后方积蓄连携。铁桶和能量盾不是同一种防御。',{gaps:[3.8,2.9,2.5,2.15],heavyGrowth:0.045,normalGrowth:0.11,money:500,hp:1.16,damage:1.18,counts:[6,10,13,16]}),
    act('shift-air','天桥失守','首领',['nanally'],['nanally'],['flyer','bin'],'把对空火力留给娜娜莉，近战守住地面。空中首领的大范围预警落下前，撤回会被击倒的队友。',{normalGrowth:0.1,damage:1.17,boss:'bird',bossHealth:13500,bossDamage:1.05,waves:5,money:650,hp:1.17,partners:['daffodil','adler'],counts:[6,10,13,16,11],gaps:[4,3,2.5,2.2,2.6]}),
    act('shift-backdoor','后巷急件','伏击',['skia','blackFeather'],['skia','blackFeather'],['runner','rearHound'],'前门快递与后门梦猎同时到达；第三波起伏击会扩到两侧外路。翳放在后门脚下，黑羽留在经济区；两侧攻击各有距离。',{waveLanes:[[1,3],[1,3],[0,1,3,4],[0,1,3,4]],gaps:[3.8,2.8,2.35,2],normalGrowth:0.12,damage:1.23,money:550,hp:1.28,lanes:[1,3],counts:[7,10,14,18]}),
    act('shift-till','守住收银台','自由挑战',[],[],['rearHound','runner','bin'],'这次没有新同事。选择守住产钱区，或提前撤空被背袭的一路；正面漏怪仍会扣生命。',{normalGrowth:0.1,money:550,hp:1.32,damage:1.24,partners:['skia','blackFeather'],counts:[9,14,19,23],gaps:[3.6,2.6,2.15,1.95],immediate:true}),
    act('shift-embers','余火救援','救援',['iroi','fadeya'],['iroi','fadeya'],['emberCourier','fireRunner'],'伊洛伊放在受击前排后方一至两列，治疗逐层灭火；法帝娅减轻灼地。看清落点也能主动撤回。',{gaps:[4,3,2.6,2.3],normalGrowth:0.085,damage:1.18,hp:1.2,money:600,partners:['adler'],counts:[7,10,14,18]}),
    act('shift-lock','锁页夜班','首领',['edgar','baicang'],['edgar','baicang'],['dreamCourier','chainAcolyte'],'梦呓会让队友沉睡，锁页会封住技能。埃德嘉放在主力旁边及时净化；白藏能取消普通精英施法，不能直接取消首领大招。',{packetSize:2,normalGrowth:0.055,damage:1.12,boss:'blackBook',bossTroops:['chainAcolyte','box','bill'],bossHealth:13000,bossDamage:1,waves:5,money:700,hp:1.2,partners:['iroi','adler'],counts:[6,10,13,16,12],gaps:[4,3.2,2.8,2.5,3.2]}),
    act('shift-flame','烧穿封锁','短突围',['crimson'],['crimson'],['bopp','box'],'薄荷后置、真红靠前接风；龙焰射程较短，别让盾手把敌人挡在火焰末端之外。突破三轮包围即可离开。',{heavyBudget:2,normalGrowth:0.08,damage:1.16,hp:1.2,waves:3,money:600,partners:['mint'],counts:[10,15,21],gaps:[3,2.3,2]}),
    act('shift-relief','换班时刻','缓冲',['hathor','hania'],['hathor','hania'],['box','veilDoll'],'留出后方空位，让哈索尔搬走被锁定的队友。敌人暂时稀疏，可以试试哈尼娅配合三叠安魂曲。',{waves:2,money:750,hp:1.02,damage:1.04,lanes:[1,3],partners:['requiem'],counts:[7,11],gaps:[4.3,3.4]}),
    act('shift-light','接通另一条路','环合',['elyms','xun'],['elyms','xun'],['genesisShell','delayRunner'],'光与灵开启创生护壳，光与相形成延滞。把曳尔沐放在受压路，邻路最多三名空闲远程会自动支援；来源路来敌就立即回防。',{gaps:[3.8,2.8,2.35,2],normalGrowth:0.11,money:650,hp:1.36,damage:1.25,partners:['mint','skia'],counts:[8,12,16,21]}),
    act('shift-dark','暗处的回声','环合',['haiyue'],['haiyue'],['burnHealer','starShell'],'安魂曲的暗、阿德勒的咒、海月的魂组成两种解法：浊燃抑制恢复，黯星打开积影护壳。',{gaps:[4,3,2.6,2.3],normalGrowth:0.085,money:650,hp:1.28,damage:1.22,partners:['requiem','adler'],counts:[8,13,17,21]}),
    act('shift-pond','倒映莲池','空间',['haiyue'],[],['diver','cascadeKoi'],'第二、四路固定水面。海月抢水下输出窗口，普通同事铺救生浮座后入水支援。',{gaps:[4,2.9,2.4,2.05],aquaticDamage:1.26,aquaticGrowth:0.065,aquaticHealth:1.28,normalGrowth:0.12,space:'pond',money:650,hp:1.32,damage:1.26,partners:['iroi','hathor'],counts:[8,12,16,19]}),
    act('shift-night','迷雾异象','首领',['jiuyuan'],['jiuyuan'],['prismMoth','rearHound'],'先守两路，第二波练习识破，第三波开放五路并加入背袭。九原揭示暗区与蝶影，翳放在后门脚下，黑羽辅助清理蝶影。前排留在侦测范围内，别把敌人长期挡在暗区；应急电池能打开短暂照明窗口。',{waveLanes:[[1,3],[1,2,3],[0,1,2,3,4],[0,1,2,3,4],[0,1,2,3,4]],waveEnemies:[['box'],['prismMoth','box'],['prismMoth','rearHound'],['prismMoth','rearHound'],['prismMoth','rearHound']],normalGrowth:0.075,space:'night',boss:'butterfly',bossHealth:15500,bossDamage:1.06,waves:5,money:700,hp:1.28,damage:1.22,partners:['skia','blackFeather','nanally'],counts:[7,11,15,18,13],gaps:[4,3.1,2.6,2.3,2.9]}),
    act('shift-offline','忙音中的撤离','空间',['elyms'],[],['runner','dreamCourier'],'每20秒断讯6秒，跨路支援会中断。同路布局始终有效；曳尔沐会自动维持火力支援专线，来源路来敌时立即回防。',{gaps:[4,3,2.5,2.15],normalGrowth:0.1,space:'offline',money:650,hp:1.36,damage:1.25,partners:['edgar','iroi'],counts:[8,13,18,23],immediate:true}),
    act('shift-error','错误回廊','空间',['exe','chaos'],['exe','chaos'],['errorDrone','cardboardCastle'],'第二波先用卡厄斯处理纸板城堡的能量盾，第三波再加入飞行错误机。Exe满6帧优先自动修复附近错误格，没有错误格时自动释放残像；卡厄斯处理能量盾。错误格只有六秒，换格和等待也成立。',{waveLanes:[[1,2,3],[1,2,3],[0,1,2,3,4],[0,1,2,3,4],[0,1,2,3,4]],waveEnemies:[['box'],['cardboardCastle'],['errorDrone','cardboardCastle'],['errorDrone','cardboardCastle'],['errorDrone','cardboardCastle']],normalGrowth:0.085,space:'error',waves:5,money:700,hp:1.32,damage:1.23,partners:['nanally'],counts:[7,11,15,18,21],gaps:[4,3.1,2.65,2.35,2.2]}),
    act('shift-dreamtide','潮汐交界','综合首领',[],[],['rearHound','diver','box'],'海囚守住莲池，后门梦猎穿插进攻。海月守水路，浮座承接支援；翳或黑羽看后门。海啸预警一条旱路的最前3列，及时撤回再补防；冲走不会把陆地变成水格。',{aquaticDamage:1.16,aquaticGrowth:0.04,aquaticHealth:1.18,normalGrowth:0.085,space:'pond',boss:'whale',bossHealth:13000,bossDamage:1.08,waves:5,money:750,hp:1.26,damage:1.2,partners:['haiyue','iroi','blackFeather','skia'],counts:[8,12,16,20,14],gaps:[4,3.1,2.7,2.4,2.85],immediate:true}),
    act('shift-finale','空号终局','终局',[],[],['errorDrone','coinImp','bin','shield'],'错误格、钱袋与重甲会同时施压。Exe会自动修复附近错误格，也可换格等待，拆掉能量盾与护甲；首领预警覆盖主力时及时撤离重建。',{normalGrowth:0.085,space:'error',boss:'mammon',bossHealth:18500,bossDamage:1.03,bossTroops:['coinImp','box','bill'],heavyBudget:2,waves:6,money:750,hp:1.34,damage:1.25,partners:['exe','chaos','daffodil','nanally'],counts:[8,11,14,17,20,14],gaps:[3.8,3.1,2.7,2.5,2.3,3],waveEnemies:[['box'],['coinImp','box'],['bin','shield'],['errorDrone','coinImp'],['errorDrone','shield','bin'],['coinImp','bin']]})
  );
  // Keep the opening teachable and the authored relief chapter calm. Later acts
  // add endurance gradually without shortening attack tells or speeding enemies.
  chapters.forEach((stage,index)=>{stage.pressure=stage.rhythm==='缓冲'?1:1+Math.max(0,index-2)*.008;});
  // A larger closing push, with the opening and relief chapters still restrained.
  // Keep the elite cap and arrival intervals: extra bodies are not extra bosses.
  chapters.forEach((stage,index)=>{
    const last=stage.counts.length-1;
    stage.finalWaveBaseCount=stage.counts[last];
    stage.finalWaveExtra=stage.rhythm==='缓冲'?2:index<3?3:index<9?5:index===17?10:7;
    stage.counts[last]+=stage.finalWaveExtra;
  });
  for(const stage of chapters)if(stage.boss){stage.intro+='击败首领即完成任务，余下部属撤离。';stage.lesson.tip=stage.intro;}
  CAMPAIGN.splice(0,CAMPAIGN.length,...chapters);
  function normalizeProgress(value={}){
    const v=value||{},recruited=new Set((Array.isArray(v.recruited)?v.recruited:[]).filter(k=>k!=='zero'&&ORDER.includes(k)));
    const count=(n,max)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
    let done=new Set();
    if(v.version===6||!v.version){
      done=new Set(Array.isArray(v.completed)?v.completed.filter(id=>chapters.some(s=>s.id===id)):chapters.slice(0,count(v.cleared,18)).map(s=>s.id));
    }else{
      let oldDone=new Set();
      if(v.version===5){oldDone=new Set(Array.isArray(v.completed)?v.completed.map(id=>id==='role-zero'?'formation-basics':id):legacyTactical.slice(0,count(v.cleared,32)).map(s=>s.id));}
      else{
        const raw=count(v.cleared,100),mapped=[2,3].includes(v.version)?raw<=19?raw:raw<=22?19:raw-3:raw;
        if(mapped>0)oldDone.add('role-mint');if(mapped>=2)oldDone.add('formation-basics');
        for(const stage of legacyCampaign.slice(0,mapped))for(const k of stage.rewards||[])oldDone.add('role-'+k);
      }
      for(const stage of legacyTactical)if(oldDone.has(stage.id))for(const k of stage.rewards)recruited.add(k);
      let cleared=0;while(cleared<32&&oldDone.has(legacyTactical[cleared].id))cleared++;
      // Keep proportional campaign completion and every previously earned regular recruit.
      done=new Set(chapters.slice(0,Math.floor(cleared*18/32)).map(s=>s.id));
    }
    for(const stage of chapters)if(done.has(stage.id))for(const k of stage.rewards)recruited.add(k);
    let cleared=0;while(cleared<18&&done.has(chapters[cleared].id))cleared++;
    return {version:6,cleared,completed:chapters.filter(s=>done.has(s.id)).map(s=>s.id),recruited:ORDER.filter(k=>recruited.has(k))};
  }
  function unlockedRoster(progress,meta={}){const p=normalizeProgress(progress),owned=new Set(['chiz','mint',...p.recruited,...A.normalizeMeta(meta).owned]);return ORDER.filter(k=>owned.has(k));}
  function completeCampaign(value,g){const p=normalizeProgress(value);if(g.mode==='campaign'&&g.phase==='won'&&g.stageIndex<=p.cleared){p.completed.push(chapters[g.stageIndex].id);return normalizeProgress(p);}return p;}
  U.zero.description=U.zero.description.replace('优先保护身边最接近的队友','攻击身边的敌人');
  for(const e of ['emberCourier','genesisShell','delayRunner','burnHealer','starShell','errorDrone']){E[e].advice=E[e].reactionShell?'同路搭出对应环合属性，让相关攻击命中打开护壳。':e==='emberCourier'?'伊洛伊治疗逐层消退灼烧；先处理禁疗。':e==='errorDrone'?'飞行目标，娜娜莉优先处理；Exe可以参与对空。':E[e].advice;}
  const statusKeys=['confusedUntil','sleepUntil','sealedUntil','antihealUntil'];
  const relayKinds=new Set(['mint','nanally','blackFeather','elyms','exe']);
  const SPACE_RULES={
    night:{name:'迷雾异象',tip:'角色照常攻击，迷雾只遮蔽己方阵容与状态。使用驱雾灯照明12秒；入场3个，每14秒补1个，击倒敌人也会掉落。',color:'#8e81b8'},
    pond:{name:'倒映莲池',tip:'第二、四路为水路。海月擅长水下，普通角色可以等待浮出窗口。',color:'#65b9bd'},
    offline:{name:'断讯城区',tip:'每20秒断讯6秒。跨路治疗与连携受阻，同路阵容照常工作；曳尔沐维持一条专线。',color:'#83af9c'},
    error:{name:'错误回廊',tip:'错误格短暂限制部署与升级，最多六格。Exe可消耗帧数修复，也可以换格或等待。',color:'#a58fc5'}
  };
  class Game extends PreviousGame{
    constructor(options={}){
      super(options);this.tactics=true;
      const p=normalizeProgress({version:6,cleared:options.cleared||0,recruited:options.recruited||[]});
      this.available=this.sandbox||this.demo?ORDER.slice():[...new Set([...unlockedRoster(p,this.meta),...(this.chapter?.trial||[])])];
      this.trial=this.chapter?.trial||[];this.deck=[...new Set(options.deck||this.deck)].filter(k=>this.available.includes(k)).slice(0,10);
      if(!this.deck.length)this.deck=this.available.slice(0,10);
      this.spaceRule=this.chapter?.space||null;this.spaceClock=0;this.errorCells=[];this.errorSafe=new Map();this.nextErrorAt=12;this.nextRearWarning=0;
      this.screen={signal:0,readyAt:0,active:null};this.heldUnit=null;this.exeRepairReadyAt=0;this.lessonEvidence={};this.tacticalStats={rearExits:0,backlineLost:0,burnRemoved:0,cleansed:0,repairs:0,relayCasts:0,escapeCasts:0,reactionBreaks:0};
      this.retreatMemory=new Map();
    }
    spawn(kind,lane,options={}){
      const e=super.spawn(kind,lane,options);if(!e)return e;
      if(this.chapter){
        const d=E[kind],late=Math.max(0,Math.min(4,this.wave-1));
        if(d.fieldItem){e.hp=e.maxHp=d.hp;e.armor=d.armor||0;}
        else if(d.boss){e.maxHp=Math.round(Math.min(e.maxHp,this.chapter.bossHealth||12000)*this.chapter.pressure);e.hp=e.maxHp;e.damageScale=(e.damageScale||1)*(this.chapter.bossDamage??1);}
        else{
          // Later waves build pressure; armored targets retain their counterplay instead of doubling armor.
          const aquatic=d.aquatic&&this.spaceRule==='pond',heavy=['armored','elite'].includes(d.rank);
          const growth=1+late*(aquatic?(this.chapter.aquaticGrowth??.025):heavy?(this.chapter.heavyGrowth??.03):(this.chapter.normalGrowth??.055)),cap=aquatic?Math.min(1,(this.chapter.aquaticHealth??1.12)/this.chapter.hp):1;
          e.hp=e.maxHp=Math.round(e.maxHp*growth*cap*(['box','bill','runner'].includes(kind)?this.chapter.pressure:1));e.damage*=aquatic?Math.min(this.chapter.aquaticDamage??1.12,this.chapter.damage||1):(this.chapter.damage||1)*(1+late*.015);
        }
      }
      return e;
    }
    kill(e,swallowed=false){
      super.kill(e,swallowed);
      if(this.chapter?.boss===e.kind&&this.wave===this.maxWaves&&e.hp<=0&&this.phase==='running'){
        // The named boss is the mission objective. Its remaining troops retreat without rewards.
        this.spawns=[];for(const troop of this.enemies)if(troop!==e&&troop.hp>0){troop.hp=0;troop.escaped=true;}
        this.phase='won';this.emit('end',{won:true});
      }
    }
    endlessBossAt(block){
      super.endlessBossAt(block);
      if(!this.orderedOpening){
        const first=this.endlessBosses.splice(0,A.BOSS_ORDER.length),opening=new Set(['rider','blackBook','bird']);
        this.endlessBosses.unshift('bird',...first.filter(k=>opening.has(k)&&k!=='bird'),...first.filter(k=>!opening.has(k)));this.orderedOpening=true;
      }
      return this.endlessBosses[block];
    }
    endlessBalance(block,size=1){
      const balance=super.endlessBalance(block,size);
      balance.health=size===1?.42+Math.min(block,20)*.12:size===2?1.15+Math.min(Math.max(0,block-11),12)*.12:1.05+Math.min(Math.max(0,block-16),15)*.12;
      return balance;
    }
    spaceForWave(wave){
      // The three-wave forecast and the arena share the same seeded boss encounter.
      // A whale cycle always supplies its water lanes before the boss arrives.
      if(wave<1)return null;
      if(this.endlessEncounter(Math.floor((wave-1)/A.ENDLESS_CYCLE_WAVES)).includes('whale'))return 'pond';
      return wave<10?null:['night','offline','error'][(Math.floor((wave-1)/9)-1)%3];
    }
    beginWave(){
      if(this.endless&&this.wave>0&&this.spaceForWave(this.wave+1)!==this.spaceRule){
        this.warnSpaceTransition();
        if(this.time<this.spaceTransition.at)return;
      }
      super.beginWave();
      if(this.chapter){
        const s=this.chapter,first=this.wave===1,final=this.wave===this.maxWaves;
        const count=s.counts[Math.min(this.wave-1,s.counts.length-1)];
        this.spawns=[];let elites=0;
        for(let i=0;i<count;i++){
          const special=(!first||s.immediate)&&i%(s.rhythm==='敌潮'?4:3)!==0;
          const pool=s.waveEnemies?.[this.wave-1]||s.lesson.enemies;
          let kind=special?pool[(Math.floor(i/2)+this.wave-2+pool.length)%pool.length]:i%3===2?'bill':'box';
          if(['elite','armored'].includes(E[kind].rank)&&++elites>(s.heavyBudget??2+Math.floor(this.stageIndex/6)))kind=i%2?'bill':'box';
          const paired=!first&&s.rhythm!=='缓冲'&&!E[kind].rear&&!E[kind].aquatic,packet=paired?(this.wave>=3?(s.packetSize??3):2):1;
          const lanes=s.waveLanes?.[this.wave-1]||s.lanes;const lane=lanes[((paired?Math.floor(i/packet):i)+this.wave-1)%lanes.length];
          this.spawns.push({kind,lane,campaignPair:paired?i%packet:0});
        }
        if(final&&s.boss)this.spawns.splice(2,0,{kind:s.boss,lane:2});
        this.bossWave=!!(final&&s.boss);this.regularWave=!this.bossWave;this.spawnTimer=first?9:3;this.wavePacketSize=1;
        this.waveHint=s.rhythm+' · '+(this.bossWave?'首领入场，观察落点并保留撤回资金。':final?'最后一波，守住当前阵线。':s.intro);
      }

      if(this.endless){
        const prior=this.spaceRule;this.spaceRule=this.spaceForWave(this.wave);if(prior!==this.spaceRule){this.errorCells=[];this.errorSafe?.clear();}
        if(this.spaceTransition?.wave===this.wave)this.spaceTransition=null;
        this.waveHint=(this.waveHint||'')+(this.spaceRule?' 本阶段空间：'+SPACE_RULES[this.spaceRule].name+'。':'')+' 十卡编队持续作战，可以撤退或牺牲局部防线。';
      }
    }
    warnSpaceTransition(){
      const wave=this.wave+1,to=this.spaceForWave(wave);
      if(!this.endless||!this.wave||to===this.spaceRule||this.spaceTransition?.wave===wave)return;
      this.spaceTransition={wave,to,at:this.time+Math.max(6,8.1-(this.waveWait||0))};
      this.emit('warning');
    }
    nextEncounter(){this.resumeFormation=true;try{return super.nextEncounter();}finally{this.resumeFormation=false;}}
    swapFormation(index,kind){
      if(this.endless)return {ok:false,error:'无尽模式编队固定，本局不再换班'};
      const old=this.deck[index],result=super.swapFormation(index,kind);if(!result.ok)return result;
      // Retire the replaced card's units so ten slots cannot accumulate an unlimited roster.
      for(const u of this.units.filter(u=>u.kind===old)){
        if(this.screen?.active?.sourceId===u.id||this.screen?.active?.ownerId===u.id)this.closeScreen();
        this.money+=this.mode==='random'?0:Math.floor((u.invested??U[old].cost)*.5);
      }
      this.units=this.units.filter(u=>u.kind!==old);this.refreshCombos();return result;
    }
    arrivalInterval(){if(!this.chapter)return super.arrivalInterval();const gap=this.chapter.gaps[Math.min(this.wave-1,this.chapter.gaps.length-1)]||3,next=this.spawns[0];return next?.campaignPair?Math.max(1.1,gap*.55):gap;}
    isWater(lane,col){return this.spaceRule==='pond'&&(lane===1||lane===3)||super.isWater(lane,col);}
    waterSurfaceAreas(){const areas=super.waterSurfaceAreas();return this.spaceRule==='pond'?[...areas,...[1,3].map(lane=>({zone:'pond-'+lane,row1:lane,row2:lane+1,col1:0,col2:11,started:0,until:Infinity,name:'倒映莲池'}))]:areas;}
    canPlace(kind,lane,col){
      if(this.heldUnit&&this.heldUnit.lane===lane&&this.heldUnit.col===col)return '画外暂存保留了原位';
      if(this.errorCells?.some(c=>c.lane===lane&&c.col===col&&c.at<=this.time&&c.until>this.time))return '错误格暂时无法部署；修复、换格或等待';
      return super.canPlace(kind,lane,col);
    }
    place(kind,lane,col){const r=super.place(kind,lane,col);if(r.ok&&!r.upgraded){const remembered=this.retreatMemory?.get(kind);if(kind==='exe'&&remembered){r.unit.frames=0;r.unit.ratingHits=0;}}return r;}
    remove(lane,col){const u=this.unitsAt(lane,col).find(v=>!U[v.kind].ground)||this.unitsAt(lane,col)[0];if(u&&this.screen?.active?.sourceId===u.id)this.closeScreen();if(u)this.retreatMemory?.set(u.kind,this.time);return super.remove(lane,col);}
    attackDistance(e,u){if(!E[e.kind].boss&&['zero','blackFeather'].includes(u.kind))return Math.abs(e.x-u.x);return super.attackDistance(e,u);}
    targetable(e,u){
      if(!e||e.hp<=0||e.controlCat||e.entryUntil>this.time)return false;
      if(newHeroes.includes(u.kind)){
        if(E[e.kind].illusion)return false;
      }else if(!super.targetable(e,u))return false;
      return true;
    }
    isRevealed(e){return e.revealedUntil>this.time||this.lampUntil>this.time||this.units.some(u=>u.hp>0&&u.kind==='jiuyuan'&&this.skillReady(u)&&Math.abs(u.lane-e.lane)<=(combatRank(u)>1?1:0));}
    isDisconnected(){return this.spaceRule==='offline'&&this.time%20>=14;}
    hasConnection(a,b){return a===b||!this.isDisconnected()||this.units.some(u=>u.kind==='elyms'&&u.hp>0&&this.skillReady(u)&&(u.lane===a&&u.linkLane===b||u.lane===b&&u.linkLane===a));}
    allies(u,lanes=1,cols=2){return super.allies(u,lanes,cols).filter(v=>v!==this.heldUnit&&this.hasConnection(u.lane,v.lane));}
    skillReady(u){return u!==this.heldUnit&&super.skillReady(u);}
    withoutStored(action){const held=this.heldUnit,index=held?this.units.indexOf(held):-1;if(index<0)return action();this.units=this.units.filter(u=>u!==held);try{return action();}finally{if(held.hp>0&&!this.units.includes(held))this.units.splice(Math.min(index,this.units.length),0,held);}}
    refreshCombos(){return this.withoutStored(()=>super.refreshCombos());}
    protectedEnvironment(u,minRank=1){return this.withoutStored(()=>super.protectedEnvironment(u,minRank));}
    updateProjectiles(dt){return this.withoutStored(()=>super.updateProjectiles(dt));}
    aimLane(u){const s=this.screen?.active;return s?.kind==='relay'&&s.sourceId===u.id?s.lane:u.lane;}
    shotOptions(u,extra={}){const redirected=this.aimLane(u)!==u.lane;return this.rankOptions(u,{sourceLane:this.aimLane(u),rankMultiplier:this.damageMultiplier(u)*(redirected?.75:1),...extra});}
    tacticalTargets(u,normal){
      const lane=this.aimLane(u);
      if(lane!==u.lane)return this.enemies.filter(e=>this.targetable(e,u)&&this.inLane(e,lane)&&e.x>=u.x-.35&&Math.abs(e.x-u.x)<=U[u.kind].range).sort((a,b)=>a.x-b.x);
      if(u.kind==='zero')return this.enemies.filter(e=>this.targetable(e,u)&&Math.abs(e.lane-u.lane)<=(combatRank(u)>1?1:0)&&this.attackDistance(e,u)<=3).sort((a,b)=>this.attackDistance(a,u)-this.attackDistance(b,u));
      if(u.kind==='requiem')return this.enemies.filter(e=>this.targetable(e,u)&&this.inLane(e,u.lane)&&e.x>=u.x-2.5&&e.x<=u.x+U.requiem.range).sort((a,b)=>Math.abs(a.x-u.x)-Math.abs(b.x-u.x));
      return normal;
    }
    healUnit(u,amount,source=null){const healed=super.healUnit(u,amount,source);if(healed>0&&source?.kind==='iroi'&&u.burnUntil>this.time){u.burnStacks=Math.max(0,(u.burnStacks||1)-1);if(!u.burnStacks)u.burnUntil=0;this.tacticalStats.burnRemoved++;this.lessonEvidence.burn=true;}return healed;}
    rankOptions(u,extra={}){const opts=super.rankOptions(u,extra);if(u.kind==='zero')opts.rankMultiplier*=U.zero.damage/38;return opts;}
    damageUnit(u,amount,source={}){
      if(u===this.heldUnit&&!source.environment&&!this.inEnvironmentalDamage)return;
      if(u.screenShieldUntil>this.time&&!source.environment&&!this.inEnvironmentalDamage){const blocked=Math.min(u.screenShield||0,amount);amount-=blocked;u.screenShield-=blocked;}
      this.withoutStored(()=>super.damageUnit(u,amount,source));
      if(u.kind==='zero'&&u.hp>0&&u.hp<u.maxHp*.35&&(u.emergencyReadyAt||0)<=this.time&&this.skillReady(u)){u.shield=Math.max(u.shield||0,180);u.emergencyReadyAt=this.time+12;this.feedback('零 · 应急护盾',u.lane,u.x,'#b3a3d9');}
      if(u.hp<=0&&E[source.kind]?.rear)this.tacticalStats.backlineLost++;
    }
    damageEnemy(e,amount,options={}){
      if(!e||e.hp<=0||amount<=0||e.entryUntil>this.time)return;const source=options.sourceKind,required=E[e.kind].reactionShell;
      if(E[e.kind].rear&&source!=='skia')amount/=.65;
      if(E[e.kind].rear&&source==='blackFeather')amount*=2;
      if(E[e.kind].rear&&source==='skia')amount*=.75;
      if(['runner','delayRunner'].includes(e.kind)&&source==='skia')amount*=2;
      const reaction=A.REACTIONS.find(r=>r.id===required);
      const reacted=required&&((this.laneCombos[options.sourceLane??e.lane]||[]).includes(required)&&reaction.attrs.includes(options.attribute)||e.status[required]>this.time);
      if(required&&!reacted&&!(e.shellOpenUntil>this.time))amount*=.55;
      if(reacted&&!(e.shellOpenUntil>this.time)){e.shellOpenUntil=this.time+6;this.tacticalStats.reactionBreaks++;this.lessonEvidence[required]=true;this.feedback('环合 · 护壳开启',e.lane,e.x,'#b2a25a');}
      super.damageEnemy(e,amount,options);
    }
    tacticalAttack(u,dt){
      if(this.heldUnit?.id===u.id)return true;
      const d=U[u.kind],rank=combatRank(u);
      if(u.kind==='edgar'){
        if(!this.skillReady(u)||this.time<(u.cleanseReadyAt||0))return true;
        const candidates=this.allies(u,rank>1?1:0).filter(v=>statusKeys.some(k=>v[k]>this.time));
        candidates.sort((a,b)=>statusKeys.findIndex(k=>a[k]>this.time)-statusKeys.findIndex(k=>b[k]>this.time)||b.x-a.x);
        if(candidates.length){for(const v of candidates.slice(0,[0,1,3,6][rank])){const burn=v.burnUntil,stacks=v.burnStacks;this.cleanseUnit(v,[0,3,4,6][rank],u);v.burnUntil=burn;v.burnStacks=stacks;this.tacticalStats.cleansed++;}u.cleanseReadyAt=this.time+5;u.anim=.7;this.lessonEvidence.cleanse=true;}
        return true;
      }
      if(u.kind==='hania'){
        u.timer-=dt;if(u.timer>0||!this.skillReady(u))return true;
        const candidates=this.allies(u,rank>1?1:0).filter(v=>['requiem','hathor'].includes(v.kind)&&v.skillTimer>0&&(v.haniaReadyAt||0)<=this.time).sort((a,b)=>b.skillTimer-a.skillTimer).slice(0,2);
        for(const v of candidates){v.skillTimer=Math.max(0,v.skillTimer-rank*1.2);v.haniaReadyAt=this.time+6;}u.timer=6;if(candidates.length)u.anim=.7;return true;
      }
      if(!['skia','blackFeather','elyms','exe'].includes(u.kind))return false;
      u.timer-=dt;if(u.timer>0)return true;
      const lane=this.aimLane(u),redirected=lane!==u.lane;
      let targets=this.enemies.filter(e=>this.targetable(e,u)&&Math.abs(e.lane-lane)<=(u.kind==='blackFeather'&&rank>1&&!redirected?1:0));
      if(u.kind==='skia')targets=targets.filter(e=>!E[e.kind].air&&Math.abs(e.x-u.x)<.65);
      else if(u.kind==='blackFeather')targets=targets.filter(e=>Math.abs(e.x-u.x)<=d.range).sort((a,b)=>Number(!!E[b.kind].rear)-Number(!!E[a.kind].rear)||Math.abs(a.x-u.x)-Math.abs(b.x-u.x));
      else targets=targets.filter(e=>e.x>=u.x-.35&&this.attackDistance(e,u)<=d.range).sort((a,b)=>a.x-b.x);
      if(!targets.length)return true;
      const target=targets[0],opts=this.shotOptions(u);
      if(u.kind==='skia')for(const e of targets){this.damageEnemy(e,24,{...opts,bypass:true});if(this.skillReady(u)&&E[e.kind].rear&&(e.snareReadyAt||0)<=this.time){e.stunUntil=this.time+1.1;e.snareReadyAt=this.time+5;}if(rank>1&&this.skillReady(u))e.status.slow=this.time+(rank===3?2:1);}
      else if(u.kind==='blackFeather'){
        this.damageEnemy(target,d.damage,{...opts,impact:'shadow'});
        if(rank>1&&this.skillReady(u)){target.soulMarkUntil=this.time+5;target.soulExplosive=rank===3;}
        this.effects.push({...this.effectSource(u),kind:'blackFeatherShot',lane:target.lane,x:target.x,sourceX:u.x,sourceLane:u.lane,sourceId:u.id,targetId:target.id,ttl:.6,total:.6});
      }else{
        const before=target.hp;this.damageEnemy(target,d.damage,opts);
        this.effects.push({...this.effectSource(u),kind:'tacticalBolt',lane:target.lane,x:target.x,sourceLane:u.lane,sourceX:u.x,color:d.color,ttl:.35,total:.35});
        if(u.kind==='exe'&&before>target.hp&&this.skillReady(u)){
          u.frames=Math.min(6,(u.frames||0)+1);u.ratingHits=Math.min(12,(u.ratingHits||0)+1);u.lastValidHit=this.time;
          if(this.resolveExeFrames)this.resolveExeFrames(u,targets,opts);
          else if(u.frames===6&&!u.holdFrames){u.frames=0;const victim=target.hp>0?target:targets.find(v=>v.hp>0);if(victim){this.damageEnemy(victim,60,{...opts,echo:true});if(rank===3){const second=targets.find(v=>v!==victim&&v.hp>0);if(second)this.damageEnemy(second,36,{...opts,echo:true});}this.feedback('残像',lane,victim.x,d.color);}}
        }
      }
      u.attackCount=(u.attackCount||0)+1;u.anim=.7;u.timer=d.interval/(u.kind==='exe'&&this.skillReady(u)?1+Math.floor((u.ratingHits||0)/4)*.05:1);this.emit('attack',{kind:u.kind});
      // Every real basic volley counts once for a linked Lingko; echoes do not.
      if(u.kind!=='skia')for(const linker of this.units.filter(v=>v.kind==='lingko'&&v.hp>0&&this.linkerFollows(v,u))){linker.linkCount=(linker.linkCount||0)+1;if(linker.linkCount%3===0&&target.hp>0)this.damageEnemy(target,26,this.rankOptions(linker,{linkAttack:true,shred:[0,0,75,110][combatRank(linker)]}));}
      return true;
    }
    attackUnits(dt){
      const before=new Set(this.projectiles),held=this.heldUnit;
      if(held)this.units=this.units.filter(u=>u!==held);
      try{super.attackUnits(dt);}finally{if(held&&held.hp>0&&!this.units.includes(held))this.units.push(held);}
      const link=this.screen?.active;if(link?.kind==='relay')for(const p of this.projectiles)if(!before.has(p)&&p.sourceId===link.sourceId){p.lane=p.sourceLane=link.lane;p.damage*=.75;p.screenRedirect=true;}
    }
    onRearExit(e){e.hp=0;e.escaped=true;this.tacticalStats.rearExits++;this.lessonEvidence.evacuate=true;this.emit('rearExit',{lane:e.lane});}
    updateEnemyBodies(dt){
      const held=this.heldUnit;if(held)this.units=this.units.filter(u=>u!==held);
      try{super.updateEnemyBodies(dt);}finally{if(held&&held.hp>0&&!this.units.includes(held))this.units.push(held);}
    }
    updateLessonEnemies(dt){
      super.updateLessonEnemies(dt);
      for(const e of this.enemies){
        const burning=E[e.kind].lessonBurn,sleeping=E[e.kind].lessonSleep;
        if((!burning&&!sleeping)||e.hp<=0||e.controlCat||e.entryUntil>this.time||e.stunUntil>this.time||e.skillSealUntil>this.time||this.isLaneFrozen(e.lane))continue;
        if(e.lessonCast){e.lessonCast.remaining-=dt;if(e.lessonCast.remaining<=0){const c=e.lessonCast;for(const target of this.unitsAt(c.lane,c.col))if(target!==this.heldUnit&&target.hp>0)this.applyStatus(target,burning?'burn':'sleep',burning?9:4);e.lessonCast=null;e.emberClock=burning?5:8;}continue;}
        e.emberClock=(e.emberClock??1)-dt;
        if(e.emberClock<=0){const target=this.units.filter(u=>u!==this.heldUnit&&u.hp>0&&u.lane===e.lane&&!U[u.kind].ground&&e.x-u.x>=-.2&&e.x-u.x<5).sort((a,b)=>b.x-a.x)[0];if(target){e.lessonCast={lane:target.lane,col:target.col,remaining:1.2};this.feedback(burning?'余火预警 · 1.2秒':'梦呓预警 · 1.2秒',target.lane,target.x,burning?'#b87c5c':'#9273ac');}}
      }
    }
    requestScreen(kind,sourceId,lane){
      if(this.phase!=='running'||!['relay','escape'].includes(kind))return {ok:false,error:'战斗中选择转播或暂存'};
      const owner=this.units.filter(u=>u.kind==='elyms'&&u.hp>0&&this.skillReady(u)).sort((a,b)=>combatRank(b)-combatRank(a))[0],source=this.units.find(u=>u.id===sourceId&&u.hp>0&&!U[u.kind].ground);
      if(!owner||!source)return {ok:false,error:'需要能够行动的曳尔沐和有效队友'};
      if(this.screen.active||this.screen.signal<6||this.screen.readyAt>this.time)return {ok:false,error:'界面窗口正在恢复'};
      if(kind==='relay'&&(!relayKinds.has(source.kind)||!Number.isInteger(lane)||lane<0||lane>4||lane===source.lane||combatRank(owner)===1&&Math.abs(source.lane-lane)>1))return {ok:false,error:'选择合格射手与可接通的另一条路'};
      if(kind==='escape'&&(source===owner||this.enemies.some(e=>e.debtMark?.targetId===source.id)||source.grabbedUntil>this.time))return {ok:false,error:'不能暂存自己或被追债、抓取锁定的队友'};
      this.screen.signal-=6;this.screen.readyAt=this.time+28;this.screen.active={kind,ownerId:owner.id,sourceId:source.id,lane,until:this.time+(kind==='relay'?8:3),rank:combatRank(owner)};
      if(kind==='escape'){this.heldUnit=source;this.refreshCombos();}else owner.linkLane=lane;
      this.tacticalStats[kind==='relay'?'relayCasts':'escapeCasts']++;this.lessonEvidence[kind]=true;this.emit('screen',{kind});return {ok:true};
    }
    closeScreen(){const active=this.screen?.active;if(!active)return;const source=this.units.find(u=>u.id===active.sourceId)||this.heldUnit;
      if(active.rank===3&&source?.hp>0){source.screenShield=Math.max(source.screenShield||0,60);source.screenShieldUntil=this.time+4;}
      this.screen.active=null;this.heldUnit=null;this.refreshCombos();this.emit('screenClosed');
    }
    repairError(id,lane,col){
      const u=this.units.find(u=>u.id===id&&u.kind==='exe'&&u.hp>0&&this.skillReady(u));
      if(this.phase!=='running'||!u||(u.frames||0)<6||this.exeRepairReadyAt>this.time)return {ok:false,error:'需要能够行动、满6帧的Exe，修复共用18秒间隔'};
      const target=this.errorCells.find(c=>c.lane===lane&&c.col===col&&c.at<=this.time&&c.until>this.time);if(!target)return {ok:false,error:'请选择正在生效的错误格'};
      const selected=this.errorCells.filter(c=>c.at<=this.time&&c.until>this.time&&Math.abs(c.lane-lane)+Math.abs(c.col-col)<=1).slice(0,combatRank(u));
      if(!selected.includes(target)){selected.pop();selected.unshift(target);}
      for(const c of selected){c.until=0;this.errorSafe.set(c.lane+':'+c.col,this.time+8);}u.frames=0;this.exeRepairReadyAt=this.time+18;this.tacticalStats.repairs+=selected.length;this.lessonEvidence.repair=true;this.feedback('修复 '+selected.length+' 格',lane,col+.5,U.exe.color);return {ok:true};
    }
    setHoldFrames(id,hold){const u=this.units.find(u=>u.id===id&&u.kind==='exe');if(!u)return false;u.holdFrames=!!hold;return true;}
    tick(dt){
      if(this.phase!=='running'){super.tick(dt);return;}
      if(this.endless&&!this.spawns.length&&!this.enemies.some(e=>e.hp>0))this.warnSpaceTransition();
      dt=Math.min(.1,Math.max(0,dt));
      const owner=this.units.filter(u=>u.kind==='elyms'&&u.hp>0&&this.skillReady(u)).sort((a,b)=>combatRank(b)-combatRank(a))[0],active=this.screen.active;
      if(active){const caster=this.units.find(u=>u.id===active.ownerId&&u.hp>0&&this.skillReady(u)),source=this.units.find(u=>u.id===active.sourceId&&u.hp>0);if(!caster||!source||this.time>=active.until)this.closeScreen();}
      if(owner&&!this.screen.active&&this.enemies.some(e=>e.hp>0))this.screen.signal=Math.min(6,this.screen.signal+dt*.25);
      if(owner&&owner.linkLane===undefined)owner.linkLane=Math.min(4,owner.lane+1);
      for(const u of this.units)if(u.kind==='exe'&&this.time-(u.lastValidHit??this.time)>6&&(u.ratingDropAt||0)<=this.time){u.ratingHits=Math.max(0,(u.ratingHits||0)-4);u.ratingDropAt=this.time+4;}
      this.errorCells=this.errorCells.filter(c=>c.until>this.time);
      for(const [key,until]of this.errorSafe)if(until<=this.time)this.errorSafe.delete(key);
      if(this.spaceRule==='error'&&this.wave>=2&&this.time>=this.nextErrorAt){
        this.nextErrorAt=this.time+20;const cells=this.units.filter(u=>u.hp>0&&!U[u.kind].ground&&u.col>=2&&!this.errorSafe.has(u.lane+':'+u.col)).slice().sort((a,b)=>a.id-b.id);
        const start=Math.floor(this.random()*Math.max(1,cells.length));for(let i=0;i<Math.min(6,cells.length);i++){const u=cells[(start+i)%cells.length];this.errorCells.push({lane:u.lane,col:u.col,at:this.time+2.5,until:this.time+8.5});}
        this.feedback('错误格 · 2.5秒后生效',2,5,'#a78cc8');
      }
      for(const c of this.errorCells)if(c.at<=this.time)for(const u of this.unitsAt(c.lane,c.col))u.skillTimer=(u.skillTimer||0)+dt*.4;
      super.tick(dt);
      if(this.heldUnit&&(!this.units.includes(this.heldUnit)||this.heldUnit.hp<=0))this.closeScreen();
      if(this.screen.active&&this.time>=this.screen.active.until)this.closeScreen();
    }
  }
  const previousRecommendedDeck=A.eliteRecommendedDeck;
  const eliteRecommendedDeck=(stage,available)=>previousRecommendedDeck(stage,available.filter(k=>k!=='zero'));
  Object.assign(A,{Game,VERSION:4,TACTICS_VERSION:1,TACTICS_HEROES:newHeroes,SPACE_RULES,normalizeProgress,migrateProgress:value=>normalizeProgress({...value,version:value?.version||4}),completeCampaign,unlockedRoster,eliteRecommendedDeck,
    RECRUITMENT_SEQUENCE:[...new Set(chapters.flatMap(s=>s.rewards))],TACTICAL_CAMPAIGN:chapters,BOSS_TACTICAL_ADVICE,TACTICAL_RELAY_KINDS:[...relayKinds]});
  root.EibonTD=A;if(typeof module!=='undefined'&&module.exports)module.exports=A;
})(typeof window!=='undefined'?window:globalThis);
