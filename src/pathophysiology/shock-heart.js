import {Vector3} from 'three';
import {mountHeartStage} from './heart-stage.js';
import {buildSinusHeart} from './sinus-heart.js';
import {addFibrillation} from './fibrillation-heart.js';
export function mountShockHeart(svg,frameAt,describe,cardioversion=false){
  return mountHeartStage(svg,{
    focus:new Vector3(),radius:6.6,view:()=>[-12,8],
    clear:wall=>wall==='none'?[]:['lv','rv','la','ra'],
    build(gltf,world){
      const model=buildSinusHeart(gltf,world,false);
      const atrialField=cardioversion?addFibrillation(model.walls.filter(w=>['ra','la'].includes(w.id)),true):null;
      return {...model,atrialField,field:addFibrillation(model.ventricles.tissue,true)};
    },
    overlay:()=>'',
    select(id,{field,atrialField,atria,ventricles}){
      return ms=>{
        const f=frameAt(ms),u=f.local;
        field(f);
        atrialField?.(f.atrial??{});
        atria.set([!f.atrial && u>=20 && u<180?u-20:undefined]);
        ventricles.wave.set([u>=180 && u<350?u-180:undefined,u>=350 && u<590?u-350:undefined]);
        return true;
      };
    },
    flat:{
      art:()=>'<text x="260" y="200" font-size="24" text-anchor="middle" fill="#154537"/>',
      animator:layer=>ms=>{layer.firstChild.textContent=describe(frameAt(ms).stage);}
    }
  });
}
