import { useLayoutEffect, useRef } from 'react';

// The highlight keeps a fixed box; only its clipping rectangle moves.
export default function SelectionGroup({ as: Element = 'div', value, className = '', children, ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const group = ref.current;
    const highlight = group.querySelector('.selection-highlight');
    const update = () => {
      const selected = group.querySelector('[data-selected="true"]');
      if (!selected || !group.offsetWidth) { highlight.style.opacity = '0'; return; }
      const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = selected;
      highlight.style.clipPath = `inset(${y}px ${Math.max(0, group.clientWidth - x - w)}px ${Math.max(0, group.clientHeight - y - h)}px ${x}px round 12px)`;
      highlight.style.opacity = '1';
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(group);
    group.querySelectorAll('[data-selected]').forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, [value]);
  return <Element {...props} ref={ref} className={`selection-group ${className}`}>
    <span className="selection-highlight" aria-hidden="true" />
    {children}
  </Element>;
}
