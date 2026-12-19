import * as THREE from 'three';
import type { InteriorLayer } from '../lib/body-interiors';
import { solarNoise } from './solar-noise';

// Object-space patterns stay attached to each shell while it moves. Only the
// specular response follows the eye. All colors here are linear.
const rock = `
  float grains = mix(.5,noise(p * 64.),fine);
  float vein = abs(fbm(warped * 15.) - .52);
  float mineral = smoothstep(.32,.71,field + grains * .14);
  albedo *= mix(vec3(.19,.15,.13), vec3(1.2,1.08,.92),mineral);
  albedo *= .48 + grains;
  albedo += (1. - smoothstep(0.,.035,vein)) * vec3(.15,.12,.09) * fine;
  relief = .3 * grains + field;
`;
const flow = `
  float streams = fbm(warped * vec3(9.,26.,9.));
  float bands = smoothstep(.30,.74,streams);
  albedo *= mix(vec3(.12,.19,.32),vec3(1.3,1.15,1.),bands);
  albedo += vec3(.13,.19,.21) * pow(bands,5.);
  relief = streams * .18;
`;
const materials: Record<InteriorLayer['material'], string> = {
  crust: rock,
  rock,
  mantle: `
    float fold = fbm(warped*vec3(9.,17.,11.) + field*2.);
    float grain = mix(.5,noise(p*55.),fine);
    albedo *= mix(vec3(.12,.06,.03),vec3(1.3,1.,.72),smoothstep(.25,.72,fold));
    albedo *= .65 + .72*grain;
    albedo += vec3(.45,.16,.05) * smoothstep(.62,.83,field);
    relief = fold + grain*.14;
  `,
  metal: `
    float grains = fbm(p*36.);
    albedo *= .24 + .86*field + .38*grains;
    relief = grains*.24;
    gloss = .86;
  `,
  liquid: `
    float eddy = fbm(warped*13. + field*2.);
    albedo = mix(albedo*vec3(.38,.14,.1),vec3(1.,.54,.14),smoothstep(.24,.75,eddy));
    emission = albedo*.27 + vec3(.85,.59,.16)*smoothstep(.63,.82,eddy);
    relief = eddy*.25;
    gloss = .48;
  `,
  hydrogen: flow + 'gloss = .94;',
  fluid: flow + 'gloss = .38;',
  cloud: `
    float bands = fbm(vec3(p.x*3.,p.y*30.+field*4.,p.z*4.));
    albedo *= .24 + bands*1.36;
    albedo += vec3(.31,.32,.36) * smoothstep(.51,.77,bands);
    relief = bands*.08;
  `,
  diffuse: `
    float plume = fbm(warped*8.+field*3.);
    albedo = mix(vec3(.035,.16,.21), albedo, smoothstep(.23,.71,plume));
    relief = plume*.21;
    gloss = .45;
  `,
  plasma: `
    float cells = fbm(p*36.);
    emission = albedo * (.34 + cells) + vec3(.5,.26,.04)*smoothstep(.4,.68,cells);
  `,
  convection: `
    float cells = fbm(warped*16.);
    emission = mix(vec3(.21,.018,.002),vec3(1.,.49,.04),smoothstep(.25,.76,cells));
    emission += vec3(.5,.33,.16)*smoothstep(.58,.8,field);
  `,
  radiation: `
    emission = albedo * (.44 + field) + vec3(.72,.45,.08) * (1.-depth);
    emission *= .6 + .6*mix(.5,noise(p*44.),fine);
  `,
  fusion: `
    emission = vec3(1.,.57,.24) + vec3(.32,.44,.62) * field;
    emission *= .82 + noise(p*24.)*.4;
  `,
};

const varyings = `
  varying vec3 layerPosition;
  varying vec3 layerNormal;
  varying vec3 layerEye;
`;

export function interiorMaterial(
  layer: InteriorLayer,
  inner: number,
  side: THREE.Side = THREE.FrontSide,
) {
  const material = new THREE.MeshBasicMaterial({
    color: layer.color,
    side,
    toneMapped: false,
  });
  material.customProgramCacheKey = () => 'interior-' + layer.material;
  material.onBeforeCompile = (shader) => {
    const solar = ['plasma', 'fusion', 'convection', 'radiation'].includes(
      layer.material,
    );
    shader.uniforms.layerBounds = {
      value: new THREE.Vector2(inner, layer.radius),
    };
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      layerPosition = position;
      layerNormal = normalMatrix * normal;
      layerEye = -mvPosition.xyz;
    `,
      );
    shader.fragmentShader =
      varyings +
      solarNoise +
      'uniform vec2 layerBounds;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 p = layerPosition / layerBounds.y;
        vec3 normalEye = normalize(layerNormal);
        #ifdef FLIP_SIDED
          normalEye *= -1.;
        #endif
        vec3 eyeDir = normalize(layerEye);
        vec3 lightDir = normalize(vec3(.32,.76,.64));
        float depth = smoothstep(layerBounds.x,layerBounds.y,length(layerPosition));
        vec3 albedo = outgoingLight;
        vec3 emission = vec3(0.);
        float relief = 0.;
        float gloss = 0.;
        #ifndef USE_MAP
          float fine = 1.-smoothstep(.006,.035,length(fwidth(p)));
          vec3 warped = p + .24*(vec3(fbm(p*3.),fbm(p*4.+12.),fbm(p*3.-6.))-.5);
          float field = fbm(warped*6.);
          ${materials[layer.material]}
          // Screen derivatives perturb the normal without a second texture.
          vec3 dx = dFdx(-layerEye), dy = dFdy(-layerEye);
          vec3 r1 = cross(dy,normalEye), r2 = cross(normalEye,dx);
          float det = dot(dx,r1);
          vec3 gradient = r1*dFdx(relief) + r2*dFdy(relief);
          normalEye = normalize(normalEye - .35*sign(det)*gradient/max(length(dx)+length(dy),1.e-10));
          if (abs(layerPosition.x)<.00001 && layerBounds.x>0.) {
            float bevel = smoothstep(.0,.09,min(depth,1.-depth));
            albedo *= .65 + .35*bevel;
          }
        #else
          ${layer.material === 'plasma' ? 'emission = albedo;' : ''}
        #endif
        float diffuseLight = .23 + .9*max(0.,dot(normalEye,lightDir));
        float shine = pow(max(dot(normalEye,normalize(lightDir+eyeDir)),0.),32.);
        float fresnel = pow(1.-clamp(dot(normalEye,eyeDir),0.,1.),3.);
        vec3 reflection = vec3(1.,.94,.83)*shine + vec3(.36,.53,.76)*fresnel;
        outgoingLight = albedo*diffuseLight*${solar ? '0.22' : '1.0'} + gloss*reflection + emission;
        #ifdef FLIP_SIDED
          outgoingLight *= .58 - .34*smoothstep(.0,1.,-p.x);
        #endif
        #include <opaque_fragment>
      `,
      );
  };
  return material;
}
