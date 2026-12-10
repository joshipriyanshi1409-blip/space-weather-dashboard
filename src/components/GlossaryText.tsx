import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, X } from 'lucide-react';
import { GlossaryEntry, splitWithGlossary } from '../data/glossary';

interface PopoverState {
  entry: GlossaryEntry;
  anchor: DOMRect;
}

const POPOVER_W = 300;

function GlossaryPopover({ state, onClose }: { state: PopoverState; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: -9999, top: -9999 });

  // Place under the word, flip above if there is no room, keep inside the viewport.
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 160;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const { anchor } = state;
    let left = anchor.left + anchor.width / 2 - POPOVER_W / 2;
    left = Math.max(8, Math.min(left, vw - POPOVER_W - 8));
    let top = anchor.bottom + 8;
    if (top + h > vh - 8) top = Math.max(8, anchor.top - h - 8);
    setPos({ left, top });
  }, [state]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (ref.current?.contains(t as Node)) return;
      if (t?.closest?.('[data-glossary-term]')) return; // the term itself handles its own toggle
      onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={`Glossary: ${state.entry.term}`}
      data-testid="glossary-popover"
      style={{ left: pos.left, top: pos.top, width: POPOVER_W }}
      className="pointer-events-auto fixed z-[80] max-w-[calc(100vw-16px)] rounded-xl border border-[#8aa3cf]/55 bg-[#070f20]/97 p-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.8)] backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#a9bcd9]">
          <BookOpen className="h-3 w-3" aria-hidden="true" />
          Glossary
        </div>
        <button
          type="button"
          aria-label="Close glossary"
          onClick={onClose}
          className="-mr-1 -mt-1 cursor-pointer rounded-md p-1 text-[#9db4d8] hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <h4 className="mt-0.5 text-sm font-bold text-white">{state.entry.term}</h4>
      <p className="mt-1 text-xs font-medium leading-relaxed text-[#e2edff]">{state.entry.short}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-[#b4c8e6]">{state.entry.more}</p>
    </div>,
    document.body
  );
}

/**
 * Hook + helpers so several terms on one screen share a single popover.
 */
export function useGlossaryPopover() {
  const [state, setState] = useState<PopoverState | null>(null);
  const close = useCallback(() => setState(null), []);
  const toggle = useCallback((entry: GlossaryEntry, el: HTMLElement) => {
    setState((prev) => (prev?.entry.id === entry.id ? null : { entry, anchor: el.getBoundingClientRect() }));
  }, []);
  const popover = state ? <GlossaryPopover state={state} onClose={close} /> : null;
  return { toggle, popover, openId: state?.entry.id ?? null };
}

interface TermProps {
  entry: GlossaryEntry;
  children: React.ReactNode;
  onToggle: (entry: GlossaryEntry, el: HTMLElement) => void;
  active?: boolean;
}

/** A clickable hard word. Rendered as a span (not a button) so it can sit inside other buttons. */
export const GlossaryTerm: React.FC<TermProps> = ({ entry, children, onToggle, active }) => (
  <span
    role="button"
    tabIndex={0}
    data-glossary-term={entry.id}
    aria-haspopup="dialog"
    aria-expanded={Boolean(active)}
    title={`What is “${entry.term}”? Click to find out`}
    onClick={(e) => {
      e.stopPropagation();
      onToggle(entry, e.currentTarget);
    }}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        onToggle(entry, e.currentTarget);
      }
    }}
    className={`cursor-help rounded-[3px] border-b border-dotted border-[#8aa3cf]/80 text-[#c3d3ee] transition-colors hover:bg-[#8aa3cf]/15 hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#8aa3cf] ${
      active ? "bg-[#8aa3cf]/20 text-white" : ""
    }`}
  >
    {children}
  </span>
);

interface GlossaryTextProps {
  text: string;
  className?: string;
}

/**
 * Drop-in replacement for a plain string: renders the same words, but known
 * space-weather terms become clickable and explain themselves in a small card.
 * textContent is unchanged, so layout and tests that read the text still work.
 */
export const GlossaryText: React.FC<GlossaryTextProps> = ({ text, className }) => {
  const { toggle, popover, openId } = useGlossaryPopover();
  const parts = useMemo(() => splitWithGlossary(text), [text]);
  return (
    <>
      <span className={className}>
        {parts.map((p, i) =>
          p.entry ? (
            <GlossaryTerm key={i} entry={p.entry} onToggle={toggle} active={openId === p.entry.id}>
              {p.text}
            </GlossaryTerm>
          ) : (
            <React.Fragment key={i}>{p.text}</React.Fragment>
          )
        )}
      </span>
      {popover}
    </>
  );
};
