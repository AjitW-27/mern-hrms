import { useCallback, useEffect, useRef, useState } from "react";

const MARGIN = 8;
const KEY = "aiFabPos";

export default function useDraggable() {
  const ref = useRef(null);
  const positionRef = useRef(null);
  const stateRef = useRef({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });
  const [position, setPosition] = useState(null);
  const [dragging, setDragging] = useState(false);

  const clamp = useCallback((x, y) => {
    const width = ref.current?.offsetWidth || 56;
    const height = ref.current?.offsetHeight || 56;
    const sidebarSafeLeft = window.innerWidth >= 768 ? 252 : MARGIN;
    return {
      x: Math.min(
        Math.max(sidebarSafeLeft, x),
        Math.max(sidebarSafeLeft, window.innerWidth - width - MARGIN),
      ),
      y: Math.min(
        Math.max(MARGIN, y),
        Math.max(MARGIN, window.innerHeight - height - MARGIN),
      ),
    };
  }, []);

  const place = useCallback((x, y, persist = false) => {
    const next = clamp(x, y);
    positionRef.current = next;
    setPosition(next);
    if (persist) try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage may be unavailable */ }
  }, [clamp]);

  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { saved = null; }
    const initialize = () => {
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) place(saved.x, saved.y);
      else place(window.innerWidth - 72, window.innerHeight - 120);
    };
    initialize();
    const resize = () => setPosition((current) => current ? clamp(current.x, current.y) : current);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [clamp, place]);

  const onPointerDown = (event) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current = { active: true, moved: false, startX: event.clientX, startY: event.clientY, originX: rect.left, originY: rect.top };
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    const state = stateRef.current;
    if (!state.active) return;
    const dx = event.clientX - state.startX, dy = event.clientY - state.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) state.moved = true;
    if (state.moved) place(state.originX + dx, state.originY + dy);
  };
  const onPointerUp = () => {
    const state = stateRef.current;
    state.active = false;
    setDragging(false);
    if (state.moved && positionRef.current) place(positionRef.current.x, positionRef.current.y, true);
  };
  const onClickCapture = (event) => {
    if (stateRef.current.moved) { event.preventDefault(); event.stopPropagation(); stateRef.current.moved = false; }
  };
  return { ref, position, dragging, bind: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onClickCapture } };
}
