import type { QuestId, QuestPhase } from "../quests/QuestTypes";
export interface QuestListItemState {
  id: QuestId;
  title: string;
  phase: QuestPhase;
  selected: boolean;
}
