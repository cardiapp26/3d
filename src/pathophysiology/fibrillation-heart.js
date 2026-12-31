import {modes} from './fibrillation-model.js';

// Add a spatial phase field only to this instance of the ventricular material.
// Object coordinates keep wavefronts attached to myocardium during camera orbit.
export function addFibrillation(tissue,withShock=false){
  const fieldStrength={value:0},recovery={value:0};
  const turn={value:-1};
  const blend={value:0}, phases={value:new Float32Array(modes.length)};
  const field=modes.map(([a,b,c],i)=>`
    theta=vfPhase[${i}]-dot(vfPosition,vec3(${a}.0,${b}.0,${c}.0));
    field+=${i===0?'1.0':'vfBlend'}*vec2(cos(theta),sin(theta));`).join('');
  for(const {mat} of tissue){
    const compile=mat.onBeforeCompile;
    const key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+' vf '+withShock;
    mat.onBeforeCompile=shader=>{
      compile(shader);
      shader.uniforms.vfBlend=blend;
      shader.uniforms.vfPhase=phases;
      shader.uniforms.shockField=fieldStrength;
      shader.uniforms.shockRecovery=recovery;
      shader.uniforms.reentryTurn=turn;
      shader.vertexShader='varying vec3 vfPosition;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nvfPosition=position;');
      shader.fragmentShader=`varying vec3 vfPosition;
        uniform float vfBlend;
        uniform float shockField,shockRecovery,reentryTurn;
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
        ${withShock?`
        // A broken front curls around a transient refractory region before VF.
        if(reentryTurn>=0.0){
          vec2 d=vfPosition.xy-vec2(.32,-.58);
          float r=length(d);
          float phase=reentryTurn-atan(d.y,d.x+.00001)-4.2*r;
          float age=mod(phase,6.2831853);
          float mask=smoothstep(.05,.22,r)*(1.-smoothstep(reentryTurn*.35,reentryTurn*.35+.1,r));
          vec3 front=mix(vec3(1.,.84,.14),vec3(.94,.07,.02),smoothstep(.2,1.,age));
          float block=(1.-smoothstep(.08,.34,r))*(1.-smoothstep(3.,9.,reentryTurn));
          vec3 tissue=mix(restingLight,vec3(.59,.24,.9),block);
          vec3 spiral=mix(tissue,front+.2*restingLight,mask*(1.-smoothstep(.85,3.4,age)));
          outgoingLight=mix(spiral,outgoingLight,vfBlend);
        }
        // Stylised virtual electrode regions, fixed in myocardial coordinates.
        if(shockField!=0.0){
          vec3 p=vfPosition;
          float polarity=shockField*(p.x-.6*p.y-.3+.6*sin(5.*p.y+2.*p.z)*cos(4.*p.x));
          vec3 response=mix(vec3(.08,.45,1.),vec3(1.,.31,.05),smoothstep(-.12,.12,polarity));
          outgoingLight=mix(outgoingLight,response+.25*restingLight,.8*abs(shockField));
        }
        outgoingLight=mix(outgoingLight,vec3(.48,.19,.82)+.28*restingLight,shockRecovery*.85);
        `:''}
        #include <opaque_fragment>`);
    };
  }
  return frame=>{
    turn.value=frame.turn??-1;
    blend.value=frame.mix??0;
    fieldStrength.value=frame.field??0;
    recovery.value=frame.recovery??0;
    if(frame.phases)phases.value.set(frame.phases);
  };
}
