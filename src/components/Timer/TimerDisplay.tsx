import { formatTime } from '@/utils/time';
import { useTimerStore } from '@/stores';

export const TimerDisplay = () => {
  const { remainingSeconds } = useTimerStore();
  const timeString = formatTime(remainingSeconds);

  return (
    <div className="text-center text-white">
      <div className="text-4xl font-bold leading-none tracking-tight sm:text-5xl lg:text-6xl">
        {timeString}
      </div>
    </div>
  );
};
