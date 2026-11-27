import { useEffect, useState } from 'react';
import { AnimatePresence, LazyMotion, m, MotionConfig, useIsPresent } from 'motion/react';
import { Tooltip } from '@base-ui/react/tooltip';
import { easeOut, motionDuration, MotionInputContext, useMotionSettings } from '../../utils/motion';

const loadMotionFeatures = () => import('../../utils/motionFeatures').then(module => module.default);

export function MotionProvider({ children }) {
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    const setInput = value => {
      setKeyboard(value);
      document.documentElement.dataset.motionInput = value ? 'keyboard' : 'pointer';
    };
    const onKey = event => { if (!event.metaKey && !event.ctrlKey && !event.altKey) setInput(true); };
    const onPointer = () => setInput(false);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
      delete document.documentElement.dataset.motionInput;
    };
  }, []);
  return <MotionInputContext value={keyboard}>
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: motionDuration.state, ease: easeOut }}>
        <Tooltip.Provider delay={500} closeDelay={100} timeout={300}>
          {children}
        </Tooltip.Provider>
      </MotionConfig>
    </LazyMotion>
  </MotionInputContext>;
}

const elements = { div: m.div, article: m.article, section: m.section, p: m.p, tr: m.tr, fieldset: m.fieldset };

export function MotionItem({ as = 'div', children, className, layout = false, ...props }) {
  const { gentle, duration, layout: allowLayout } = useMotionSettings();
  const present = useIsPresent();
  const Element = elements[as];
  return <Element {...props} className={className} inert={!present} aria-hidden={!present || undefined}
    disabled={as === 'fieldset' ? !present : undefined}
    layout={layout && allowLayout ? 'position' : false}
    initial={{ opacity: 0, y: gentle ? 0 : 6, scale: gentle ? 1 : 0.98 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: gentle ? 0 : 6, scale: gentle ? 1 : 0.98 }}
    transition={{ duration, ease: easeOut }}>
    {children}
  </Element>;
}

function ContentPanel({ children, className }) {
  const { gentle, duration } = useMotionSettings();
  const present = useIsPresent();
  return <m.div className={`motion-panel ${className || ''}`} inert={!present} aria-hidden={!present || undefined}
    style={present ? undefined : { position: 'absolute', inset: '0 0 auto' }}
    initial={{ opacity: 0, y: gentle ? 0 : 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: gentle ? 0 : -4 }}
    transition={{ duration: gentle ? duration : motionDuration.page, ease: easeOut }}>
    {children}
  </m.div>;
}

// New content is interactive immediately; outgoing content cannot receive focus.
export function AnimatedContent({ value, children, className = '' }) {
  return <div className="motion-switch">
    <AnimatePresence initial={false}>
      <ContentPanel key={value} className={className}>{children}</ContentPanel>
    </AnimatePresence>
  </div>;
}

export function Reveal({ open, children, ...props }) {
  return <AnimatePresence initial={false}>
    {open && <MotionItem {...props}>{children}</MotionItem>}
  </AnimatePresence>;
}
