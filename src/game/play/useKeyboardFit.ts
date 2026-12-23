// Safari lays the on-screen keyboard over the page: neither the window nor 100dvh gets smaller, only the visual viewport.
import { useEffect, useState } from 'react';

const KEYBOARD = 120; // px; less is a toolbar of the browser

type Area = { top: number; height: number };

// The part of the page above the keyboard; null without a keyboard
export function useKeyboardFit(): Area | null {
  const [area, setArea] = useState<Area | null>(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const measure = () => {
      const covered = document.documentElement.clientHeight - view.height;
      const zoomed = view.scale > 1.05; // zoomed in with two fingers: also a smaller viewport
      const next = covered > KEYBOARD && !zoomed ? { top: view.offsetTop, height: view.height } : null;
      setArea((now) => (now?.top === next?.top && now?.height === next?.height ? now : next));
    };
    measure();
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure); // Safari moves the page to show the text box
    return () => {
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
    };
  }, []);
  return area;
}
