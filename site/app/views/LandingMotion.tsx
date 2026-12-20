import { useEffect, useRef } from "react";

export function Typed({ children, delay }: { children: string; delay: number }) {
  return (
    <span>
      <span className="sr-only">{children}</span>
      {Array.from(children, (letter, index) => (
        <span aria-hidden="true" key={index}
          style={{ animationDelay: `${delay + index * 28}ms` }}>
          {letter}
        </span>
      ))}
    </span>
  );
}

export function useLandingMotion() {
  const page = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = page.current;
    if (!root || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("entered");
        observer.unobserve(entry.target);
      }
    });
    root.querySelectorAll("[data-type], [data-reveal], [data-stack]").forEach(
      element => observer.observe(element)
    );
    root.classList.add("motion-ready");
    return () => {
      observer.disconnect();
      root.classList.remove("motion-ready");
    };
  }, []);

  function replay() {
    stack.current?.getAnimations({ subtree: true }).forEach(animation => {
      animation.currentTime = 0;
      animation.play();
    });
  }
  return { page, stack, replay };
}
