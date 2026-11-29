/** Shared with customer app: clearer mark, fixed while scrolling. */
const WATERMARK_OPACITY = 0.04;
const WATERMARK_SIZE = 320;

/** Soft fixed brand mark — same style on admin, sub-admin, and login. */
export function PageWatermark({ offsetForSidebar = false }: { offsetForSidebar?: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-0 flex items-center justify-center ${
        offsetForSidebar ? "lg:left-[248px]" : ""
      }`}
    >
      <img
        src="/logo-clear.png"
        alt=""
        width={WATERMARK_SIZE}
        height={WATERMARK_SIZE}
        className="select-none object-contain"
        style={{
          width: WATERMARK_SIZE,
          height: WATERMARK_SIZE,
          opacity: WATERMARK_OPACITY,
        }}
        draggable={false}
      />
    </div>
  );
}
