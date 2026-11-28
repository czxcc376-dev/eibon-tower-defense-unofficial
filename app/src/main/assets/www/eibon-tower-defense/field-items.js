/* Scene loot is temporary terrain equipment, never a character/deck/shop slot. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,UNITS:U,ENEMIES:E}=A;
  const ITEMS={
    floatSeat:{name:'救生浮座',space:'pond',color:'#e66f69',icon:'float-seat',tip:'水路地图开始时自带4个泳圈。放到第二或第四路水格，随后部署角色；撤回角色后浮座保留。搬运箱必掉，普通敌人有机会补充；空浮座可撤回再用。'},
    battery:{name:'驱雾灯',space:'night',color:'#dfb55d',icon:'battery',tip:'点击驱散阵容迷雾12秒。入场3个，每14秒补1个；搬运箱必掉，普通敌人也常掉落。角色始终正常攻击。'},
    connector:{name:'消音接线器',space:'offline',color:'#72b4ac',icon:'connector',tip:'音响大王九格换位预警时点击，立即取消整次换位；没有预警时不会消耗。每位音响首次入场获1件，未用完本局保留。'},
    repairChip:{name:'修复片',space:'error',color:'#aa94cc',icon:'repair',tip:'选择一个已生效的错误格修复，保护该格6秒。搬运箱必掉，普通敌人有机会补充。'}
  };
  // Extra loot is bounded aid. Guaranteed cargo never rolls dice and cannot be replaced by a miss.
  const LOOT={chance:.14,pity:8,bonusPerWave:1,stockLimit:2,floatCapacity:8};
  const BY_SPACE=Object.fromEntries(Object.entries(ITEMS).map(([id,d])=>[d.space,id]));
  const CARRIERS={pond:'rescueCarrier',night:'batteryCarrier',offline:'cableCarrier',error:'repairCarrier'};
  E.whale.skill='吐浪铺六格水域 · 游进连击 · 跃返潜没';
  E.whale.advice='吐浪预警3.6秒，再将水浪送到两行三列落点；水浪抵达时直接卷走无水上支撑的陆地角色，海月和浮座上的角色安全。6格水域持续14秒，鲸鱼游进驻留后跃回潜没。布潮至少间隔32秒，可在预警期间撤回；海啸冲走仍至少间隔24秒。';
  for(const [kind,name]of Object.entries({blackBook:'锁链处决',morpheus:'梦噬抹除',rider:'断头冲决'})){E[kind].skill+=' · 低频'+name;E[kind].advice+=' 登场30秒后可能使用'+name+'，4秒红区预警，可撤回或打断；同一首领至少间隔45秒，多首领处决至少相隔24秒。';}
  for(const [space,kind]of Object.entries(CARRIERS)){
    const item=BY_SPACE[space];E[kind]={...E.box,name:space==='pond'?'救生搬运箱':ITEMS[item].name+'搬运箱',hp:space==='pond'?180:260,armor:0,speed:.19,damage:12,reward:15,rank:'normal',swallowable:true,fieldItem:item,renderHeight:76,skill:'背负物资 · 击破掉落',advice:'背上的物资就是战利品。击败后自动收入场景道具位，不占角色编队，也不花方斯。'};
  }
  Object.assign(A.SPACE_RULES.pond,{tip:'切换水路前请撤回第2、4路所有同事；切换时两路清空，提供4个泳圈。中路搬运箱必掉救生浮座，普通敌人也有机会补充。先铺浮座，再让普通角色进入第2、4路；空浮座可撤回再用，海月自带水母。'});
  for(const s of A.CAMPAIGN){if(!BY_SPACE[s.space])continue;const carrier=CARRIERS[s.space];
    s.encounters=[...new Set([...s.encounters,carrier])];
    const tip=s.space==='pond'?'开局有4个泳圈可铺水路，搬运箱必掉救生浮座，战斗中还可能少量补充。放到第2、4路后部署同事；空浮座可撤回再用，海月可直接入水。':'物资搬运箱必掉道具，普通敌人有机会补充。使用场景道具位中的'+ITEMS[BY_SPACE[s.space]].name+'应急。';
    s.intro=s.intro+' '+tip;s.lesson.tip=s.intro;
  }
  class Game extends Previous{
    constructor(options={}){super(options);if(this.labBoss==='whale')this.spaceRule='pond';this.fieldInventory=this.spaceRule==='pond'?{floatSeat:4}:this.spaceRule==='night'?{battery:3}:{};this.fieldDrops=[];this.fieldSerial=0;this.fieldSpace=this.spaceRule;this.fieldEnteredAt=this.spaceTransition?.at??this.time;this.fogClearAt=-Infinity;this.fogSupplyAt=this.time+14;this.connectorUntil=0;this.fieldLootDry=0;this.fieldWaveBonus=0;this.fieldLootRandom=A.makeRng(((options.seed??617)^0x4f1bbcdc)>>>0);}
    warnFlood(e){
      const sweep=this.time>=(e.sweepReadyAt||0),water=this.spaceRule==='pond'&&!sweep,lanes=sweep&&this.spaceRule==='pond'?[0,2,4]:water?[1,3]:[0,1,2,3,4];
      const pressure=l=>this.units.filter(u=>u.hp>0&&u!==this.heldUnit&&u.lane===l&&(!sweep||u.col>=8)).length;
      const lane=Number.isInteger(e.surgeLane)&&lanes.includes(e.surgeLane)?lanes[(lanes.indexOf(e.surgeLane)+1)%lanes.length]:lanes.reduce((best,l)=>pressure(l)>pressure(best)?l:best,lanes[0]);
      e.surgeLane=lane;
      const first=sweep?8:water?0:5,cells=Array.from({length:11-first},(_,i)=>({lane,col:first+i}));
      const warning={id:this.nextId++,bossId:e.id,region:'第'+(lane+1)+'路'+(sweep?'冲走前排':'潮浪'),laneMin:lane,laneMax:lane,cells,at:this.time+4.5,until:this.time+5.7,surgeOnly:true,sweep};
      this.floodWarnings.push(warning);e.windup=e.windupTotal=4.5;e.telegraph=[{laneMin:lane,laneMax:lane,x1:first,x2:11,power:0}];e.skillName='海啸';e.submerged=true;
      this.emit('floodWarning',{cells,region:warning.region,seconds:4.5});this.emit('warning');
    }
    applyFlood(warning){
      if(!warning.surgeOnly){
        // Entry never floods the board. Warned raid water uses explicit lethalLand handling.
        if(warning.region==='潮汐海面'||warning.region==='跃击带海')return;
        return super.applyFlood(warning);
      }
      // Temporary equipment cannot be laid on dry pavement. Never turn that
      // placement restriction into an unavoidable instant drowning check.
      const boss=this.enemies.find(e=>e.id===warning.bossId),mult=(boss?.damageScale||1)*(boss?.enraged?1.15:1);
      const sweep=warning.sweep&&this.time>=(boss?.sweepReadyAt||0);
      let swept=0;
      if(sweep&&boss)boss.sweepReadyAt=this.time+24;
      for(const u of this.units)if(u.hp>0&&u!==this.heldUnit&&warning.cells.some(c=>c.lane===u.lane&&c.col===u.col)){
        const supported=u.kind==='haiyue'||!!this.platformAt(u.lane,u.col);
        if(sweep&&!supported&&u!==this.heldUnit){
          this.effects.push({kind:'washAway',unitKind:u.kind,rank:u.rank,lane:u.lane,x:u.x,ttl:.85,total:.85});u.hp=0;this.drowned++;this.cooldowns[u.kind]=Math.min(this.cooldowns[u.kind]||0,1.2);
          swept++;this.emit('unitLost',{kind:u.kind,reason:'sweep'});
        }else this.damageBossSkill(u,48*mult*(supported?.5:1),boss);
      }
      this.refreshCombos();
      if(swept)this.feedback('冲走 '+swept+' 人 · 可重新部署',warning.laneMin,9.5,'#477b9a');
      this.effects.push({kind:'tideSurge',lane:warning.laneMin,x:Math.min(...warning.cells.map(c=>c.col)),endX:Math.max(...warning.cells.map(c=>c.col))+1,sweep,ttl:1.2,total:1.2});
      this.emit('flood',{cells:warning.cells,surgeOnly:true});
    }
    isPermanentWater(lane){return this.spaceRule==='pond'&&(lane===1||lane===3);}
    pondLane(kind,lane){const d=E[kind];if(this.spaceRule!=='pond'||d.boss||d.air)return lane;
      if(d.aquatic)return lane===1||lane===3?lane:lane<2?1:3;
      return lane===1?0:lane===3?4:lane;
    }
    addFloatSeat(lane,col,rescue=false){let p=this.platformAt(lane,col);if(p)return p;
      p={id:this.nextId++,kind:'floatSeat',lane,col,x:col+.5,hp:1,maxHp:1,born:.45,hurt:0,rescue};this.platforms.push(p);return p;
    }
    syncFieldSpace(){if(this.fieldSpace===this.spaceRule)return;
      const silencerStock=this.fieldInventory.connector||0;
      this.fieldInventory=silencerStock?{connector:silencerStock}:{};this.fieldDrops=[];this.connectorUntil=0;this.fieldSerial++;this.fieldEnteredAt=this.spaceTransition?.at??this.time;this.fogClearAt=-Infinity;this.fogSupplyAt=this.time+14;this.fieldLootDry=0;this.fieldWaveBonus=0;
      this.platforms=this.platforms.filter(p=>p.kind!=='floatSeat');
      this.fieldSpace=this.spaceRule;this.lampUntil=0;
      if(this.spaceRule==='night')this.fieldInventory.battery=3;
      if(this.spaceRule==='pond'){
        this.fieldInventory.floatSeat=4;
        // Entering the new arena clears both future water lanes, including Haiyue
        // and temporarily stored units. Float seats are inventory, not free rescues.
        if(this.heldUnit&&this.isPermanentWater(this.heldUnit.lane))this.closeScreen();
        for(const u of this.units)if(u.hp>0&&this.isPermanentWater(u.lane))this.eliminateUnit(u,'flood');
        this.units=this.units.filter(u=>u.hp>0);this.refreshCombos();this.routePondTroops();
      }
      this.fieldNotice=this.spaceRule==='night'?'迷雾正在聚拢 · 同事仍正常攻击，使用驱雾灯观察阵容。':this.spaceRule==='pond'?'水路已切换 · 第2、4路角色已清除，4个泳圈已入库，请重新铺设。':BY_SPACE[this.spaceRule]?'物资搬运箱出现 · 击破取得'+ITEMS[BY_SPACE[this.spaceRule]].name:'';
      this.fieldNoticeUntil=this.time+5;
      // Scene rules remain in the help panel; keep the battlefield free of tutorial text.
    }
    decorateFieldPlan(plan,space,wave=this.wave){if(!BY_SPACE[space])return plan;
      const mapped=plan.filter(s=>!E[s.kind].fieldItem).map(s=>({...s,lane:space==='pond'&&!E[s.kind].boss&&!E[s.kind].air?(E[s.kind].aquatic?(s.lane<2?1:3):s.lane===1?0:s.lane===3?4:s.lane):s.lane}));
      const carriers=Array.from({length:space==='pond'?2:1},()=>({kind:CARRIERS[space],lane:2}));
      const opening=space==='pond'&&(wave===1||this.endless&&this.spaceForWave(wave-1)!==space);
      if(opening)mapped.splice(Math.min(3,mapped.length),0,{kind:CARRIERS[space],lane:2});
      return [...carriers,...mapped];
    }
    endlessWavePlan(wave){return this.decorateFieldPlan(super.endlessWavePlan(wave),this.spaceForWave(wave),wave);}
    beginWave(){const wave=this.wave;
      if(!wave&&this.spaceRule&&!this.specialEntryReady){if(!this.spaceTransition){this.spaceTransition={wave:1,to:this.spaceRule,at:this.time+6};this.fieldEnteredAt=this.time+6;this.emit('warning');}if(this.time<this.spaceTransition.at)return;this.specialEntryReady=true;this.spaceTransition=null;}
      super.beginWave();if(this.wave===wave)return;
      this.syncFieldSpace();this.fieldWaveBonus=0;this.spawns=this.decorateFieldPlan(this.spawns,this.spaceRule);
      if(BY_SPACE[this.spaceRule])this.waveHint+=' 击破物资搬运箱 → 场景道具位 → 使用。';
      if(this.spaceRule==='pond')this.pondPreludeUntil=this.time+45;
    }
    spawn(kind,lane,options={}){const e=super.spawn(kind,this.pondLane(kind,lane),options);if(e&&E[kind].fieldItem){e.fieldItem=E[kind].fieldItem;e.fieldSpace=this.spaceRule;e.revealedUntil=Infinity;}if(e?.kind==='musicKing')this.grantMusicSilencer(e);return e;}
    grantMusicSilencer(e){if(!e||e.kind!=='musicKing'||e.musicSupplyGranted)return false;e.musicSupplyGranted=true;this.fieldInventory.connector=(this.fieldInventory.connector||0)+1;this.fieldSerial++;this.emit('fieldLoot',{item:'connector',source:'music-entry'});this.feedback('消音接线器 +1 · 九格换位预警时使用',2,5.5,ITEMS.connector.color);return true;}
    routePondTroops(){if(this.spaceRule!=='pond')return;for(const e of this.enemies){const lane=this.pondLane(e.kind,e.lane);if(lane!==e.lane){const from=e.troopShift?.from??e.lane;e.lane=lane;e.troopShift={from,to:lane,started:this.time,duration:.65};}}}
    commandBossTroops(e){super.commandBossTroops(e);this.routePondTroops();}
    awardFieldItem(e,id,source){e.fieldDelivered=true;this.fieldInventory[id]=(this.fieldInventory[id]||0)+1;this.fieldSerial++;
      this.fieldDrops.push({id:e.id,kind:id,lane:e.lane,x:e.x,at:this.time,until:this.time+1.3});this.emit('fieldLoot',{item:id,source});this.feedback(ITEMS[id].name+' +1 · 已收纳',e.lane,e.x,ITEMS[id].color);
    }
    kill(e,swallowed=false){const fresh=!e.dead&&!e.escaped,eligible=fresh&&e.fieldItem&&e.fieldSpace===this.spaceRule,id=BY_SPACE[this.spaceRule];super.kill(e,swallowed);
      if(!fresh||!e.dead||e.fieldDelivered)return;
      if(eligible){this.awardFieldItem(e,e.fieldItem,'carrier');return;}
      if(!id||this.phase!=='running'||e.fieldItem||E[e.kind].boss||E[e.kind].illusion||e.summonerId||E[e.kind].reward<=0||this.fieldWaveBonus>=(id==='battery'?5:LOOT.bonusPerWave))return;
      const stock=this.fieldInventory[id]||0,total=stock+this.platforms.filter(p=>p.kind==='floatSeat').length;
      if(stock>=(id==='battery'?6:LOOT.stockLimit)||id==='floatSeat'&&total>=LOOT.floatCapacity){this.fieldLootDry=0;return;}
      this.fieldLootDry++;
      if(this.fieldLootDry>=(id==='battery'?3:LOOT.pity)||this.fieldLootRandom()<(id==='battery'?.45:LOOT.chance)){this.fieldLootDry=0;this.fieldWaveBonus++;this.awardFieldItem(e,id,'battle');}
    }
    fieldItemCount(id){return (this.fieldInventory[id]||0)+(id==='floatSeat'?(this.inventory.floatSeat||0):0);}
    availableFieldItems(){const ids=Object.keys(ITEMS).filter(id=>ITEMS[id].space===this.spaceRule);if((this.fieldInventory.connector||0)>0||this.enemies.some(e=>e.kind==='musicKing'&&e.hp>0&&!e.dead&&!e.escaped))ids.push('connector');return [...new Set(ids)];}
    canUseFieldItem(id,lane,col){if(!['running','preparing'].includes(this.phase))return '当前不能使用场景道具';
      if(!ITEMS[id]||id!=='connector'&&ITEMS[id].space!==this.spaceRule)return '该道具只在对应场景使用';
      if(!(this.fieldItemCount(id)>0))return id==='floatSeat'?'请从补给购买泳圈，或击败物资搬运箱':'先击败背负物资的搬运箱';
      if(id==='floatSeat'||id==='repairChip'){
        if(!Number.isInteger(lane)||!Number.isInteger(col)||lane<0||lane>=5||col<0||col>=11)return '请选择战场内的格子';
        if(id==='floatSeat'){if(!this.isPermanentWater(lane))return '浮座请放到第2、4路水面';if(this.platformAt(lane,col))return '这里已有浮座';if(this.unitsAt(lane,col).some(u=>u.kind==='haiyue'))return '海月自带水母，不需要浮座';}
        else if(!this.errorCells.some(c=>c.lane===lane&&c.col===col&&c.at<=this.time&&c.until>this.time))return '请选择已生效的错误格';
      }
      if(id==='battery'&&this.lampUntil>this.time)return '迷雾已驱散，请在雾气回来后使用';
      if(id==='connector'&&this.canCancelMusicShuffle&&!this.canCancelMusicShuffle())return '九格换位预警时才能使用';
      return null;
    }
    useFieldItem(id,lane,col){this.syncFieldSpace();const error=this.canUseFieldItem(id,lane,col);if(error)return {ok:false,error};
      if(id==='floatSeat')this.addFloatSeat(lane,col);
      if(id==='battery'){this.lampUntil=this.time+12;this.fogClearAt=this.time;}
      if(id==='connector'){const result=this.cancelMusicShuffle?.()||{ok:false,error:'等待音响大王的九格换位预警时使用'};if(!result.ok)return result;}
      if(id==='repairChip'){for(const c of this.errorCells)if(c.lane===lane&&c.col===col)c.until=0;this.errorSafe.set(lane+':'+col,this.time+6);}
      if(this.fieldInventory[id]>0)this.fieldInventory[id]--;
      else{this.inventory[id]--;if((this.localItems?.[id]||0)>0)this.localItems[id]--;else this.emit('itemConsumed',{id});this.itemsUsed[id]=(this.itemsUsed[id]||0)+1;}
      this.fieldSerial++;this.emit('fieldUse',{item:id});this.feedback(ITEMS[id].name+' · 已使用',lane??2,(col??5)+.5,ITEMS[id].color);return {ok:true};
    }
    canPlace(kind,lane,col){if(kind?.startsWith('field:'))return this.canUseFieldItem(kind.slice(6),lane,col);
      const error=super.canPlace(kind,lane,col);if(error)return error;
      if(kind!=='haiyue'&&this.isPermanentWater(lane)&&!this.platformAt(lane,col))return '先从场景道具位铺救生浮座，海月可直接入水';return null;
    }
    remove(lane,col){if(super.remove(lane,col))return true;if(!['running','preparing'].includes(this.phase))return false;
      const p=this.platformAt(lane,col);if(p?.kind!=='floatSeat')return false;
      this.platforms=this.platforms.filter(v=>v!==p);this.fieldInventory.floatSeat=(this.fieldInventory.floatSeat||0)+1;this.fieldSerial++;this.feedback('浮座收回道具位',lane,col+.5,'#d87970');return true;
    }
    damagePlatform(p,amount,{occupantsHit=false}={}){if(p?.kind==='floatSeat'){if(!occupantsHit)for(const u of this.unitsAt(p.lane,p.col))this.damageUnit(u,amount);return;}super.damagePlatform(p,amount);}
    canRelocateTo(u,lane,col){return u.kind==='haiyue'||!this.isPermanentWater(lane)||!!this.platformAt(lane,col)||!!this.platformAt(u.lane,u.col)&&this.unitsAt(u.lane,u.col).filter(v=>v!==u&&v.kind!=='haiyue').length===0;}
    onUnitRelocated(u,oldLane,oldCol){const p=this.platformAt(oldLane,oldCol);if(u.kind!=='haiyue'&&this.isPermanentWater(u.lane)&&!this.platformAt(u.lane,u.col)&&p?.kind==='floatSeat'&&!this.unitsAt(oldLane,oldCol).some(v=>v.kind!=='haiyue')){p.lane=u.lane;p.col=u.col;p.x=u.x;}}
    moveEncounterUnit(u,col){if(!this.canRelocateTo(u,u.lane,col))return false;const oldCol=u.col,result=super.moveEncounterUnit(u,col);if(result)this.onUnitRelocated(u,u.lane,oldCol);return result;}
    hasConnection(a,b){return this.connectorUntil>this.time||super.hasConnection(a,b);}
    tick(dt){if(this.phase==='running'){if(!this.wave&&this.spaceTransition&&this.time>=this.spaceTransition.at)this.beginWave();this.syncFieldSpace();this.fieldDrops=this.fieldDrops.filter(d=>d.until>this.time);
        if(this.spaceRule==='night'&&this.time>=this.fogSupplyAt){this.fogSupplyAt=this.time+14;if((this.fieldInventory.battery||0)<6){this.fieldInventory.battery=(this.fieldInventory.battery||0)+1;this.fieldSerial++;this.feedback('驱雾灯 +1 · 定时补给',2,5.5,'#dfb55d');}}
        if(this.spaceRule==='pond'&&this.time<this.pondPreludeUntil&&E[this.spawns[0]?.kind]?.aquatic&&this.enemies.some(e=>e.hp>0&&e.fieldItem==='floatSeat'))this.spawnTimer=Math.max(this.spawnTimer,2);
      }super.tick(dt);}
  }
  A.Game=Game;A.FIELD_ITEMS=ITEMS;A.FIELD_CARRIERS=CARRIERS;A.FIELD_LOOT_RULES=LOOT;
})(typeof globalThis!=='undefined'?globalThis:this);
