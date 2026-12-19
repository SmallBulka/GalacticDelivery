import {
  AdvancedDynamicTexture,
  Control,
  Rectangle,
  TextBlock,
} from "@babylonjs/gui";
import { FlightSettingsConfig } from "../scenes/spaceships/FlightSettingsConfig";
import { AudioManager } from "../audio/AudioManager";
import { GuiStyles } from "./GuiStyles";
import {
  createGlassPanel,
  createModalActionButton,
  createModalBodyText,
  createModalShell,
} from "./GuiHelpers";
import {
  GameCompletionUI,
  PackageChoiceDialogUI,
  QuestDialogUI,
  QuestHudUI,
  ScanProgressUI,
} from "./QuestUI";
import { OrbitalHud } from "./OrbitalHud";
import type { QuestListItemState } from "./QuestSwitcherUI";

const FIRST_RUN_STORAGE_KEY = "galacticDelivery.firstRunDone";

type ToastVariant = "default" | "success" | "warning" | "danger";

/** Отступ toast от нижнего края экрана. */
const TOAST_BOTTOM_OFFSET = 32;
const TOAST_PANEL_HEIGHT = 72;
const TOAST_STACK_GAP = 10;

function toastTopFromBottom(stackIndex: number): string {
  const offset =
    TOAST_BOTTOM_OFFSET + stackIndex * (TOAST_PANEL_HEIGHT + TOAST_STACK_GAP);
  return `-${offset}px`;
}

function applyToastVariant(
  panel: Rectangle,
  text: TextBlock,
  variant: ToastVariant,
): void {
  switch (variant) {
    case "success":
      panel.background = "rgba(18, 72, 52, 0.86)";
      panel.color = GuiStyles.colors.success;
      text.color = "#eafff3";
      break;
    case "warning":
      panel.background = "rgba(72, 56, 8, 0.86)";
      panel.color = "#FFBF45";
      text.color = "#fff3cc";
      break;
    case "danger":
      panel.background = "rgba(80, 12, 20, 0.86)";
      panel.color = GuiStyles.colors.danger;
      text.color = "#ffe8ec";
      break;
    default:
      panel.background = GuiStyles.colors.panelBg;
      panel.color = GuiStyles.colors.borderBright;
      text.color = GuiStyles.colors.text;
      break;
  }
}

export class GameUI {
  private transientToastPanel!: Rectangle;
  private transientToastText!: TextBlock;
  private energyStatusPanel!: Rectangle;
  private energyStatusText!: TextBlock;
  private energyWarnBand: "ok" | "low" | "empty" = "ok";
  private firstRunOverlay!: Rectangle;
  private hud!: OrbitalHud;
  private questDialog!: QuestDialogUI;
  private scanProgressUI!: ScanProgressUI;
  private packageChoice!: PackageChoiceDialogUI;
  private questHud!: QuestHudUI;
  private completionScreen!: GameCompletionUI;
  private messageTimeout?: ReturnType<typeof setTimeout>;
  private domAlertTimer?: ReturnType<typeof setTimeout>;
  private domAlertEl: HTMLDivElement | null = null;

  constructor(
    private advancedTexture: AdvancedDynamicTexture,
    private onSettingsChange: (partial: Partial<FlightSettingsConfig>) => void,
    private getSettings: () => FlightSettingsConfig,
    private audioManager: AudioManager,
  ) {}

  initialize(): void {
    this.advancedTexture.rootContainer.fontFamily = GuiStyles.fonts.body;
    this.hud = new OrbitalHud(
      this.onSettingsChange,
      this.getSettings,
      this.audioManager,
    );
    this.advancedTexture.onDisposeObservable.add(() => {
      this.resetEnergyWarning();
      this.domAlertEl?.remove();
      this.hud.dispose();
    });
    this.questDialog = new QuestDialogUI(this.advancedTexture);
    this.questDialog.initialize();

    this.scanProgressUI = new ScanProgressUI(this.advancedTexture);
    this.scanProgressUI.initialize();

    this.packageChoice = new PackageChoiceDialogUI(this.advancedTexture);
    this.packageChoice.initialize();

    this.questHud = new QuestHudUI(this.advancedTexture);
    this.questHud.initialize();

    this.completionScreen = new GameCompletionUI(this.advancedTexture);
    this.completionScreen.initialize();

    this.createFirstRunOverlay();

    // После всего HUD — toast и энергия поверх остальных элементов.
    this.createEnergyStatusPanel();
    this.createTransientToast();
  }

  updateSpeedometer(
    speed: number,
    maxSpeed: number,
    energyPercent = 100,
  ): void {
    this.hud.update(speed, maxSpeed, energyPercent);
    const hidden =
      this.firstRunOverlay.isVisible ||
      this.questDialog.isOpen() ||
      this.packageChoice.isOpen() ||
      this.completionScreen.isOpen();
    if (hidden !== this.hud.root.hidden) this.hud.root.hidden = hidden;
    this.updateEnergyWarning(energyPercent);
  }

  /** Предупреждение энергии: постоянный gameToastPanel при ≤25% и 0%. */
  updateEnergyWarning(energyPercent: number): void {
    const energy = Math.round(energyPercent);
    let band: "ok" | "low" | "empty" = "ok";
    if (energy <= 0) band = "empty";
    else if (energy <= 25) band = "low";

    if (band !== this.energyWarnBand) {
      this.energyWarnBand = band;
      this.syncEnergyToast(band);
      this.transientToastPanel.top = this.getTransientToastTop();
    }
  }

  /** Постоянная панель gameToastPanel при ≤25% и 0%. */
  private syncEnergyToast(band: "ok" | "low" | "empty"): void {
    if (band === "ok") {
      this.energyStatusPanel.isVisible = false;
      this.energyStatusPanel.alpha = 0;
      return;
    }

    this.energyStatusText.text = this.getEnergyToastText(band);
    this.energyStatusPanel.alpha = 1;
    this.energyStatusPanel.isVisible = true;
    applyToastVariant(
      this.energyStatusPanel,
      this.energyStatusText,
      band === "empty" ? "danger" : "warning",
    );
  }

  private getEnergyToastText(band: "low" | "empty"): string {
    if (band === "empty") {
      return "Заряд исчерпан. Нажмите R, чтобы перезапустить игру.";
    }
    return "Внимание: низкий заряд энергии!";
  }

  /** Toast в стиле gameToastPanel при выполнении задания. */
  showQuestCompleteToast(questTitle: string, duration = 5500): void {
    this.showMessage(
      `«${questTitle}» — задание выполнено!`,
      duration,
      "success",
    );
  }

  showPriorityAlert(text: string, duration = 6000) {
    this.showDomAlert(text, duration);
  }

  private showDomAlert(text: string, duration: number): void {
    if (typeof document === "undefined") return;

    if (!this.domAlertEl) {
      const el = document.createElement("div");
      el.id = "galactic-delivery-priority-alert";
      el.setAttribute("role", "alert");
      el.style.cssText = [
        "position:fixed",
        "top:28px",
        "left:50%",
        "transform:translateX(-50%)",
        "z-index:2147483647",
        "max-width:min(640px,92vw)",
        "padding:14px 22px",
        "border-radius:14px",
        "background:rgba(80,12,20,0.88)",
        "border:1px solid var(--danger)",
        "color:#ffe8ec",
        "font:600 16px/1.35 Inter,system-ui,sans-serif",
        "text-align:center",
        "pointer-events:none",
        "box-shadow:0 8px 28px rgba(0,0,0,0.45)",
      ].join(";");
      document.body.appendChild(el);
      this.domAlertEl = el;
    }

    this.domAlertEl.textContent = text;
    this.domAlertEl.style.display = "block";

    if (this.domAlertTimer) {
      clearTimeout(this.domAlertTimer);
    }
    this.domAlertTimer = setTimeout(() => {
      if (this.domAlertEl) {
        this.domAlertEl.style.display = "none";
      }
      this.domAlertTimer = undefined;
    }, duration);
  }

  /** Сброс баннера при перезапуске (R). */
  resetEnergyWarning(): void {
    this.energyWarnBand = "ok";
    this.energyStatusPanel.isVisible = false;
    this.energyStatusPanel.alpha = 0;
    if (this.domAlertEl) {
      this.domAlertEl.style.display = "none";
    }
    if (this.domAlertTimer) {
      clearTimeout(this.domAlertTimer);
      this.domAlertTimer = undefined;
    }
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
      this.messageTimeout = undefined;
    }
    this.transientToastPanel.isVisible = false;
    this.transientToastText.text = "";
  }

  setQuestSelectHandler(
    handler: (id: import("../quests/QuestTypes").QuestId) => void,
  ): void {
    this.hud.onSelect = handler;
  }

  refreshQuestList(items: QuestListItemState[]): void {
    this.hud.refresh(items);
  }

  /** Любое модальное окно поверх игры (настройки, помощь, квесты…). */
  isAnyModalOpen(): boolean {
    return (
      this.hud.isOpen() ||
      this.firstRunOverlay.isVisible ||
      this.questDialog.isOpen() ||
      this.packageChoice.isOpen() ||
      this.completionScreen.isOpen()
    );
  }

  /**
   * Показать введение один раз после первой загрузки
   * (localStorage: galacticDelivery.firstRunDone).
   */
  showFirstRunIfNeeded(): void {
    try {
      if (localStorage.getItem(FIRST_RUN_STORAGE_KEY) === "1") return;
    } catch {
      /* private mode — всё равно покажем */
    }
    this.firstRunOverlay.isVisible = true;
  }

  getQuestUIBundle() {
    return {
      hudRoot: this.hud.root,
      questDialog: this.questDialog,
      scanProgress: this.scanProgressUI,
      packageChoice: this.packageChoice,
      questHud: this.questHud,
      completionScreen: this.completionScreen,
    };
  }

  showMessage(
    text: string,
    duration = 3000,
    variant: ToastVariant = "default",
  ): void {
    if (!text) return;

    this.transientToastText.text = text;
    applyToastVariant(
      this.transientToastPanel,
      this.transientToastText,
      variant,
    );
    this.transientToastPanel.top = this.getTransientToastTop();
    this.transientToastPanel.alpha = 1;
    this.transientToastPanel.isVisible = true;

    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
    }

    this.messageTimeout = setTimeout(() => {
      this.transientToastPanel.isVisible = false;
      this.transientToastText.text = "";
      this.messageTimeout = undefined;
    }, duration);
  }

  private getTransientToastTop(): string {
    const stackIndex = this.energyStatusPanel.isVisible ? 1 : 0;
    return toastTopFromBottom(stackIndex);
  }

  private createTransientToast(): void {
    this.transientToastPanel = createGlassPanel(
      "gameToastPanel",
      "46%",
      TOAST_PANEL_HEIGHT,
      true,
    );
    this.transientToastPanel.horizontalAlignment =
      Control.HORIZONTAL_ALIGNMENT_CENTER;
    this.transientToastPanel.verticalAlignment =
      Control.VERTICAL_ALIGNMENT_BOTTOM;
    this.transientToastPanel.top = toastTopFromBottom(0);
    this.transientToastPanel.zIndex = 960;
    this.transientToastPanel.clipChildren = false;
    this.transientToastPanel.isVisible = false;
    this.transientToastPanel.isHitTestVisible = false;
    this.advancedTexture.addControl(this.transientToastPanel);

    this.transientToastText = new TextBlock("gameToast");
    this.transientToastText.text = "";
    this.transientToastText.width = "94%";
    this.transientToastText.height = "68px";
    this.transientToastText.fontSize = GuiStyles.fontSize.message;
    this.transientToastText.fontWeight = "600";
    this.transientToastText.textHorizontalAlignment =
      Control.HORIZONTAL_ALIGNMENT_CENTER;
    this.transientToastText.textVerticalAlignment =
      Control.VERTICAL_ALIGNMENT_CENTER;
    this.transientToastText.color = GuiStyles.colors.text;
    this.transientToastText.textWrapping = true;
    this.transientToastText.isHitTestVisible = false;
    this.transientToastPanel.addControl(this.transientToastText);
  }

  /** Постоянное предупреждение энергии — тот же стиль, что gameToastPanel. */
  private createEnergyStatusPanel(): void {
    this.energyStatusPanel = createGlassPanel(
      "energyStatusPanel",
      "46%",
      TOAST_PANEL_HEIGHT,
      true,
    );
    this.energyStatusPanel.horizontalAlignment =
      Control.HORIZONTAL_ALIGNMENT_CENTER;
    this.energyStatusPanel.verticalAlignment =
      Control.VERTICAL_ALIGNMENT_BOTTOM;
    this.energyStatusPanel.top = toastTopFromBottom(0);
    this.energyStatusPanel.zIndex = 955;
    this.energyStatusPanel.clipChildren = false;
    this.energyStatusPanel.isVisible = false;
    this.energyStatusPanel.isHitTestVisible = false;
    this.advancedTexture.addControl(this.energyStatusPanel);

    this.energyStatusText = new TextBlock("energyStatusText");
    this.energyStatusText.text = "";
    this.energyStatusText.width = "94%";
    this.energyStatusText.height = "68px";
    this.energyStatusText.fontSize = GuiStyles.fontSize.message;
    this.energyStatusText.fontWeight = "600";
    this.energyStatusText.textHorizontalAlignment =
      Control.HORIZONTAL_ALIGNMENT_CENTER;
    this.energyStatusText.textVerticalAlignment =
      Control.VERTICAL_ALIGNMENT_CENTER;
    this.energyStatusText.color = GuiStyles.colors.text;
    this.energyStatusText.textWrapping = true;
    this.energyStatusText.isHitTestVisible = false;
    this.energyStatusPanel.addControl(this.energyStatusText);
  }

  private createFirstRunOverlay(): void {
    const shell = createModalShell(this.advancedTexture, "firstRun", 540, 420, {
      showClose: false,
      zIndex: 1100,
    });
    this.firstRunOverlay = shell.overlay;
    shell.title.text = "ДОБРО ПОЖАЛОВАТЬ";
    shell.body.height = "280px";

    const body = createModalBodyText("firstRunBody", 240);
    body.fontSize = GuiStyles.fontSize.help;
    body.text =
      "Вы курьер в открытом космосе.\n\n" +
      "1. Энергия тратится в полёте — индикатор справа внизу.\n" +
      "2. Контейнеры пополняют заряд на 10%.\n" +
      "3. Ищите задания у планет с бирюзовой орбитой.\n" +
      "4. Маркер над кораблём ведёт к цели.\n\n" +
      "Управление: W A S D и стрелки. 1 / 2 — камера. R — рестарт.\n" +
      "Полный список — кнопка «?» справа сверху.";
    shell.body.addControl(body);

    const startBtn = createModalActionButton(
      "firstRunStart",
      "Начать полёт",
      "primary",
      200,
    );
    startBtn.onPointerClickObservable.add(() => {
      this.dismissFirstRun();
    });
    shell.footer.addControl(startBtn);
  }

  private dismissFirstRun(): void {
    this.firstRunOverlay.isVisible = false;
    try {
      localStorage.setItem(FIRST_RUN_STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
  }
}
