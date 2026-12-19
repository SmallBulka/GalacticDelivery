import {
  AbstractMesh, Color3, Color4, DynamicTexture, Mesh, MeshBuilder,
  ParticleSystem, Scene, StandardMaterial, Vector3,
} from "@babylonjs/core";

export class ShipTrailParticles {
  private readonly particles: ParticleSystem;
  private readonly core: Mesh;
  private readonly material: StandardMaterial;
  private power = 0;

  constructor(scene: Scene, emitter: AbstractMesh) {
    const rear = emitter.getBoundingInfo().boundingBox.minimum.z;
    this.core = MeshBuilder.CreateSphere("nozzle", { diameter: 0.56, segments: 10 }, scene);
    this.core.parent = emitter;
    // Центр главного сопла модели spaceShip.glb относительно центра корпуса.
    const nozzleY = 0.62;
    this.core.position.set(0, nozzleY, rear);
    this.core.isPickable = false;
    this.core.renderingGroupId = emitter.renderingGroupId;
    this.material = new StandardMaterial("plasma", scene);
    this.material.disableLighting = true;
    this.material.diffuseColor = Color3.Black();
    this.core.material = this.material;

    const sprite = new DynamicTexture("plume", 64, scene, false);
    const ctx = sprite.getContext();
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "white");
    gradient.addColorStop(0.3, "rgba(179,106,255,.55)");
    gradient.addColorStop(1, "rgba(50,90,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    sprite.update();

    const ps = new ParticleSystem("shipTrail", 180, scene);
    ps.particleTexture = sprite;
    ps.emitter = emitter;
    ps.minEmitBox = new Vector3(-0.12, nozzleY - 0.12, rear);
    ps.maxEmitBox = new Vector3(0.12, nozzleY + 0.12, rear);
    ps.color1 = new Color4(0.72, 0.36, 1, 0.44);
    ps.color2 = new Color4(0.38, 0.15, 1, 0.22);
    ps.colorDead = new Color4(0.05, 0.1, 0.35, 0);
    ps.minSize = 0.45;
    ps.maxSize = 1.1;
    ps.minLifeTime = 0.12;
    ps.maxLifeTime = 0.28;
    ps.emitRate = 0;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.direction1 = new Vector3(-0.08, -0.08, -1);
    ps.direction2 = new Vector3(0.08, 0.08, -1);
    ps.minEmitPower = 4;
    ps.updateSpeed = 1 / 60;
    ps.renderingGroupId = emitter.renderingGroupId;
    ps.start();
    this.particles = ps;
    this.update(0, 0);
  }

  update(thrust: number, dt: number): void {
    this.power += (Math.max(0, thrust) - this.power) * (1 - Math.exp(-14 * dt));
    const p = this.power;
    this.material.emissiveColor.set(0.7 + p * 0.28, 0.41 + p * 0.27, 1);
    this.core.scaling.set(0.7 + p * 0.4, 0.7 + p * 0.4, 0.5 + p * 2);
    this.particles.emitRate = Math.floor(240 * p);
    this.particles.maxEmitPower = 6 + 13 * p;
  }

  dispose(): void {
    this.particles.dispose();
    this.core.dispose();
    this.material.dispose();
  }
}
