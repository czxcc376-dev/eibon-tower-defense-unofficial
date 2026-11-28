/* Three copies unlock mastery; the second copy keeps first-copy combat rules. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,UNITS:U,ENEMIES:E}=A;
  if(A.RANK_MASTERY_VERSION)return;
  const actualRank=value=>{const rank=Number(typeof value==='object'&&value!==null?value.rank:value);return Number.isFinite(rank)?Math.max(1,Math.min(3,Math.floor(rank))):1;};
  const effectiveRank=value=>actualRank(value)===3?3:1;
  const BASE_BONUS=1.09;
  for(const table of [A.RANK_HEALTH,A.RANK_DAMAGE,A.RANGED_DAMAGE]){table[2]=table[1];table[3]*=BASE_BONUS;}
  if(A.ADLER_BRACING)A.ADLER_BRACING.shield=[0,240,240,480];
  Object.assign(A,{actualRank,effectiveRank,RANK_MASTERY_VERSION:1,RANK_MASTERY:{combatRanks:[0,1,1,3],thirdBaseBonus:BASE_BONUS,skiaArmorShred:[0,8,8,12]}});

  const descriptions={
    chiz:'一叠与二叠每15秒盖章产出25方斯。三叠每12秒产出45方斯，并在三叠生命加成之外额外增加50%最大生命。',
    mint:'向前发射穿透旋风，射程9.4格，穿过越多敌人，后续伤害越低。旋风遇到前方真红会转为火焰。一叠与二叠范围相同；三叠扩大旋风范围，并附带2秒减速。',
    requiem:'抛射攻击前方敌人及身后2.5格内的地面敌人，落点留下持续伤害区域。一叠与二叠效果相同；三叠扩大持续区域，并周期生成独立地面构造物。',
    sakiri:'近距离吞掉普通敌人；精英须先低于40%生命，带能量盾或护符时不能吞噬。一叠与二叠消化12秒；三叠消化7秒，并能吞掉已破甲重壳。不能吞噬时改为咬击。',
    daffodil:'优先攻击近处有护甲的敌人。一叠与二叠每刀削甲60点；三叠每刀削甲120点，每三次攻击追加残虹连携斩。持续攻击同一目标会提高攻速。',
    nanally:'优先攻击本路飞行敌人，对空造成2倍伤害。一叠与二叠连续攻击同一目标三轮后进入双发；三叠两轮后进入三发。',
    adler:'不主动攻击，以800点基础生命和自身护盾承担正面压力。一叠与二叠提供240护盾；三叠提供480护盾，并在能行动时吸引首领定点攻击。普攻嘲讽仍受射程和前排遮挡限制；已锁定预警和随机换位不受影响。护盾只保护自己，碎盾后等待10秒恢复；未破的盾不会定时补满。',
    xun:'上场立即暂停本路2秒，并进行低伤近战。一叠与二叠时停均为2秒；三叠延长到5秒。同路共享24秒技能间隔，升级、撤回与重新部署不会重置间隔。',
    crimson:'接住本路前方经过的薄荷旋风，将其剩余伤害放大2.25倍，转为向前穿透三格的火焰。一叠与二叠转化效果相同，不主动近战；三叠强化转化火焰，解锁龙爪近战及受击红温。',
    skia:'地刺攻击脚边经过的地面敌人，可与普通角色同格部署。每次命中固定削甲：一叠与二叠8点，三叠12点。削甲不受伤害倍率影响，也不用于消解能量盾。对背袭敌人造成3倍伤害，对加急信使造成2倍伤害；每5秒最多绊停同一背袭敌人一次，三叠附加2秒减速。',
    haiyue:'自带水母，穿透本路敌人并在落点造成波及相邻路的范围伤害。对水底目标造成3倍伤害。一叠与二叠范围相同；三叠扩大落点范围，并使水底目标减速3秒。',
    iroi:'每3.2秒治疗附近三路、前后两格内的队友；每次实际治疗消退一层灼烧。一叠与二叠治疗28点，三叠治疗48点，并为重伤队友提供持续回复。不能解除沉睡、惑音、封技或禁疗；禁疗时无法治疗或消退灼烧。',
    blackFeather:'向前后4.5格射击，优先处理后排敌人，对背袭敌人造成双倍伤害。一叠与二叠仅攻击本路；三叠覆盖相邻路并标记目标5秒，标记目标被击败时引爆附近敌人。',
    lingko:'本路前方两格内最近的攻击型队友每攻击3次，灵可召唤分身追加攻击。一叠与二叠效果相同；三叠可连接相邻路队友，分身削甲110点，并可额外命中一名敌人。',
    hania:'每6秒为附近最多两名队友缩短安魂曲构造物或哈索尔换位的冷却。一叠与二叠只作用于本路，每次缩短1.2秒；三叠覆盖相邻路，缩短3.6秒。同一队友6秒内只接受一次充能。',
    edgar:'发现沉睡、惑音、封技或禁疗后立即净化，随后冷却5秒；无异常时保留技能。一叠与二叠净化本路一人并免疫3秒；三叠覆盖相邻路，最多净化六人并免疫6秒。自身无法行动时不能施放，灼烧需治疗消退。',
    jiuyuan:'持续识破遮蔽与幻象。一叠与二叠只侦测本路；三叠覆盖相邻路，并让命中目标暴露弱点6秒。也可揭示黑夜目标；不具备后卫的双向射击能力。',
    baicang:'近距离斩击打断普通与精英敌人的施法、连斩和回血，并使技能延后8秒。一叠与二叠效果相同；三叠命中首领积蓄破绽，每四次斩击可延后首领技能。',
    hathor:'队友被危险格或追债锁定时，将其搬到后方一至两格空位并解除追债。一叠与二叠保护本路，冷却7秒；三叠覆盖相邻路，冷却4秒，搬运后附加100护盾。请在队友后方留空。',
    fadeya:'不主动攻击。一叠与二叠锚定本路前后两格，含自身最多5格，使环境伤害减少80%；三叠覆盖相邻路最多15格，并阻止禁疗。范围受街道边缘限制，不减免普通攻击和首领直接技能。',
    chaos:'优先攻击带能量盾的敌人，清空能量盾并追加90点重击。一叠与二叠效果相同；三叠还会清除部属护符，并将破盾扩展至另外两个邻近目标。此能力不直接消除护甲。',
    zero:'向前后3格内最多四个目标连续挥斩四次。一叠与二叠只覆盖本路；三叠覆盖相邻路并强化末斩。普通伤害减免20%，首领伤害减免35%，异常持续时间减半；重伤时触发应急护盾，12秒内不再触发。',
    elyms:'每4秒恢复一点界面信号。消耗6点将一名射手转播到另一条路8秒，造成75%伤害；或暂存一名队友3秒。共用28秒冷却。一叠与二叠只可转播相邻路；三叠可转播任意路，窗口结束后给予60护盾4秒。暂存停止一切产出。',
    exe:'每次普攻有效命中积累帧数，满6帧追加残像；每4次命中提高评分，最多加15%攻速。可保留满帧修复错误格。一叠与二叠修复一格；三叠最多修复三格，残像追加第二目标。残像不积累帧数。射程内有可连接的传送门时，会停止攻击并持续修复6秒，不消耗帧数；无法行动时暂停修复。'
  };
  const thirds={
    chiz:'45方斯 / 12秒 · 额外生命+50%',mint:'扩大旋风范围 · 减速2秒',requiem:'扩大持续区域 · 独立构造物',sakiri:'消化7秒 · 可吞已破甲重壳',daffodil:'削甲120 · 残虹连携',nanally:'两轮后形成三发',adler:'480自身护盾 · 首领嘲讽',xun:'本路时停5秒',crimson:'强化火焰 · 红温与龙爪',skia:'固定削甲12 · 减速2秒',haiyue:'扩大落点 · 水底减速',iroi:'治疗48 · 重伤持续回复',blackFeather:'邻路标记 · 击杀引爆',lingko:'邻路连接 · 削甲110 · 第二目标',hania:'邻路充能 · 缩短3.6秒',edgar:'邻路净化六人 · 免疫6秒',jiuyuan:'邻路侦测 · 暴露6秒',baicang:'首领破绽 · 每四斩延后技能',hathor:'邻路换位 · 冷却4秒 · 100护盾',fadeya:'最多15格 · 阻止禁疗',chaos:'清除护符 · 破盾波及两名邻敌',zero:'邻路四连斩 · 末斩强化',elyms:'任意路转播 · 结束附60护盾',exe:'残像第二目标 · 修复三格'
  };
  for(const kind of A.ORDER){
    if(descriptions[kind])U[kind].description=descriptions[kind];
    const first=kind==='adler'?'240自身护盾':kind==='skia'?'固定削甲8 · 背袭与信使拦截':U[kind].upgrades?.[0]||'基础出勤';
    U[kind].upgrades=A.UPGRADE_RULES[kind]=[first,'效果与一叠相同 · 再叠一次解锁三叠',thirds[kind]||U[kind].upgrades?.[2]||'三叠专属能力'];
  }
  // Counter tips must not advertise the removed second-copy armor break.
  for(const d of Object.values(E))if(d.advice)d.advice=d.advice.replaceAll('二叠灵可','三叠灵可');
  for(const d of Object.values(A.ELITE_MECHANICS||{}))if(d.advice)d.advice=d.advice.replaceAll('二叠灵可','三叠灵可');
  for(const d of Object.values(A.ENVIRONMENTS||{}))if(d.rule)d.rule=d.rule.replaceAll('二叠灵可','三叠灵可');
  for(const stage of A.CAMPAIGN){if(stage.intro)stage.intro=stage.intro.replaceAll('二叠灵可','三叠灵可');if(stage.lesson?.tip)stage.lesson.tip=stage.lesson.tip.replaceAll('二叠灵可','三叠灵可');}
  for(const rules of Object.values(A.BOSS_COUNTER_GUIDANCE||{}))for(const rule of rules)if(rule.note)rule.note=rule.note.replaceAll('升至二叠','升至三叠');
  for(const [kind,tip]of Object.entries(A.BOSS_TACTICAL_ADVICE||{}))A.BOSS_TACTICAL_ADVICE[kind]=tip.replaceAll('二叠灵可','三叠灵可');
  if(A.RECRUIT_LESSONS?.skia)A.RECRUIT_LESSONS.skia.tip='第三波先出现一只后门猎犬，从左侧反向突入。把翳放在后排来敌必经格；各叠数都可绊停背袭敌人，三叠附加减速，轻削甲不会替代专职破甲角色。';
  if(A.RECRUIT_LESSONS?.blackFeather)A.RECRUIT_LESSONS.blackFeather.tip='将黑羽放在后排，双向射击能拦截绕进来的敌人；一叠与二叠只攻击本路，三叠可覆盖邻路并在击杀标记目标时引爆。';
  if(A.RECRUIT_LESSONS?.lingko)A.RECRUIT_LESSONS.lingko.tip='灵可放在攻击型队友后方两格内，队友每攻击3次召唤一次分身；一叠与二叠仅追加伤害，三叠分身还能削甲110点并追加第二目标。';

  class Game extends Previous{
    damageEnemy(e,amount,options={}){
      if(options.sourceKind==='skia'&&e&&e.hp>0&&amount>0&&!(e.entryUntil>this.time)){
        const owner=this.units.find(u=>u.id===options.sourceId),rank=effectiveRank(options.sourceRank??owner);
        options={...options,bypass:true,shred:0,fixedArmorShred:rank===3?12:8};
      }
      return super.damageEnemy(e,amount,options);
    }
  }
  Object.assign(A,{Game});
})(typeof window!=='undefined'?window:globalThis);
