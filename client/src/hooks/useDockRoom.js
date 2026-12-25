import { useEffect, useRef, useState } from 'react';

// How long after the last touch the widgets give the dock its space back.
export const DOCK_ROOM_RETURN_MS = 1000;

/**
 * Whether the widgets may use the hidden dock's space. True as soon as the
 * dock hides. When a touch brings the dock back, the widgets stay put until
 * nobody has touched the screen for a moment: shrinking at once would move
 * them under the finger, and the tap would land on something else.
 *
 * allowed: false gives the space back at once (Move/Resize).
 * paused: keep things as they are (a widget is expanded over the grid).
 */
export default function useDockRoom({ dockHidden, allowed = true, paused = false }) {
  const [room, setRoom] = useState(false);
  // Followed the whole time there is room: the touch that brings the dock
  // back starts before dockHidden changes.
  const heldRef = useRef(false);
  const onTouchRef = useRef(null);

  useEffect(() => {
    if (!room) return undefined;
    const follow = (held) => () => {
      heldRef.current = held;
      onTouchRef.current?.();
    };
    const listeners = [
      ['pointerdown', follow(true)],
      ['pointerup', follow(false)],
      ['pointercancel', follow(false)],
    ];
    listeners.forEach(([type, fn]) => window.addEventListener(type, fn, { capture: true, passive: true }));
    return () => {
      heldRef.current = false;
      listeners.forEach(([type, fn]) => window.removeEventListener(type, fn, { capture: true }));
    };
  }, [room]);

  useEffect(() => {
    if (!allowed) {
      setRoom(false);
      return undefined;
    }
    if (paused) return undefined;
    if (dockHidden) {
      setRoom(true);
      return undefined;
    }
    if (!room) return undefined;

    let timer = null;
    const restart = () => {
      clearTimeout(timer);
      if (!heldRef.current) timer = setTimeout(() => setRoom(false), DOCK_ROOM_RETURN_MS);
    };
    restart();
    onTouchRef.current = restart;
    return () => {
      clearTimeout(timer);
      onTouchRef.current = null;
    };
  }, [dockHidden, allowed, paused, room]);

  return room;
}
