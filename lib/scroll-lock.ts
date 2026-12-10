let activeScrollLocks = 0;

/**
 * Reference-counted body scroll lock so stacked modals and drawers
 * keep background scrolling disabled until the last overlay closes.
 */
export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  activeScrollLocks += 1;
  document.body.style.overflow = "hidden";

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeScrollLocks = Math.max(0, activeScrollLocks - 1);
    if (activeScrollLocks === 0) {
      document.body.style.overflow = "";
    }
  };
}
