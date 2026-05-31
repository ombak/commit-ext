import { useRef, useEffect } from "react";

const MIN_HEIGHT = 400;
const MAX_HEIGHT = window.screen.availHeight - 80;
const DEFAULT_HEIGHT = Math.round(650 * 1.25); // 813px

export default function ResizeHandle({ height, onResize }) {
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startHeight = useRef(0);

  useEffect(() => {
    chrome.storage.local.get(["popupHeight"], (result) => {
      const h = Math.min(
        Math.max(result.popupHeight ?? DEFAULT_HEIGHT, MIN_HEIGHT),
        MAX_HEIGHT
      );
      document.documentElement.style.height = `${h}px`;
      document.body.style.height = `${h}px`;
      onResize(h);
    });
  }, [onResize]);

  const applyHeight = (h) => {
    const clamped = Math.min(Math.max(Math.round(h), MIN_HEIGHT), MAX_HEIGHT);
    document.documentElement.style.height = `${clamped}px`;
    document.body.style.height = `${clamped}px`;
    onResize(clamped);
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDragging.current = true;
    startY.current = e.clientY;
    startHeight.current = height;
    e.preventDefault();
  };

  const onPointerMove = (e) => {
    if (!isDragging.current) return;
    applyHeight(startHeight.current + (e.clientY - startY.current));
  };

  const onPointerUp = (e) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
    chrome.storage.local.set({ popupHeight: height });
  };

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{
        flexShrink: 0,
        height: "14px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "ns-resize",
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
        userSelect: "none",
      }}
    >
      <div
        style={{
          width: "36px",
          height: "3px",
          background: "var(--border)",
          borderRadius: "2px",
        }}
      />
    </div>
  );
}
