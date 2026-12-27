import { useCallback, useRef } from 'react';

// Reserve the rendered height, including wrapped controls and text zoom.
export default function useDock() {
  const observer = useRef(null);
  return useCallback(node => {
    observer.current?.disconnect();
    const root = document.documentElement;
    if (!node) {
      root.style.removeProperty('--dock');
      return;
    }
    observer.current = new ResizeObserver(() => {
      root.style.setProperty('--dock', node.offsetHeight + 'px');
    });
    observer.current.observe(node);
  }, []);
}
