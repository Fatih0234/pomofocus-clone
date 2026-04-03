export const MODE_COLORS = {
  pomodoro: 'rgb(175, 73, 73)',
  shortBreak: 'rgb(56, 133, 138)',
  longBreak: 'rgb(57, 112, 151)',
} as const;

export const UI_COLORS = {
  white: 'rgb(255, 255, 255)',
  semiTransparent: 'rgba(0, 0, 0, 0.15)',
  semiTransparentActive: 'rgba(0, 0, 0, 0.3)',
  shadow: 'rgb(235, 235, 235)',
} as const;

export const getModeColor = (mode: 'pomodoro' | 'shortBreak' | 'longBreak'): string => {
  return MODE_COLORS[mode];
};
