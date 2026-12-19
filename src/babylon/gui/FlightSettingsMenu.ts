import {
  FlightSettingsConfig,
  resetFlightSettings,
} from "../scenes/spaceships/FlightSettingsConfig";
import { AudioManager, AudioVolumeSettings } from "../audio/AudioManager";
type SettingKey = keyof FlightSettingsConfig;
type AudioKey = keyof AudioVolumeSettings;

interface SettingDefinition {
  key: SettingKey;
  label: string;
  min: number;
  max: number;
  step: number;
  decimals: number;
}

interface AudioSettingDefinition {
  key: AudioKey;
  label: string;
}

const SETTING_DEFINITIONS: SettingDefinition[] = [
  {
    key: "maxSpeed",
    label: "Макс. скорость",
    min: 30,
    max: 300,
    step: 5,
    decimals: 0,
  },
  {
    key: "thrustAcceleration",
    label: "Ускорение",
    min: 7,
    max: 70,
    step: 1,
    decimals: 0,
  },
  {
    key: "rotationSpeed",
    label: "Скорость вращения",
    min: 0.1,
    max: 2,
    step: 0.1,
    decimals: 1,
  },
  {
    key: "linearDamping",
    label: "Линейное торможение",
    min: 0.5,
    max: 0.99,
    step: 0.01,
    decimals: 2,
  },
  {
    key: "angularDamping",
    label: "Угловое торможение",
    min: 0.5,
    max: 0.99,
    step: 0.01,
    decimals: 2,
  },
];

const AUDIO_DEFINITIONS: AudioSettingDefinition[] = [
  { key: "master", label: "Общая громкость" },
  { key: "music", label: "Музыка" },
  { key: "sfx", label: "Эффекты" },
];

export class FlightSettingsMenu {
  constructor(
    private change: (p: Partial<FlightSettingsConfig>) => void,
    private get: () => FlightSettingsConfig,
    private audio: AudioManager,
  ) {}
  render(body: HTMLElement) {
    body.innerHTML = "<h3>Полёт</h3>";
    const row = (
      label: string,
      min: number,
      max: number,
      step: number,
      value: number,
      decimals: number,
      update: (v: number) => void,
      unit = "",
    ) => {
      const line = document.createElement("label");
      line.textContent = label;
      const range = document.createElement("input"),
        output = document.createElement("output");
      Object.assign(range, { type: "range", min, max, step, value });
      const sync = () => {
        output.value =
          range.valueAsNumber.toFixed(decimals).replace(".", ",") + unit;
        range.style.setProperty(
          "--fill",
          (100 * (range.valueAsNumber - min)) / (max - min) + "%",
        );
      };
      sync();
      range.oninput = () => {
        sync();
        update(range.valueAsNumber);
      };
      line.append(range, output);
      body.append(line);
    };
    const flight = this.get();
    for (const { key, label, min, max, step, decimals } of SETTING_DEFINITIONS)
      row(label, min, max, step, flight[key], decimals, (v) =>
        this.change({ [key]: v }),
      );
    const sound = document.createElement("h3");
    sound.textContent = "Звук";
    body.append(sound);
    const volumes = this.audio.getVolumes();
    for (const { key, label } of AUDIO_DEFINITIONS)
      row(
        label,
        0,
        100,
        1,
        Math.round(volumes[key] * 100),
        0,
        (v) => {
          if (key === "master") this.audio.setMasterVolume(v / 100);
          else if (key === "music") this.audio.setMusicVolume(v / 100);
          else this.audio.setSfxVolume(v / 100);
        },
        "%",
      );
    const reset = document.createElement("button");
    reset.textContent = "Сбросить настройки полёта";
    reset.onclick = () => {
      this.change(resetFlightSettings());
      this.render(body);
    };
    body.append(reset);
  }
}
