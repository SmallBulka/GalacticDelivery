import type { ILoadingScreen } from "@babylonjs/core/Loading/loadingScreen";

export class StatusLoadingScreen implements ILoadingScreen {
  private overlay = document.createElement("div");
  private status = document.createElement("span");
  private progress = document.createElement("progress");
  loadingUIBackgroundColor = "#03070D";
  constructor() {
    this.overlay.id = "galactic-loading-screen";
    this.overlay.innerHTML =
      '<img src="./orbit.svg" alt=""><h1>Galactic Delivery</h1>';
    this.progress.setAttribute("aria-label", "Загрузка");
    this.status.role = "status";
    this.overlay.append(this.progress, this.status);
  }
  get loadingUIText() {
    return this.status.textContent ?? "";
  }
  set loadingUIText(text: string) {
    this.status.textContent = text;
    const count = text.match(/(\d+) \/ (\d+)/);
    if (count && +count[2] > 0) {
      this.progress.max = +count[2];
      this.progress.value = +count[1];
    } else if (text === "Готово") this.progress.value = this.progress.max;
    else this.progress.removeAttribute("value");
  }
  setStatus(text: string) {
    this.loadingUIText = text;
  }
  displayLoadingUI() {
    this.overlay.style.backgroundColor = this.loadingUIBackgroundColor;
    document.body.append(this.overlay);
  }
  hideLoadingUI() {
    this.overlay.remove();
  }
}
