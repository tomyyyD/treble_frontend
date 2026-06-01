import { useEffect, useRef, useState } from "react";

export default function Countdown({
  children,
  start_time,
  onComplete,
  resetKey,
}: Readonly<{
  children?: React.ReactNode;
  start_time: number;
  onComplete?: () => void;
  resetKey?: string | number;
}>) {
  const [countdown, setCountdown] = useState(start_time);
  const countdownIntervalRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  const hasCompletedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    hasCompletedRef.current = false;
    countdownIntervalRef.current = window.setInterval(() => {
      setCountdown((currentCountdown) => {
        if (currentCountdown <= 1) {
          if (countdownIntervalRef.current !== null) {
            window.clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          return 0;
        }

        return currentCountdown - 1;
      });
    }, 1000);

    return () => {
      if (countdownIntervalRef.current !== null) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [resetKey, start_time]);

  useEffect(() => {
    if (countdown !== 0 || hasCompletedRef.current) {
      return;
    }

    hasCompletedRef.current = true;
    onCompleteRef.current?.();
  }, [countdown]);
  
  return (
    <>
      <p hidden={countdown == 0}>{countdown}</p>
      {countdown == 0 && children}
    </>
  )
}