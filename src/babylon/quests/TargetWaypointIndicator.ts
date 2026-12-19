import { Matrix, Vector3 } from "@babylonjs/core";

// Направление в системе корабля сохраняется и при переключении камеры.
export class TargetWaypointIndicator {
  private marker = document.createElement("div");
  private distance = document.createElement("span");
  private pointer = document.createElement("i");
  private target: Vector3 | null = null;
  private inverse = Matrix.Identity();
  private local = Vector3.Zero();
  constructor(parent: HTMLElement) {
    this.marker.className = "waypoint";
    this.marker.hidden = true;
    this.marker.innerHTML =
      '<svg viewBox="0 0 100 32" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M0 16h20m60 0h20M50 3l13 13-13 13-13-13z"/></svg>';
    this.marker.append(this.pointer, this.distance);
    parent.append(this.marker);
  }
  setTarget(worldPos: Vector3 | null) {
    this.target = worldPos;
    if (!worldPos) this.marker.hidden = true;
  }
  clear() {
    this.setTarget(null);
  }
  update(ship: Vector3, world: Matrix) {
    if (!this.target) return;
    const d = Vector3.Distance(ship, this.target);
    this.marker.hidden = d < 9;
    if (this.marker.hidden) return;
    world.invertToRef(this.inverse);
    Vector3.TransformCoordinatesToRef(this.target, this.inverse, this.local);
    const { x, y, z } = this.local;
    this.pointer.hidden = z > 0 && Math.hypot(x, y) < 0.04 * z;
    const angle = Math.hypot(x, y) < 0.001 ? Math.PI : Math.atan2(x, y);
    this.pointer.style.transform =
      "rotate(" + angle + "rad) translateY(-21px) rotate(45deg)";
    const text =
      d >= 1000
        ? (d / 1000).toFixed(1).replace(".", ",") + " км"
        : Math.round(d) + " м";
    if (this.distance.textContent !== text) this.distance.textContent = text;
  }
  dispose() {
    this.marker.remove();
  }
}
