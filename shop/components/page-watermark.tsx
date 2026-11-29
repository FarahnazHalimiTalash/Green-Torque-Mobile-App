/** Soft fixed brand mark — stays centered in the viewport while content scrolls. */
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
        width={420}
        height={420}
        className="h-[min(58vw,380px)] w-[min(58vw,380px)] select-none object-contain opacity-[0.1]"
        draggable={false}
      />
    </div>
  );
}
