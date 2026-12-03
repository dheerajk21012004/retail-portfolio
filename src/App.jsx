import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { SWATCHES } from './lib/data';
import SwatchBook from './SwatchBook';
import OpenCloth from './OpenCloth';
import { Career, Contact } from './Career';

const TOOLS = {
  monday: lazy(() => import('./tools/Monday')),
  christmas: lazy(() => import('./tools/DrawChristmas')),
  stock: lazy(() => import('./tools/Stock')),
  buy: lazy(() => import('./tools/Buy')),
  weeks: lazy(() => import('./tools/Weeks')),
  outfit: lazy(() => import('./tools/Outfit')),
};
const fromHash = () => SWATCHES.find((s) => `#${s.id}` === location.hash)?.id ?? null;

export default function App() {
  const [openId, setOpenId] = useState(fromHash); // the address says which cloth is open, so Back closes it
  const [shown, setShown] = useState(openId); // stays until the cloth has folded away
  const from = useRef(null);
  const opener = useRef(null);

  useEffect(() => {
    const sync = () => setOpenId(fromHash());
    addEventListener('popstate', sync);
    return () => removeEventListener('popstate', sync);
  }, []);
  useEffect(() => { if (openId) setShown(openId); }, [openId]);
  useEffect(() => {
    document.documentElement.classList.toggle('held', Boolean(shown));
    document.querySelector('main').inert = Boolean(shown);
    if (!shown) opener.current?.focus({ preventScroll: true });
  }, [shown]);

  const open = useCallback((id, rect) => {
    from.current = rect;
    opener.current = document.activeElement;
    history.pushState({ cloth: 1 }, '', `#${id}`);
    setOpenId(id);
  }, []);
  const close = useCallback(() => {
    if (history.state?.cloth) history.back();
    else {
      history.replaceState(null, '', location.pathname + location.search);
      setOpenId(null);
    }
  }, []);
  useEffect(() => {
    if (!openId) return;
    const esc = (e) => e.key === 'Escape' && close();
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [openId, close]);

  const s = SWATCHES.find((x) => x.id === shown);
  const Tool = s && TOOLS[s.id];
  return (
    <>
      <main>
        <SwatchBook onOpen={open} openId={shown} paused={Boolean(shown)} />
        <Career />
        <Contact />
      </main>
      {s && (
        <OpenCloth key={s.id} swatch={s} from={from.current} leaving={!openId} onClose={close} onGone={() => setShown(null)}>
          <Suspense fallback={null}><Tool /></Suspense>
        </OpenCloth>
      )}
    </>
  );
}
