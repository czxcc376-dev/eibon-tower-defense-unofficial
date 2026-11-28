/* Campaign curriculum and stable-ID progress; combat rules remain in their owning modules. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,ORDER,UNITS:U,ENEMIES:E}=A;
 if(A.CAMPAIGN_CURRICULUM_VERSION)return;
 const oldNormalize=A.normalizeProgress,oldMigrate=A.migrateProgress,oldStages=A.TACTICAL_CAMPAIGN.slice();
 const stages=[],allLanes=[0,1,2,3,4],midLanes=[1,2,3];
 const counter=(mechanic,response,kinds)=>({mechanic,response,kinds});
 function course(role,name,objective,waves,counters,options={}){
  const rewards=Array.isArray(role)?role:[role],index=stages.length,n=waves.length;
  const enemies=[...new Set(waves.flat())].filter(k=>!['box','bill'].includes(k));
  const tips=options.tips||[objective,...Array(n-2).fill(counters[0].response),'把本关分工带入最后一波，保留方斯补防。'];
  const s={id:'course-'+rewards.join('-'),name,phase:'lesson',rhythm:index===0?'热身':'角色实习',trial:rewards,rewards,reward:rewards[0],
   waves:n,count:5,counts:n===3?[5,9,17]:n===5?[7,10,13,16,20]:[6,9,12,16],gaps:n===3?[4.5,3,2.5]:n===5?[4,3.5,3.1,2.8,2.6]:[4,3.5,3,2.7],
   lanes:midLanes,waveLanes:waves.map((_,i)=>i<2?midLanes:allLanes),waveEnemies:waves,waveHeavyBudget:waves.map((_,i)=>i===0?1:i===1?2:3),
   waveCaps:[Object.fromEntries(enemies.map(k=>[k,1]))],pool:['box','bill',...enemies],encounters:enemies,eliteFocus:enemies.find(k=>E[k]?.rank==='elite')||null,
   lesson:{title:name,tip:objective,enemies,partners:options.partners||[],mirrors:enemies.includes('prismMoth'),fire:rewards.includes('fadeya')},intro:objective,
   money:index===0?375:index<6?500:index<12?600:700,hp:index===0?1.1:index<6?1.12:1.2,damage:index===0?1.16:1.15,pressure:1,
   heavyGrowth:.025,normalGrowth:.065,space:null,
   ...options,curriculum:{type:options.elite?'elite':'recruit',objective,mentor:rewards[0],steps:waves.map((_,i)=>({wave:i+1,title:i===0?'建立分工':i===n-1?'组合实战':'机制练习 '+i,tip:tips[i]||objective})),counters}};
  delete s.tips;delete s.elite;stages.push(s);return s;
 }
 course('adler','最后一单','用小吱生产方斯、薄荷守路，阿德勒站在射手前方承伤。',
  [['box'],['box','bill'],['box','bill']],[counter('前排承伤','阿德勒的护盾保护自己；把射手留在他身后。',['adler','mint'])],
  {waveLanes:[[1,3],[1,2,3],[1,2,3]],lanes:[1,3],tips:['先放小吱，再用薄荷守住第二、四路。','中央来路开放，阿德勒站在薄荷前一格。','三路同时来敌，留出补防资金。']});
 course('requiem','把敌群留在火力里','安魂曲抛射并留下持续伤害，清理成群地面敌人。',
  [['box'],['box','bill'],['box','bill'],['box','bill']],[counter('密集敌群','安魂曲负责范围输出，阿德勒接住前排。',['requiem','adler'])],
  {counts:[7,11,16,21],tips:['建立经济，让安魂曲在前排身后输出。','让敌人聚在持续伤害区，观察群体掉血。','近处身后的目标也在安魂曲射程内，远后排仍需保护。','五路来敌，补上空路；三叠构造物将在后续课程练习。']});
 course('sakiri','吞噬之后的空窗','早雾吞噬普通地面敌人；精英必须先削至低于40%生命且没有能量盾。',
  [['bill'],['bin'],['bandage'],['bin','bandage']],[counter('吞噬与消化','消化时由阿德勒挡住后续敌人；先削弱精英再吞噬。',['sakiri','adler','requiem'])],
  {tips:['让早雾接触普通地面目标，观察吞噬。','普通重甲可被吞噬；消化期间仍需其他火力。','绷带精英先集火到低生命，早雾才能吞噬。','不要把消化中的早雾当作唯一防线。']});
 course('daffodil','拆开重甲','让达芙蒂尔贴近削甲，再让后排集中输出；先看清重甲的开合窗口。',
  [['bin'],['bin'],['shutterBin'],['bin','shutterBin']],[counter('重甲与闭合防御','达芙蒂尔削甲，开启窗口时集中火力；能量盾需另一种应对。',['daffodil','adler'])],{elite:true});
 course('nanally','抬头看另一条战线','娜娜莉优先处理空中目标；飞兵会越过地面阻挡。',
  [['paperSquadron'],['paperSquadron'],['paperSquadron','flyer'],['flyer','bin']],[counter('飞行敌人','给娜娜莉留输出位置，阿德勒与达芙蒂尔处理地面。',['nanally','daffodil'])],
  {waveCaps:[{paperSquadron:1},{paperSquadron:3},{paperSquadron:3,flyer:2},{flyer:5}],tips:['第一只飞兵用娜娜莉处理，观察地面近战无法命中。','同一路多只飞兵需要持续对空火力。','空军扩展至五路，补齐边路。','空军夹带重甲，让空中与地面的同事各司其职。']});
 course('lingko','让攻击接力','灵可跟随攻击节奏积累连携；三叠分身才会削甲。',
  [['box'],['bin'],['bin','paperSquadron'],['bin','flyer']],[counter('连携与叠卡','让娜娜莉等输出持续命中，灵可三次连携触发分身；二叠不改变技能。',['lingko','nanally'])],{partners:['nanally'],money:650});
 course('iroi','受伤之后的接力','伊洛伊治疗范围内的队友，实际恢复生命时逐层消退灼烧。',
  [['auraGloves'],['emberCourier'],['emberCourier','dreamHound'],['emberCourier','auraGloves']],[counter('受伤与灼烧','伊洛伊靠近受击前排；治疗不能解除沉睡、封技或禁疗。',['iroi','adler'])],
  {tips:['把伊洛伊放在受击前排附近，观察实际回复。','余火信使叠加灼烧，治疗逐层压火。','治疗配合护盾承伤；精英猎犬先削弱再吞噬。','分散补位，让前排留在治疗范围里。']});
 course('edgar','叫醒值班同事','埃德嘉解除沉睡、惑音、封技和禁疗；伊洛伊负责恢复生命。',
  [['dreamCourier'],['recordSpirit'],['weatherGirl'],['chainAcolyte','dreamCourier']],[counter('行动异常','埃德嘉净化后才能恢复行动；三叠扩大净化能力，治疗不替代净化。',['edgar','iroi'])],{elite:true,partners:['iroi'],waveHeavyBudget:[0,1,1,2]});
 course('crimson','把旋风接成火焰','薄荷在后、真红在前，让旋风转成火焰清理涂鸦。',
  [['box'],['bopp'],['bopp','bill'],['bopp','bin']],[counter('涂鸦封格','真红接住薄荷旋风转焰，清理涂鸦；也可以换格等待。',['crimson','mint'])],
  {elite:true,partners:['mint'],waveHeavyBudget:[0,1,2,3],tips:['先按薄荷在后、真红在前布阵。','涂鸦出现时，用转焰清理封格。','保护传风线路，真红需站在风经过的位置。','二叠保持原技能；三叠追加强化，先完成基本转焰。']});
 course('xun','争取几秒钟','浔暂停本路，为高速目标和蓄力攻击争取应对时间。',
  [['runner'],['rainman'],['runner','rainman'],['rainman','bandage']],[counter('高速与蓄力','时停只是暂停；同路浔共享24秒冷却，趁窗口集火或撤回。',['xun','sakiri'])],{elite:true});
 course(['skia','blackFeather'],'守住后门','翳地刺拦截、黑羽双向射击，保护经济区；来不及可撤空一路。',
  [['rearHound'],['rearHound'],['springParcel'],['rearHound','springParcel'],['rearHound','springParcel','runner']],
  [counter('背袭梦猎','翳对背袭三倍伤害，黑羽双向射击对背袭双倍；梦猎离开本身不扣店铺生命。',['skia','blackFeather']),counter('越障信使','翳与普通同事可同格，拦截不依赖身体阻挡。',['skia','xun'])],
  {elite:true,tips:['后门来敌，先保护小吱的经济区。','黑羽负责双向火力，翳放在经过的位置。','弹簧信使越障，地刺仍能命中地面目标。','前后夹击时优先守住主要产出。','压力太大可撤空一路，让背袭敌人离开。']});
 course('jiuyuan','看见幻象的真身','九原持续识破幻象；迷雾遮蔽己方阵容时，使用驱雾灯照亮。',
  [['prismMoth'],['prismMoth'],['prismMoth','flyer'],['prismMoth','rearHound']],
  [counter('幻象与迷雾','九原负责识破目标，驱雾灯负责照亮阵容；黑羽负责后门。',['jiuyuan','blackFeather'])],{space:'night',partners:['nanally','blackFeather']});
 course('haiyue','等待水面打开','第二、四路为水路；潜水小兵完全浮出后才可受击，海月负责水路输出。',
  [['diver'],['cascadeKoi'],['diver','cascadeKoi'],['diver','cascadeKoi','box']],
  [counter('潜入与浮出','潜水小兵水下免伤，海月也需等待完整浮出；陆地同事先放泳圈。',['haiyue','nanally'])],
  {space:'pond',waveLanes:[[1,3],[1,3],[1,3],[0,1,2,3,4]],aquaticHealth:1.12,aquaticDamage:1.12,aquaticGrowth:.025,tips:['水路开场有4个泳圈，先给需要下水的陆地同事支撑。','潜入与浮出周期交替，完全浮出时集中输出。','让前排承接浮出时的进攻，水下等待不要浪费重建资金。','旱路同时来敌，海月守水路、远程补旱路。']});
 course('fadeya','在余火里站稳','法帝娅锚定附近队友降低环境伤害，伊洛伊治疗已损失的生命。',
  [['emberCourier'],['fireRunner'],['fireRunner','emberCourier'],['fireRunner','auraGloves']],
  [counter('灼地与灼烧','锚定减少环境伤害，不能抵挡普通攻击和首领直接技能；撤出危险格也有效。',['fadeya','iroi'])],
  {partners:['iroi'],tips:['把法帝娅放在受击者附近，锚定本路前后两格。','鬼火信使带来灼地，预警2秒后生效；观察锚定减伤。','伊洛伊压住身上灼烧，法帝娅减轻脚下灼地。','三叠锚定才增加防禁疗能力；先保住基本覆盖。']});
 course('hathor','留一个撤退的位置','哈索尔自动搬离危险格的队友；提前留出后方空位。',
  [['veilDoll'],['trailerOctopus'],['veilDoll','trailerOctopus'],['trailerOctopus','rainman']],
  [counter('危险格与牵引','留空位让哈索尔换位，冷却时主动撤回；不要把后排塞满。',['hathor','edgar'])],{elite:true,partners:['edgar']});
 course('chaos','两种防御两种拆法','卡厄斯消解能量盾，达芙蒂尔削减护甲；先判断敌人的防御类型。',
  [['cardboardCastle'],['everlight'],['shield'],['cardboardCastle','shield','bin']],
  [counter('能量盾','卡厄斯破能量盾，达芙蒂尔处理盾后护甲。',['chaos','daffodil']),counter('属性环合','按角色属性搭出环合，查看敌情弱势；能量盾与护甲需要分别处理。',['chaos','mint','xun'])],{elite:true,partners:['daffodil'],waveHeavyBudget:[1,1,2,3]});
 course('baicang','在蓄力落下之前','白藏打断精英蓄力；识别预警，比较取消、暂停与撤离的不同。',
  [['cursedBlade'],['decomposer'],['cursedBlade','decomposer'],['cursedBlade','rainman']],
  [counter('精英施法','白藏可取消精英蓄力；浔只暂停，不能据此取消首领大招。',['baicang','xun'])],{elite:true,partners:['xun'],waveHeavyBudget:[1,1,2,3]});
 course('hania','等待构造物再次出手','安魂曲三叠开启构造物，哈尼娅缩短特殊技能的等待。',
  [['box'],['bin'],['bin','box'],['bin','bill']],
  [counter('特殊技能冷却','先把安魂曲叠至三叠再观察充能；哈尼娅不加普攻攻速，同一队友6秒内只受一次充能。',['hania','requiem'])],
  {money:1000,partners:['requiem'],tips:['带上安魂曲，预留三张叠卡费用并部署哈尼娅。','三叠构造物出手后，观察哈尼娅缩短等待。','多个哈尼娅不能无限叠加同一队友充能。','保留经济与承伤，不要只堆辅助。']});
 course('elyms','空路也能贡献火力','曳尔沐本路来敌时，让相邻空路的远程自动支援；来源路来敌即回防。',
  [['runner'],['box','bill'],['runner','box'],['runner','box','bill']],
  [counter('跨路支援','邻路放薄荷或娜娜莉，曳尔沐在受压路；同事留在原位，无需手动点击屏幕。',['elyms','nanally','mint'])],
  {waveLanes:[[2],[2],[1,2],allLanes],partners:['nanally'],tips:['曳尔沐守中央，邻路放远程，让空路火力支援。','最多三名空闲远程自动参与，攻击节奏不加速。','邻路出现敌人，观察来源路立即回防。','五路同时受压时，不能只依赖转播。']});
 course('exe','修好最后的通道','Exe命中积累6帧，优先自动修复附近错误格；靠近传送门会停火修门6秒。',
  [['errorDrone'],['errorDrone','bin'],['portalMaker'],['portalMaker','errorDrone'],['portalMaker','errorDrone','bin']],
  [counter('错误格','满6帧修复附近错误格，无格可修时释放残像；也可以换格等待。',['exe']),counter('错址传送门','Exe靠近门自动修复6秒，停火期间由娜娜莉与前排保护。',['exe','nanally','adler'])],
  {elite:true,space:'error',partners:['nanally'],waveCaps:[{errorDrone:1},{errorDrone:3},{portalMaker:1},{portalMaker:1,errorDrone:3},{portalMaker:1,errorDrone:4}],tips:['让Exe持续命中，观察满6帧自动修复错误格。','修复与残像共用帧数；没有错误格时追加残像。','第一名门匠出现，Exe靠近传送门自动修门。','修门时Exe停止攻击，由娜娜莉补空中火力。','同时处理错误格与门匠，保持正面防线。']});
 function exam(kind,name,objective,waves,counters,options={}){
  const old=oldStages.find(s=>s.boss===kind),n=stages.length;
  const enemies=[...new Set(waves.flat())],tips=options.tips||counters.map(c=>c.response);
  stages.push({id:'boss-'+kind,name,phase:'exam',rhythm:'首领实战',trial:[],rewards:[],reward:null,waves:6,count:6,
   counts:[8,11,14,17,20,14],gaps:[4,3.5,3.1,2.9,2.6,3.1],lanes:allLanes,waveLanes:[midLanes,midLanes,allLanes,allLanes,allLanes,allLanes],waveEnemies:waves,
   waveHeavyBudget:[1,2,2,3,3,2],waveCaps:[Object.fromEntries(enemies.filter(k=>!['box','bill'].includes(k)).map(k=>[k,1]))],
   pool:['box','bill',...enemies],encounters:enemies,lesson:{title:name,tip:objective,enemies,partners:[...new Set(counters.flatMap(c=>c.kinds))],mirrors:kind==='butterfly',fire:kind==='rider'},
   intro:objective+' 前五波练习相关机制，末波首领入场；击败首领即过关。',money:800,hp:old?.hp||1.26,damage:old?.damage||1.2,pressure:old?.pressure||1.08,
   normalGrowth:.075,heavyGrowth:.03,boss:kind,bossHealth:old?.bossHealth||15000,bossDamage:old?.bossDamage||1.04,space:old?.space||null,
   ...options,curriculum:{type:'boss',objective,mentor:counters[0]?.kinds[0],steps:waves.map((_,i)=>({wave:i+1,title:i===0?'建立阵线':i===5?'首领实战':i===4?'综合演练':'克制练习 '+i,
    tip:i===5?E[kind].advice:tips[i%tips.length]})),counters}});
 }
 exam('bird','逆风实战','让对空与地面防线分工，避开风区后持续输出。',
  [['paperSquadron'],['flyer'],['bin'],['flyer','bin'],['paperSquadron','shutterBin'],['flyer','bin']],
  [counter('空中压制','娜娜莉优先对空，达芙蒂尔与阿德勒看住地面。',['nanally','daffodil','adler']),counter('风区预警','观察落点，撤回危险格射手，留钱重建。',['hathor'])]);
 exam('blackBook','解开锁页','埃德嘉清除封技；白藏对精英的打断不能直接取消首领大招。',
  [['dreamCourier'],['chainAcolyte'],['cursedBlade'],['chainAcolyte','recordSpirit'],['chainAcolyte','bin'],['chainAcolyte','bill']],
  [counter('封技与锁页','埃德嘉净化，首领锁链看预警换格或撤回。',['edgar']),counter('精英蓄力','白藏打断精英，首领技能用净化与走位应对。',['baicang','hathor'])],{space:null});
 exam('rider','穿过余烬街道','区分飞来的鬼火、脚下燃地与身上灼烧，分别躲避、锚定、治疗。',
  [['emberCourier'],['fireRunner'],['emberCourier','fireRunner'],['auraGloves','fireRunner'],['fireRunner','dreamHound'],['fireRunner','emberCourier']],
  [counter('燃地与灼烧','法帝娅减少环境伤害，伊洛伊实际治疗逐层压火。',['fadeya','iroi']),counter('固定落点','鬼火预警期间主动撤回危险格队友，直接命中不能只靠锚定抵挡。',[]),counter('环合压制','咒与暗形成浊燃，魂与相形成浸染，压低对应范围技能。',['requiem','adler','haiyue','skia'])]);
 exam('butterfly','蝶影里的真身','九原识破蝶影，娜娜莉处理飞兵；驱雾灯照亮自己的阵容。',
  [['prismMoth'],['flyer'],['prismMoth','rearHound'],['prismMoth','paperSquadron'],['rearHound','prismMoth'],['prismMoth','flyer']],
  [counter('识破打断蝶潮','九原实际识破、击破两道蝶影或驱雾灯可以打断鳞粉潮，打开4秒易伤窗口。',['jiuyuan']),counter('积粉与茧缚','埃德嘉净化鳞粉和茧缚，治疗本身不能净化。',['edgar']),counter('空中与后门','娜娜莉负责空中，黑羽负责后门；黑羽不能替代识破。',['nanally','blackFeather'])],{space:'night'});
 exam('serenetti','先解除异常','先净化沉睡、惑音和禁疗，再恢复生命；保护净化角色自己的行动。',
  [['dreamCourier'],['recordSpirit'],['weatherGirl'],['decomposer'],['recordSpirit','weatherGirl'],['petalThrall','dreamCourier']],
  [counter('沉睡与禁疗','埃德嘉先净化，伊洛伊再治疗；净化角色自己被控时需要撤回或消解补给。',['edgar','iroi']),counter('多路异常','三叠埃德嘉扩大净化人数，分散重要辅助。',['edgar','hathor'])]);
 exam('musicKing','留在节拍空隙里','读懂交错的节拍落点，给换位留下空格；时停只延后攻击。',
  [['runner'],['rainman'],['trailerOctopus'],['echoDrone','runner'],['trailerOctopus','rainman'],['echoDrone','bill']],
  [counter('九格换位','3秒预警时使用消音接线器或打断道具取消换位；来不及就撤回关键同事。',[]),counter('错拍落点','留出后方空格给哈索尔，重拍前主动撤回也有效。',['hathor']),counter('时停窗口','浔暂停后及时处理危险格，攻击恢复后仍会继续。',['xun']),counter('范围技环合','光与相形成延滞，魂与相形成浸染，压低对应范围技能。',['xun','skia','haiyue'])]);
 exam('whale','潮汐交界','海月与浮座守水路；分清潜水小兵窗口和鲸鱼自己的潜跃规则。',
  [['diver'],['cascadeKoi'],['diver','rearHound'],['cascadeKoi','flyer'],['diver','cascadeKoi','rearHound'],['diver','cascadeKoi']],
  [counter('潜水小兵','完全浮出后才能命中，水下免伤包括海月的攻击。',['haiyue','nanally']),counter('鲸鱼潜跃与吐浪','按鲸鱼的落点预警撤离，陆地同事下水前需泳圈；保持水路承伤。',['haiyue','hathor','iroi']),counter('后门','黑羽或翳拦住绕入经济区的梦猎。',['blackFeather','skia'])],
  {space:'pond',aquaticHealth:1.18,aquaticDamage:1.16,aquaticGrowth:.04,waveLanes:[[1,3],[1,3],allLanes,allLanes,allLanes,allLanes]});
 exam('mammon','金库终课','破盾、削甲、修复错误格，保留周转金并追回钱袋。',
  [['coinImp'],['cardboardCastle'],['bin','shield'],['errorDrone','coinImp'],['errorDrone','shield','bin'],['coinImp','bin']],
  [counter('能量盾与护甲','卡厄斯消解护盾，达芙蒂尔削甲；灵可三叠分身可协助削甲。',['chaos','daffodil','lingko']),counter('错误格与钱袋','Exe自动修复附近错误格；击破钱袋追回方斯，不把周转金花光。',['exe','nanally'])],{space:'error',bossTroops:['coinImp','box','bill']});

 exam('boss','罐头齐射的空隙','阿德勒承接正面攻击，范围火力清理部属；罐头齐射按落点撤离。',
  [['auraGloves'],['multiplyC'],['box','multiplyC'],['heroBear'],['heroBear','multiplyC'],['auraGloves','box']],
  [counter('增殖敌群','安魂曲的范围伤害清理增殖体，先集中火力减少数量。',['requiem']),counter('承伤与齐射','阿德勒在前承伤；大范围落点仍需分散与撤回。',['adler','hathor']),counter('半血暴怒','英雄熊半血失甲并强化攻击，白藏打断精英蓄力，低生命再用早雾吞噬。',['baicang','sakiri'])],
  {waveCaps:[{auraGloves:1},{multiplyC:1},{multiplyC:2},{heroBear:1},{heroBear:1,multiplyC:2}],bossHealth:13500});
 exam('parcelKing','送达前的拦截','地刺拦高速信使，浔创造窗口；先清运输部属，再集中打首领。',
  [['runner'],['springParcel'],['runner','rainman'],['springParcel','rearHound'],['runner','springParcel','rainman'],['runner','springParcel']],
  [counter('高速与越障','翳地刺不依靠阻挡，浔时停本路给输出争取时间。',['skia','xun']),counter('多路运输','黑羽保护后门，安魂曲清理密集部属，避免一起贴近防线。',['blackFeather','requiem'])],{bossHealth:14000});
 exam('foreman','破开总管的重甲','先拆护甲，遇禁疗先净化再回复；震地预警需要留出撤离时间。',
  [['bin'],['shutterBin'],['heroBear'],['decomposer'],['bin','decomposer'],['shutterBin','bin']],
  [counter('重甲','达芙蒂尔近战削甲，灵可三叠分身协助；普通二叠不增加新技能。',['daffodil','lingko']),counter('禁疗与震地','埃德嘉清除禁疗后伊洛伊才能治疗；震地前撤回脆弱队友。',['edgar','iroi','hathor'])],{bossHealth:15500});
 exam('arachne','把蛛网烧出缺口','薄荷传风、真红转焰清理蛛网；看赤幕合围的安全中心。',
  [['bopp'],['veilDoll'],['veilDoll','bopp'],['trailerOctopus'],['veilDoll','trailerOctopus'],['veilDoll','bill']],
  [counter('蛛网封格','薄荷在后、真红在前接风转焰烧网；无法转焰时换格或等待。',['mint','crimson']),counter('合围与环合','赤幕合围中心格安全；光与相的延滞、灵与咒的覆纹可压制对应范围技。',['xun','skia','mint','adler'])],{bossHealth:15500});
 exam('debtCollector','追债之前留后路','被标记时撤回、换位或击破带标识的催缴契纸，提前给重建留出方斯和空位。',
  [['debtSlip'],['trailerOctopus'],['debtSlip','rainman'],['coinImp'],['debtSlip','coinImp'],['debtSlip','bill']],
  [counter('追债标记','哈索尔换位、主动撤回或击破带标识的催缴契纸都能解围；后排预留空格。',['hathor']),counter('催缴与护盾','浔限制高速催缴，卡厄斯消解拾金小兽的盾，再用达芙蒂尔拆甲。',['xun','chaos','daffodil'])],{bossHealth:15500});
 exam('morpheus','梦猎的回程','前线承受侵蚀时仍要守住后门；资源不足就撤空受袭路线。',
  [['rearHound'],['genesisShell'],['burnHealer'],['starShell'],['rearHound','dreamHound'],['rearHound','box']],
  [counter('侵蚀与后门','法帝娅锚定减伤，伊洛伊恢复；翳或黑羽保护经济区。',['fadeya','iroi','skia','blackFeather']),counter('环合护壳','光与灵形成创生；咒与暗形成浊燃压制恢复；暗与魂形成黯星打开积影护壳。',['xun','mint','adler','requiem','haiyue'])],
  {space:null,bossHealth:15000,waveCaps:[{rearHound:1},{genesisShell:1},{burnHealer:1},{starShell:1},{rearHound:2,dreamHound:1}],tips:['先用翳或黑羽保护小吱，熟悉后门方向。','浔与薄荷同路，让光或灵攻击命中，创生打开荒芽护壳。','阿德勒与安魂曲同路，咒与暗的浊燃压制回生花仆。','安魂曲与海月同路，暗与魂的黯星打开积影护壳。','正面与后门一起受压，优先守住主经济区。']});
 // Every boss has a dedicated final-act lesson; stable IDs survive ordering changes.
 const bossSequence=['boss','parcelKing','bird','foreman','blackBook','rider','arachne','butterfly','serenetti','musicKing','debtCollector','morpheus','whale','mammon'];
 const bossStages=stages.splice(20);stages.push(...bossSequence.map(kind=>bossStages.find(s=>s.boss===kind)));
 const ids=new Set(stages.map(s=>s.id)),oldIds=new Set(oldStages.map(s=>s.id)),clamp=(n,max)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
 function normalizeProgress(value={}){
  const v=value||{};let done,recruited,legacy;
  if(v.version===7){
   done=new Set(Array.isArray(v.completed)?v.completed.filter(id=>ids.has(id)):stages.slice(0,clamp(v.cleared,stages.length)).map(s=>s.id));
   recruited=new Set((Array.isArray(v.recruited)?v.recruited:[]).filter(k=>ORDER.includes(k)&&k!=='zero'));
   legacy=new Set((Array.isArray(v.legacyCompleted)?v.legacyCompleted:[]).filter(id=>oldIds.has(id)));
  }else{
   const p=oldNormalize(v);recruited=new Set(p.recruited);legacy=new Set(p.completed);done=new Set();
   for(const s of stages){
    if(s.rewards.length&&s.rewards.every(k=>recruited.has(k)))done.add(s.id);
    if(s.boss&&oldStages.some(old=>old.boss===s.boss&&legacy.has(old.id)))done.add(s.id);
   }
  }
  for(const s of stages)if(done.has(s.id))for(const k of s.rewards)recruited.add(k);
  let cleared=0;while(cleared<stages.length&&done.has(stages[cleared].id))cleared++;
  return {version:7,cleared,completed:stages.filter(s=>done.has(s.id)).map(s=>s.id),legacyCompleted:oldStages.filter(s=>legacy.has(s.id)).map(s=>s.id),recruited:ORDER.filter(k=>k!=='zero'&&recruited.has(k))};
 }
 function unlockedRoster(value,meta={}){const p=normalizeProgress(value),owned=new Set(['chiz','mint',...p.recruited,...A.normalizeMeta(meta).owned]);return ORDER.filter(k=>owned.has(k));}
 function canPlay(p,index){return Number.isInteger(index)&&index>=0&&index<stages.length&&(index<=p.cleared||p.completed.includes(stages[index].id));}
 function completeCampaign(value,g){const p=normalizeProgress(value);if(g.mode==='campaign'&&g.phase==='won'&&canPlay(p,g.stageIndex)){p.completed.push(stages[g.stageIndex].id);return normalizeProgress(p);}return p;}
 function nextCampaignStage(value,index){const p=normalizeProgress(value);if(canPlay(p,index+1))return index+1;return p.cleared<stages.length?p.cleared:null;}
 A.CAMPAIGN.splice(0,A.CAMPAIGN.length,...stages);
 class Game extends Previous{
  constructor(options={}){
   const p=options.progress?normalizeProgress(options.progress):normalizeProgress({version:7,cleared:options.cleared||0,recruited:options.recruited||[],...(Array.isArray(options.completed)?{completed:options.completed}:{})});
   const requested=Number.isInteger(options.stage)?options.stage:Math.min(p.cleared,stages.length-1),stage=options.demo?clamp(requested,stages.length-1):canPlay(p,requested)?requested:Math.min(p.cleared,stages.length-1);
   super({...options,stage,cleared:Math.max(p.cleared,stage),recruited:p.recruited});
   this.campaignProgress=p;this.available=this.sandbox||this.demo?ORDER.slice():ORDER.filter(k=>unlockedRoster(p,this.meta).includes(k)||(this.chapter?.trial||[]).includes(k));
   this.trial=this.chapter?.trial?.slice()||[];
   const preferred=options.deck||[...this.trial,...(this.chapter?.lesson?.partners||[]),...A.DEFAULT_DECK,...this.available];
   this.deck=[...new Set(preferred)].filter(k=>this.available.includes(k)).slice(0,10);if(!this.deck.length)this.deck=this.available.slice(0,10);
  }
 }
 Object.assign(A,{Game,normalizeProgress,migrateProgress:value=>normalizeProgress(oldMigrate(value)),completeCampaign,unlockedRoster,nextCampaignStage,
  TACTICAL_CAMPAIGN:stages,RECRUITMENT_SEQUENCE:[...new Set(stages.flatMap(s=>s.rewards))],CAMPAIGN_CURRICULUM_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
