import { createSkyMaterial, toSun } from "./SolarMaterials";
import {
  Color3,
  CubeTexture,
  HemisphericLight,
  MeshBuilder,
  DirectionalLight,
  Scene,
  Vector3,
} from "@babylonjs/core";
import { WORLD_SIZE, WorldBounds } from "../world/WorldBounds";

/**
 * Статическое окружение сцены: свет, skybox, границы мира.
 */
export const SceneEnvironment = {
  createLights(scene: Scene): void {
    const sun = new DirectionalLight("sun", toSun.negate(), scene);
    sun.diffuse = new Color3(0.83, 0.93, 1);
    sun.intensity = 1.48;
    const fill = new HemisphericLight("starlight", Vector3.Up(), scene);
    fill.diffuse = new Color3(0.68, 0.8, 1);
    fill.groundColor = new Color3(0.32, 0.41, 0.62);
    fill.intensity = 0.13;
    scene.environmentIntensity = 0.22;
  },

  createSkybox(scene: Scene): void {
    const skyboxTexture = new CubeTexture(
      "./textures/skybox/space",
      scene,
      ["_px.png", "_py.png", "_pz.png", "_nx.png", "_ny.png", "_nz.png"]
    );

    const skybox = MeshBuilder.CreateBox("skyBox", { size: 8000 }, scene);
    skybox.material = createSkyMaterial(scene, skyboxTexture);
    skybox.infiniteDistance = true;
    skybox.ignoreCameraMaxZ = true;
    skybox.isPickable = false;

    scene.environmentTexture = skyboxTexture;
  },

  createWorldBounds(scene: Scene): void {
    const bounds = new WorldBounds(scene, WORLD_SIZE);
    bounds.createWalls();
  },
} as const;
