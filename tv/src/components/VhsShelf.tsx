import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTv } from "../context/TvContext";
import type { NowPlaying } from "../types";
import { ReelHub, TapeLabel, lookFor } from "./VhsTape";
import "../styles/vhs.css";
import { asset } from "../lib/asset"

interface Props {
  nowByChannel: Map<number, NowPlaying>;
  className?: string;
}

const FACE_SRC = asset("/assets/vhs-cassette-top-1000.webp");

/**
 * A shelf of VHS tapes, one per channel, standing spine-out with hand-written
 * labels. Click a tape to tune; the tape that is playing is pulled off the
 * shelf and shown face-out above the row so you can read the whole sticker.
 */
export function VhsShelf({ nowByChannel, className = "" }: Props) {
  const { channels, activeNumber, tune, powered } = useTv();
  const reduced = useReducedMotion();
  const activeIdx = channels.findIndex((c) => c.number === activeNumber);
  const activeChannel = activeIdx >= 0 ? channels[activeIdx] : undefined;
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = channels.find((c) => c.number === (hovered ?? activeNumber));
  const shownNow = shown ? nowByChannel.get(shown.number) : undefined;
  const activeLook = activeChannel
    ? lookFor(activeChannel, activeIdx)
    : undefined;

  return (
    <div className={`vhs-shelf relative ${className}`}>
      <div className="vhs-heading">
        <h2 className="vhs-heading-title">PICK A CHANNEL</h2>
        {shown && (
          <p className="vhs-heading-now" aria-live="off">
            CH {shown.number} {shown.name}
            {shownNow ? ` · Now: ${shownNow.current.title}` : ""}
          </p>
        )}
      </div>
      {/* The row of tapes standing on the plank */}
      <div className="no-scrollbar overflow-x-auto px-4 pt-4">
        <div className="mx-auto flex w-max items-end">
          {channels.map((c, i) => {
            const active = c.number === activeNumber;
            const np = nowByChannel.get(c.number);
            const look = lookFor(c, i);
            const rest = { y: look.dy, rotate: look.lean, scale: 1 };
            return (
              <motion.button
                key={c.number}
                type="button"
                onClick={() => tune(c.number, "tape")}
                onPointerEnter={() => setHovered(c.number)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(c.number)}
                onBlur={() => setHovered(null)}
                aria-pressed={active}
                aria-label={`Play channel ${c.number}, ${c.name}`}
                title={np ? `Now: ${np.current.title}` : c.name}
                initial={false}
                animate={active ? { y: -6, rotate: 0, scale: 1.04 } : rest}
                whileHover={active ? undefined : { y: look.dy - 8, rotate: 0 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 380, damping: 24 }}
                className="vhs-tape outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
                style={{
                  zIndex: active ? 2 : 1,
                  boxShadow: active
                    ? "inset 0 1px 0 rgba(255,255,255,.08), inset 0 -1px 0 #000, 0 10px 14px rgba(0,0,0,.7), 0 2px 3px rgba(0,0,0,.8)"
                    : undefined,
                }}
              >
                <i className="vhs-tape-top" aria-hidden />
                <i className="vhs-tape-side" aria-hidden />
                <i className="vhs-tape-seam" aria-hidden />
                <i className="vhs-screw tl" aria-hidden />
                <i className="vhs-screw tr" aria-hidden />
                <i className="vhs-screw bl" aria-hidden />
                <i className="vhs-screw br" aria-hidden />
                <span className="vhs-spine-label">
                  <TapeLabel look={look} title={c.name} mode="spine" />
                </span>
                <span
                  className="vhs-numdot"
                  style={{ "--tilt": `${-look.tilt * 6}deg` } as CSSProperties}
                  aria-hidden
                >
                  {c.number}
                </span>
                {active && (
                  <span
                    aria-hidden
                    className="absolute -top-3 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-coral shadow-[0_0_8px_2px_rgba(255,101,108,0.7)]"
                  />
                )}
              </motion.button>
            );
          })}
          {/* The tape that is in the deck right now, face-out, leaning on the end of the row */}
          <div className="vhs-face-slot ml-3 flex items-end sm:ml-5">
        <AnimatePresence mode="wait" initial={false}>
          {activeChannel && activeLook && (
            <motion.div
              key={activeChannel.number}
              className="vhs-face"
              initial={reduced ? false : { y: 26, rotate: -2, opacity: 0 }}
              animate={{ y: 0, rotate: activeLook.tilt * 0.6, opacity: 1 }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : {
                      y: 14,
                      rotate: 1.5,
                      opacity: 0,
                      transition: { duration: 0.14 },
                    }
              }
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              title={
                nowByChannel.get(activeChannel.number)?.current.title ??
                activeChannel.name
              }
            >
              <img
                src={FACE_SRC}
                alt=""
                width={1000}
                height={555}
                draggable={false}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
              />
              <span
                className={`vhs-face-hub left ${powered ? "spin" : ""}`}
                aria-hidden
              >
                <ReelHub />
              </span>
              <span
                className={`vhs-face-hub right ${powered ? "spin" : ""}`}
                aria-hidden
              >
                <ReelHub />
              </span>
              <div className="vhs-face-label">
                <TapeLabel
                  look={activeLook}
                  title={activeChannel.name}
                  mode="face"
                />
              </div>
              <span className="sr-only">
                Channel {activeChannel.number}, {activeChannel.name}, now in the
                deck
              </span>
            </motion.div>
          )}
        </AnimatePresence>
          </div>
        </div>
      </div>

      {/* The plank, its front edge, brackets, and the shadow it throws on the wall */}
      <div aria-hidden className="relative mx-1">
        <div className="vhs-plank" />
        <div className="vhs-plank-edge" />
        <i className="vhs-bracket" style={{ left: "7%" }} />
        <i className="vhs-bracket" style={{ right: "7%" }} />
      </div>
      <div aria-hidden className="vhs-plank-shadow" />
    </div>
  );
}
