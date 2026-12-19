import {
  CubeTexture,
  Engine,
  Scene,
  ShaderMaterial,
  Vector3,
} from "@babylonjs/core";

// Направление от наблюдателя к светилу в мировых координатах.
export const toSun = new Vector3(0.43, 0.25, 1).normalize();

export function createSkyMaterial(scene: Scene, sky: CubeTexture) {
  const material = new ShaderMaterial(
    "solarSky",
    scene,
    {
      vertexSource: `
      precision highp float;
      attribute vec3 position;
      uniform mat4 worldViewProjection;
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = (worldViewProjection * vec4(position, 1.)).xyww;
      }`,
      fragmentSource: `
      precision highp float;
      varying vec3 ray;
      uniform samplerCube sky;
      uniform vec3 sun;
      void main() {
        vec3 dir = normalize(ray);
        vec3 dust = textureCube(sky, dir).rgb;
        vec3 color = dust * vec3(.23,.35,.57) + vec3(.003,.009,.021);
        // Редкие яркие звёзды в объёме, без швов между гранями куба.
        vec3 grid = dir * 85.;
        vec3 cell = floor(grid);
        vec3 seed = fract(cell * vec3(.1031,.1030,.0973));
        seed += dot(seed, seed.yzx + 33.33);
        vec3 star = fract((seed.xxy + seed.yzz) * seed.zyx);
        float d = length(fract(grid) - (.15 + .7 * star));
        float pixel = max(.046, length(fwidth(grid)) * .45);
        color += mix(vec3(.57,.76,1.), vec3(1.,.86,.68), star.y)
          * exp(-d*d/(pixel*pixel)) * min(1., .095/pixel);
        // Угловой радиус диска и плавное затухание короны.
        float r = length(dir - sun) / .015;
        float aa = max(.015, fwidth(r));
        float disk = 1. - smoothstep(1.-aa, 1.+aa, r);
        color += vec3(.58,.83,1.) * (.85*exp(-1.6*max(r-1.,0.)) + .32/(1.+.12*r*r));
        gl_FragColor = vec4(mix(color, vec3(.95,.99,1.), disk), 1.);
      }`,
    },
    {
      attributes: ["position"],
      uniforms: ["worldViewProjection", "sun"],
      samplers: ["sky"],
    },
  );
  material.backFaceCulling = false;
  material.disableDepthWrite = true;
  material.depthFunction = Engine.LEQUAL;
  return material.setTexture("sky", sky).setVector3("sun", toSun);
}

export const atmosphereScale = 1.03;

export function createAtmosphere(scene: Scene) {
  const material = new ShaderMaterial(
    "atmosphere",
    scene,
    {
      vertexSource: `
      precision highp float;
      attribute vec3 position, normal;
      uniform mat4 world, worldViewProjection;
      varying vec3 point, n;
      void main() {
        point = (world * vec4(position, 1.)).xyz;
        n = mat3(world) * normal;
        gl_Position = worldViewProjection * vec4(position, 1.);
      }`,
      fragmentSource: `
      precision highp float;
      varying vec3 point, n;
      uniform vec3 cameraPosition, sun;
      uniform float limb;
      void main() {
        vec3 N = normalize(n);
        float mu = clamp(dot(N, normalize(cameraPosition - point)), 0., 1.);
        // Пик на краю твёрдой поверхности, спад к внешней границе газа.
        float fresnel = pow(1. - max(mu - limb, 0.), 6.);
        float rim = fresnel * smoothstep(0., limb, mu);
        float day = smoothstep(-.18,.55,dot(N,sun));
        vec3 tint = mix(vec3(.18,.37,1.), vec3(.42,.82,1.), day);
        gl_FragColor = vec4(tint, rim * (.075 + .88 * day));
      }`,
    },
    {
      attributes: ["position", "normal"],
      uniforms: [
        "world",
        "worldViewProjection",
        "cameraPosition",
        "sun",
        "limb",
      ],
      needAlphaBlending: true,
    },
  );
  material.alphaMode = Engine.ALPHA_ADD;
  material.disableDepthWrite = true;
  return material
    .setVector3("sun", toSun)
    .setFloat("limb", Math.sqrt(1 - 1 / atmosphereScale ** 2));
}
