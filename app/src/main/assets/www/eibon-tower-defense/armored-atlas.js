/* Authored transparent atlas; each frontliner has a distinct silhouette. */
(function(root){
  'use strict';
  const boxes=[[8,323,450,504,260,499],[471,246,551,581,279,576],[1036,287,500,540,270,535]];
  root.ATLAS_META['armored-vanguard-v1']={width:1536,height:1024,nativeAlpha:true,
    baseHeights:boxes.map(b=>b[5]),frames:boxes.map(([x,y,w,h,anchorX,anchorY])=>Array.from({length:4},()=>({x,y,w,h,anchorX,anchorY,groundY:anchorY})))
  };
})(window);
