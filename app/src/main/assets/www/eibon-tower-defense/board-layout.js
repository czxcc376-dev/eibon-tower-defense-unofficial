/* The painted courtyard, drawing, hit testing and guards share one transform. */
(function(root){
  'use strict';
  function createBoardProjection({width,height,cols=11,rows=5,fit='contain'}){
    const ratio=width/height;
    const fillWide=fit==='wide-cover'&&ratio>=1672/941&&ratio<=2.25;
    const artRows=[203,293,390,490,589,691],scale=fillWide?Math.max(width/1672,height/941):Math.min(width/1672,height/941);
    const background={x:(width-1672*scale)/2,y:(height-941*scale)/2,w:1672*scale,h:941*scale};
    const top=background.y+203*scale,boardHeight=488*scale;
    function rowY(row){
      const t=row/rows*5,i=Math.max(0,Math.min(4,Math.floor(t)));
      return background.y+(artRows[i]+(artRows[i+1]-artRows[i])*(t-i))*scale;
    }
    function edges(y){
      const t=(y-top)/boardHeight;
      return {left:background.x+(448-148*t)*scale,right:background.x+(1344+146*t)*scale};
    }
    const bottomEdges=edges(top+boardHeight);
    const bounds={x:bottomEdges.left,y:top,w:bottomEdges.right-bottomEdges.left,h:boardHeight};
    function point(x,row){
      const y=rowY(row),edge=edges(y);
      return {x:edge.left+(edge.right-edge.left)*x/cols,y};
    }
    function cellAt({x,y}){
      if(y<top||y>=top+boardHeight)return null;
      let lane=0;while(lane<rows-1&&y>=rowY(lane+1))lane++;
      const edge=edges(y),col=Math.floor((x-edge.left)/(edge.right-edge.left)*cols);
      return lane>=0&&lane<rows&&col>=0&&col<cols?{lane,col}:null;
    }
    function corners(x1,x2,row1,row2){return [point(x1,row1),point(x2,row1),point(x2,row2),point(x1,row2)];}
    function guardPoint(lane){
      const y=rowY(lane+.78);
      return {x:edges(y).left-56*scale,y};
    }
    return {bounds,background,point,cellAt,corners,guardPoint,cellWidth:bounds.w/cols,cellHeight:bounds.h/rows};
  }
  root.EibonBoardProjection=createBoardProjection;
  if(typeof module!=='undefined'&&module.exports)module.exports=createBoardProjection;
})(typeof window!=='undefined'?window:globalThis);
