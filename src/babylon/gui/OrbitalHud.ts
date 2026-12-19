import { FlightSettingsMenu } from "./FlightSettingsMenu";
import type { AudioManager } from "../audio/AudioManager";
import type { FlightSettingsConfig } from "../scenes/spaceships/FlightSettingsConfig";
import { QuestPhase, type QuestId } from "../quests/QuestTypes";
import type { QuestListItemState } from "./QuestSwitcherUI";

const focusCanvas = () =>
  document.querySelector("canvas")?.focus({ preventScroll: true });
function icon(path: string) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    path +
    '"/></svg>'
  );
}
const bolt = icon("M14 2 4 14h7l-1 8 10-12h-7z");
const gear = icon(
  "M10 2h4l.6 2.4 2.3 1.3 2.4-.7 2 3.5-1.8 1.8v3.4l1.8 1.8-2 3.5-2.4-.7-2.3 1.3L14 22h-4l-.6-2.4-2.3-1.3-2.4.7-2-3.5 1.8-1.8v-3.4L2.7 8.5l2-3.5 2.4.7 2.3-1.3z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
);
const help = icon("M7 8a5 5 0 1 1 8 4q-3 1.5-3 4 M12 20v.3");
const close = icon("M5 5l14 14M19 5 5 19");
const keys = [
  ["W", "S", "Тяга"],
  ["A", "D", "Рысканье"],
  ["↑", "↓", "Тангаж"],
  ["←", "→", "Крен"],
  ["1", "2", "Камера"],
  ["R", "Перезапуск"],
];
const pad = [
  ["Левый стик", "Тяга и рысканье"],
  ["Правый стик", "Тангаж и крен"],
];

export class OrbitalHud {
  readonly root = document.createElement("div");
  private find<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.root.querySelector<T>(selector)!;
  }
  private dialog: HTMLDialogElement;
  private list: HTMLDetailsElement;
  private speed: HTMLElement;
  private energy: HTMLElement;
  private lastSpeed = -1;
  private lastEnergy = -1;
  private lastMax = 0;
  onSelect?: (id: QuestId) => void;
  constructor(
    change: (p: Partial<FlightSettingsConfig>) => void,
    get: () => FlightSettingsConfig,
    audio: AudioManager,
  ) {
    this.root.className = "orbital";
    this.root.innerHTML = `
 <details><summary><img src="./orbit.svg" alt=""><span>Задания ${icon("M6 9l6 6 6-6")}</span><strong></strong><small></small></summary><nav></nav></details>
 <aside><button aria-label="Управление">${help}</button><button aria-label="Настройки">${gear}</button></aside>
 <section class="speed"><b></b> км/ч<div><i></i></div></section>
 <section class="energy">${bolt}<b></b><footer><div><i></i></div>Энергия</footer></section>
 <dialog aria-labelledby="panel-title"><button aria-label="Закрыть">${close}</button><h2 id="panel-title"></h2><article></article></dialog>`;
    this.dialog = this.find("dialog");
    this.dialog.onclose = focusCanvas;
    this.find("summary").onclick = focusCanvas;
    this.list = this.find("details");
    this.speed = this.find(".speed b");
    this.energy = this.find(".energy b");
    const body = this.find("article");
    const settings = new FlightSettingsMenu(change, get, audio);
    const open = (title: string) => {
      this.list.open = false;
      this.find("h2").textContent = title;
      body.replaceChildren();
      this.dialog.showModal();
    };
    this.find("dialog button").onclick = () => this.dialog.close();
    this.find("aside button:last-child").onclick = () => {
      open("Настройки");
      settings.render(body);
    };
    this.find("aside button:first-child").onclick = () => {
      open("Управление");
      body.innerHTML = `<header><button>Клавиатура</button><button>Геймпад</button></header><main></main><footer>${bolt} Контейнер даёт <em>+10%</em> энергии</footer>`;
      const tabs = body.querySelectorAll("button");
      const show = (index: number) => {
        tabs.forEach((tab, i) =>
          tab.setAttribute("aria-pressed", String(i === index)),
        );
        this.find("main").innerHTML = (index ? pad : keys)
          .map(
            (row) =>
              "<div><span>" +
              row
                .slice(0, -1)
                .map((k) => "<kbd>" + k + "</kbd>")
                .join("") +
              "</span>" +
              row[row.length - 1] +
              "</div>",
          )
          .join("");
      };
      tabs.forEach((tab, i) => (tab.onclick = () => show(i)));
      show(0);
    };
    this.root.onclick = (e) => {
      if ((e.target as Element).closest("button, summary"))
        audio.playSfx("ui_click");
    };
    document.body.append(this.root);
    document.addEventListener("pointerdown", this.outside);
  }
  private outside = (event: PointerEvent) => {
    if (this.list.open && !this.list.contains(event.target as Node))
      this.list.open = false;
  };
  dispose() {
    document.removeEventListener("pointerdown", this.outside);
    this.root.remove();
  }
  isOpen() {
    return this.dialog.open;
  }
  refresh(items: QuestListItemState[]) {
    const selected = items.find((item) => item.selected);
    this.find("strong").textContent = selected?.title ?? "Выберите задание";
    this.find("small").textContent = !selected
      ? ""
      : selected.phase === QuestPhase.Completed
        ? "Задание выполнено"
        : selected.phase === QuestPhase.Scanning
          ? "Удерживайте позицию"
          : selected.phase === QuestPhase.Active
            ? {
                orbit_scanner: "Войдите в зону сканирования",
                ring_runner: "Пролетите через кольца",
                courier_delivery: "Доставьте посылку",
              }[selected.id]
            : "Подлетите к отмеченной планете";
    this.find("nav").replaceChildren(
      ...items.map((item) => {
        const button = document.createElement("button");
        button.disabled = item.phase === QuestPhase.Completed;
        button.textContent =
          item.title + (button.disabled ? " · Выполнено" : "");
        button.setAttribute("aria-pressed", String(item.selected));
        button.onclick = () => {
          this.list.open = false;
          this.onSelect?.(item.id);
          focusCanvas();
        };
        return button;
      }),
    );
  }
  update(value: number, max: number, percent: number) {
    const speed = Math.round(value),
      energy = Math.round(percent);
    if (speed !== this.lastSpeed || max !== this.lastMax) {
      this.lastSpeed = speed;
      this.lastMax = max;
      this.speed.textContent = String(speed);
      this.root.style.setProperty(
        "--speed",
        Math.min(100, (speed * 100) / Math.max(1, max)) + "%",
      );
    }
    if (energy !== this.lastEnergy) {
      this.lastEnergy = energy;
      this.energy.textContent = energy + "%";
      this.root.style.setProperty("--charge", energy + "%");
      this.root.style.setProperty(
        "--level",
        energy <= 10
          ? "var(--danger)"
          : energy <= 35
            ? "var(--warning)"
            : "var(--accent)",
      );
    }
  }
}
