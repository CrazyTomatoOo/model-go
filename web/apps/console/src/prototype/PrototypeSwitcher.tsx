import { useCallback, useEffect, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { prototypeVariants, resolveVariant } from './variants';

const pillStyle: CSSProperties = {
  position: 'fixed',
  bottom: 16,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 9999,
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '6px 14px',
  border: '2px solid #FF2E9A',
  borderRadius: 999,
  background: '#1A1025',
  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.6)',
  color: '#FFFFFF',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 13,
  lineHeight: '20px',
  userSelect: 'none',
};

const tagStyle: CSSProperties = {
  padding: '0 6px',
  borderRadius: 4,
  background: '#FF2E9A',
  color: '#1A1025',
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: 1,
};

const arrowStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 24,
  height: 24,
  padding: 0,
  border: 0,
  borderRadius: '50%',
  background: 'transparent',
  color: '#FF8FC7',
  fontSize: 14,
  cursor: 'pointer',
};

const schemeButtonStyle: CSSProperties = {
  padding: '1px 8px',
  border: '1px solid #FF2E9A',
  borderRadius: 999,
  background: 'transparent',
  color: '#FF8FC7',
  font: 'inherit',
  fontSize: 12,
  cursor: 'pointer',
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export default function PrototypeSwitcher() {
  const [searchParams, setSearchParams] = useSearchParams();
  const current = resolveVariant(searchParams.get('variant'));
  const scheme = searchParams.get('scheme') === 'light' ? 'light' : 'dark';

  const cycle = useCallback(
    (dir: 1 | -1) => {
      const index = prototypeVariants.findIndex((v) => v.key === current.key);
      const next =
        prototypeVariants[(index + dir + prototypeVariants.length) % prototypeVariants.length];
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set('variant', next.key);
          return params;
        },
        { replace: true },
      );
    },
    [current.key, setSearchParams],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }
      if (event.key === 'ArrowLeft') {
        cycle(-1);
      } else if (event.key === 'ArrowRight') {
        cycle(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycle]);

  if (import.meta.env.PROD) {
    return null;
  }

  return (
    <div style={pillStyle} role="group" aria-label="Prototype variant switcher">
      <span style={tagStyle}>PROTOTYPE</span>
      <button type="button" style={arrowStyle} aria-label="Previous variant" onClick={() => cycle(-1)}>
        ←
      </button>
      <span aria-live="polite" title={current.summary}>
        {current.key} · {current.name}
      </span>
      <button type="button" style={arrowStyle} aria-label="Next variant" onClick={() => cycle(1)}>
        →
      </button>
      <button
        type="button"
        style={schemeButtonStyle}
        aria-label="Toggle color scheme"
        onClick={() =>
          setSearchParams(
            (prev) => {
              const params = new URLSearchParams(prev);
              params.set('scheme', scheme === 'dark' ? 'light' : 'dark');
              return params;
            },
            { replace: true },
          )
        }
      >
        {scheme === 'dark' ? '暗色 → 切亮色' : '亮色 → 切暗色'}
      </button>
    </div>
  );
}
