import {
  Color3,
  GlowLayer,
  LinesMesh,
  Vector3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
} from "@babylonjs/core";

const PULSE_SPEED = 2.8;
const ORBIT_SCALE = 1.72;

export type QuestMarkerRole = "giver" | "destination";

/**
 * Пульсирующее кольцо планеты с заданием.
 */
export class PlanetQuestMarker {
  private readonly orbitRing: LinesMesh;
  private readonly ringMaterial: StandardMaterial;
  private readonly baseEmissive: Color3;
  private readonly brightEmissive: Color3;
  private visible = true;

  constructor(
    scene: Scene,
    planetMesh: Mesh,
    planetRadius: number,
    role: QuestMarkerRole,
    private readonly glowLayer: GlowLayer,
  ) {
    this.baseEmissive =
      role === "giver"
        ? new Color3(0.32, 0.96, 0.85)
        : new Color3(0.45, 0.85, 1);
    this.brightEmissive = this.baseEmissive.scale(1.16);

    this.ringMaterial = new StandardMaterial(
      `questRingMat_${planetMesh.name}`,
      scene,
    );
    this.ringMaterial.emissiveColor = this.baseEmissive.clone();
    this.ringMaterial.diffuseColor = Color3.Black();
    this.ringMaterial.specularColor = Color3.Black();
    this.ringMaterial.alpha = 1;
    this.ringMaterial.disableLighting = true;
    this.ringMaterial.backFaceCulling = false;
    this.ringMaterial.disableDepthWrite = false;

    const radius = planetRadius * ORBIT_SCALE;
    const points = Array.from({ length: 145 }, (_, i) => {
      const angle = (i * Math.PI) / 72;
      return new Vector3(radius * Math.cos(angle), 0, radius * Math.sin(angle));
    });
    this.orbitRing = MeshBuilder.CreateLines(
      "questOrbit_" + planetMesh.name,
      { points },
      scene,
    );
    this.orbitRing.color = this.ringMaterial.emissiveColor;
    this.orbitRing.alpha = 0.75;
    this.orbitRing.parent = planetMesh;
    this.orbitRing.isPickable = false;
    this.orbitRing.rotation.x = 0.47;
    this.orbitRing.renderingGroupId = planetMesh.renderingGroupId;

    for (let i = 0; i < 12; i++) {
      const node = MeshBuilder.CreateSphere(
        "orbitNode",
        { diameter: planetRadius * 0.026, segments: 6 },
        scene,
      );
      node.parent = this.orbitRing;
      node.position.copyFrom(points[i * 12]);
      node.material = this.ringMaterial;
      node.isPickable = false;
    }
    glowLayer.addIncludedOnlyMesh(this.orbitRing);
  }

  setVisible(value: boolean): void {
    this.visible = value;
    this.orbitRing.setEnabled(value);
  }

  update(
    elapsedSeconds: number,
    shipDistance: number,
    influenceRadius: number,
  ): void {
    if (!this.visible) return;

    const proximity = Math.max(0, 1 - shipDistance / influenceRadius);
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSeconds * PULSE_SPEED);
    const intensity = 0.35 + pulse * 0.45 + proximity * 0.35;

    Color3.LerpToRef(
      this.baseEmissive,
      this.brightEmissive,
      intensity,
      this.ringMaterial.emissiveColor,
    );

    const scale = 1 + pulse * 0.005 + proximity * 0.02;
    this.orbitRing.scaling.set(scale, scale, scale);
  }

  dispose(): void {
    this.glowLayer.removeIncludedOnlyMesh(this.orbitRing);
    this.ringMaterial.dispose();
    this.orbitRing.dispose();
  }
}
