import {modes} from './fibrillation-model.js';

// Add a spatial phase field only to this instance of the ventricular material.
// Object coordinates keep wavefronts attached to myocardium during camera orbit.
export function addFibrillation(tissue){
  const blend={value:0}, phases={value:new Float32Array(modes.length)};
  const field=modes.map(([a,b,c],i)=>`
    theta=vfPhase[${i}]-dot(vfPosition,vec3(${a}.0,${b}.0,${c}.0));
    field+=${i===0?'1.0':'vfBlend'}*vec2(cos(theta),sin(theta));`).join('');
  for(const {mat} of tissue){
    const compile=mat.onBeforeCompile;
    const key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+' vf';
    mat.onBeforeCompile=shader=>{
      compile(shader);
      shader.uniforms.vfBlend=blend;
      shader.uniforms.vfPhase=phases;
      shader.vertexShader='varying vec3 vfPosition;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nvfPosition=position;');
      shader.fragmentShader=`varying vec3 vfPosition;
        uniform float vfBlend;
        uniform float vfPhase[${modes.length}];
      `+shader.fragmentShader
        .replace('vec4 age =','vec3 restingLight=outgoingLight; vec4 age =')
        .replace('#include <opaque_fragment>',`
        if(vfBlend>0.0){
          vec2 field=vec2(0.);
          float theta;
          ${field}
          float ageVF=mod(atan(field.y,field.x+0.00001)+6.2831853,6.2831853);
          float strength=smoothstep(.0,.65,length(field))*smoothstep(.0,.15,ageVF)*(1.-smoothstep(1.25,3.6,ageVF));
          vec3 colour=mix(vec3(1.,.86,.25),vec3(1.,.045,.014),smoothstep(.25,.95,ageVF));
          vec3 fragmented=mix(restingLight,colour+restingLight*.18,strength);
          outgoingLight=mix(outgoingLight,fragmented,vfBlend);
        }
        #include <opaque_fragment>`);
    };
  }
  return frame=>{
    blend.value=frame.mix??0;
    if(frame.phases)phases.value.set(frame.phases);
  };
}
