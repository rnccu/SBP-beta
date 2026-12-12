// 三條路線左右滑動切換（Embla）。上方切換器的選取塊跟著滑動進度走，手指拖到一半、放開、反悔時始終同步。
// 高度：滑動途中取兩張卡片較高的那張，停下來才收成目前這張，所以卡片不會被切掉，也不會蓋到下面的內容。
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { DirectionSegmentedControl, thumbAt } from "@/components/bus/DirectionSegmentedControl";
import { FADE, SLIDE_EASE, prefersReducedMotion } from "@/components/bus/motion";

export type Slide = { value: string; label: string; busy: boolean; node: ReactNode };

export function RouteCarousel({ slides, value, onChange, between }: { slides: Slide[]; value: string; onChange: (v: string) => void; between?: ReactNode }) {
  const index = slides.findIndex((s) => s.value === value);
  const start = useRef(index).current;
  const [viewport, embla] = useEmblaCarousel({ startIndex: start, duration: 22, skipSnaps: false });
  const box = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const pages = useRef<(HTMLDivElement | null)[]>([]);

  /** at：滑到第幾張，可以是小數 */
  const paint = useCallback((at: number) => {
    const i = Math.min(Math.max(at, 0), pages.current.length - 1);
    // 差 2% 以內就當作到位，不等最後幾個像素滑完才收高度
    const [a, b] = [pages.current[Math.floor(i + 0.02)], pages.current[Math.ceil(i - 0.02)]];
    if (thumb.current) thumb.current.style.transform = thumbAt(i);
    if (box.current && a && b) box.current.style.height = `${Math.max(a.offsetHeight, b.offsetHeight)}px`;
  }, []);

  const at = useRef(start);
  useLayoutEffect(() => {
    paint(at.current);
    const o = new ResizeObserver(() => paint(at.current));
    for (const p of pages.current) if (p) o.observe(p);
    return () => o.disconnect();
  }, [paint]);

  useEffect(() => {
    if (!embla) return;
    const scroll = () => {
      const p = embla.scrollProgress() * (slides.length - 1);
      at.current = Math.abs(p - Math.round(p)) < 0.001 ? Math.round(p) : p;
      paint(at.current);
    };
    const select = () => onChange(slides[embla.selectedScrollSnap()].value);
    embla.on("scroll", scroll).on("reInit", scroll).on("select", select);
    return () => void embla.off("scroll", scroll).off("reInit", scroll).off("select", select);
  });

  return (
    <>
      <div className="px-4">
        <DirectionSegmentedControl
          label="路線"
          value={value}
          onChange={(v) => embla?.scrollTo(slides.findIndex((s) => s.value === v), prefersReducedMotion())}
          options={slides}
          busy={Object.fromEntries(slides.map((s) => [s.value, s.busy]))}
          busyText="這條路線有車"
          thumbRef={thumb}
        />
      </div>
      {between}
      {/* 只裁左右。手機的邊就是螢幕邊；較寬的螢幕用遮罩讓卡片在欄位邊緣淡出，不會硬切 */}
      <div ref={viewport} className="cursor-grab overflow-x-clip active:cursor-grabbing min-[561px]:[mask-clip:no-clip] min-[561px]:[mask-image:linear-gradient(to_right,transparent,#000_10px,#000_calc(100%-10px),transparent)]">
        <div ref={box} className="flex touch-pan-y touch-pinch-zoom items-start transition-[height] motion-reduce:transition-none" style={{ transitionDuration: `${FADE}ms`, transitionTimingFunction: SLIDE_EASE }}>
          {slides.map((s, i) => (
            <div
              key={s.value}
              ref={(el) => void (pages.current[i] = el)}
              role="group"
              aria-label={s.label}
              inert={s.value !== value}
              className="min-w-0 shrink-0 grow-0 basis-full px-2.5"
            >
              {s.node}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
