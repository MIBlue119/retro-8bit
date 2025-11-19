export enum RadioChannel {
  NEWS = 1,
  MUSIC = 2,
  STORY = 3,
}

export interface RadioState {
  isOn: boolean;
  volume: number; // 0 to 10
  channel: RadioChannel;
  currentText: string;
  isLoading: boolean;
}

export const INITIAL_RADIO_STATE: RadioState = {
  isOn: false,
  volume: 5,
  channel: RadioChannel.NEWS,
  currentText: "WELCOME",
  isLoading: false,
};