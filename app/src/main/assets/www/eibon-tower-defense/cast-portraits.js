/* Static UI illustrations. Battle sprites and animated wallpapers are independent. */
(function(root){
  'use strict';
  const keys=['adler','baicang','blackFeather','chaos','chiz','crimson','daffodil','edgar','elyms','exe','fadeya','haiyue','hania','hathor','iroi','jiuyuan','lingko','mint','nanally','requiem','sakiri','skia','xun','zero'];
  const approvedOriginals=new Set(['exe','chaos','elyms']);
  const portraits=Object.freeze(Object.fromEntries(keys.map(kind=>[kind,'assets/cast-portraits-'+(approvedOriginals.has(kind)?'v3':'v4')+'/'+kind+'.png'])));
  root.EibonCastPortraits=Object.freeze({portraits,path:kind=>portraits[kind]});
})(window);
