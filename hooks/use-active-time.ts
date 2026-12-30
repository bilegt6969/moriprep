import { useCallback, useEffect, useRef } from "react";

/**
 * Milliseconds spent on the current item, not counting time while `running`
 * is false. Starts again from zero whenever `itemKey` changes.
 */
export function useActiveTime(running: boolean, itemKey: string | undefined) {
  const saved = useRef(0);
  const since = useRef<number | null>(null);

  // Declared first so a new item is zeroed before its clock starts below.
  useEffect(() => {
    saved.current = 0;
    if (since.current !== null) since.current = Date.now();
  }, [itemKey]);

  useEffect(() => {
    if (!running) return;
    since.current = Date.now();
    return () => {
      if (since.current !== null) saved.current += Date.now() - since.current;
      since.current = null;
    };
  }, [running]);

  return useCallback(
    () => saved.current + (since.current === null ? 0 : Date.now() - since.current),
    [],
  );
}
