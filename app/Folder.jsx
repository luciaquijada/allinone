"use client";
import { useState, useRef } from "react";
import { useLanguage } from "./Language";

export default function Folder() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const pointer = useRef("");
  return (
    <button
      type="button"
      className="folder"
      aria-label={t("Carpeta de enlaces")}
      aria-pressed={open}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setOpen(false);
      }}
      onPointerDown={(e) => {
        pointer.current = e.pointerType;
      }}
      onClick={(e) => {
        if (e.detail === 0 || pointer.current !== "mouse")
          setOpen((value) => !value);
      }}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <svg
        viewBox="122 0 290 245"
        aria-hidden="true"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="glass" x2=".28" y2="1">
            <stop stopColor="#B784FF" stopOpacity=".93" />
            <stop offset=".48" stopColor="#8C3EFD" stopOpacity=".94" />
            <stop offset="1" stopColor="#621FD0" />
          </linearGradient>
          <linearGradient id="rim" x2=".8" y2="1">
            <stop stopColor="white" />
            <stop offset=".4" stopColor="#B784FF" />
            <stop offset="1" stopColor="#8C3EFD" />
          </linearGradient>
          <linearGradient id="pink" x2=".3" y2="1">
            <stop stopColor="#FDAE38" />
            <stop offset=".46" stopColor="#F96675" />
            <stop offset="1" stopColor="#E556C1" />
          </linearGradient>
          <linearGradient id="paper" x2=".2" y2="1">
            <stop stopColor="white" />
            <stop offset="1" stopColor="#B784FF" />
          </linearGradient>
          <linearGradient id="spine" x1="0" y1="0" x2=".15" y2="1">
            <stop stopColor="var(--qd-focus-ring)" />
            <stop offset=".25" stopColor="var(--qd-violet)" />
            <stop offset="1" stopColor="var(--qd-border-strong)" />
          </linearGradient>
          <linearGradient id="face" x1=".3" y1="0" x2=".54" y2="1">
            <stop stopColor="var(--qd-focus-ring)" />
            <stop offset=".24" stopColor="var(--qd-violet)" />
            <stop offset=".7" stopColor="var(--qd-accent-hover)" />
            <stop offset="1" stopColor="#621FD0" />
          </linearGradient>
          <linearGradient id="shine" x1="0" y1="0" x2=".85" y2=".6">
            <stop stopColor="white" stopOpacity=".23" />
            <stop offset=".7" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="edge" x1=".3" y1="0" x2=".35" y2="1">
            <stop stopColor="white" stopOpacity=".83" />
            <stop offset=".17" stopColor="white" stopOpacity=".24" />
            <stop
              offset=".85"
              stopColor="var(--qd-focus-ring)"
              stopOpacity=".12"
            />
            <stop
              offset="1"
              stopColor="var(--qd-focus-ring)"
              stopOpacity=".55"
            />
          </linearGradient>
          <radialGradient id="reflection" cx=".28" cy="1.25" r=".75">
            <stop stopColor="var(--qd-magenta)" stopOpacity=".64" />
            <stop offset="1" stopColor="var(--qd-magenta)" stopOpacity="0" />
          </radialGradient>
          <filter id="ambient" x="-35%" y="-100%" width="170%" height="300%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <path
            id="panel"
            d="M151 103 Q150 84 170 84 H364 Q384 84 383 103 L376 189 Q374 209 355 209 H179 Q160 209 158 189Z"
          />
        </defs>
        <ellipse
          cx="268"
          cy="214"
          rx="98"
          ry="9"
          fill="#621FD0"
          opacity=".27"
          filter="url(#ambient)"
        />
        <g transform="rotate(-4 266 130)">
          <path
            d="M160 177V67Q160 48 180 48H229C245 48 246 65 262 65H355Q374 65 374 84V177Z"
            fill="url(#spine)"
            stroke="url(#rim)"
            strokeWidth="1.4"
          />
          <path
            d="M164 128V87Q164 71 180 71H354Q370 71 370 87V128Z"
            fill="var(--qd-border-strong)"
            opacity=".55"
          />
          <g className="sheets">
            <rect
              x="171"
              y="72"
              width="192"
              height="88"
              rx="11"
              fill="url(#paper)"
            />
            <rect
              x="167"
              y="78"
              width="200"
              height="88"
              rx="12"
              fill="url(#paper)"
              stroke="white"
              strokeWidth="1"
            />
          </g>
          <g className="insert code">
            <g transform="translate(161 45) rotate(-13)">
              <rect
                width="83"
                height="100"
                rx="13"
                fill="url(#glass)"
                stroke="#B784FF"
                strokeWidth="2"
              />
              <path
                d="M26 23L13 35L26 47M54 23L67 35L54 47M45 18L35 52"
                stroke="white"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
          <g className="insert web">
            <g transform="translate(239 17) rotate(6)">
              <rect
                width="90"
                height="127"
                rx="14"
                fill="url(#paper)"
                stroke="white"
                strokeWidth="2"
              />
              <g stroke="#792CEE" strokeWidth="3">
                <circle cx="45" cy="38" r="21" />
                <ellipse cx="45" cy="38" rx="9" ry="21" />
                <path d="M24 38H66" />
              </g>
            </g>
          </g>
          <g className="insert bookmark">
            <g transform="translate(329 32) rotate(22)">
              <rect
                width="79"
                height="109"
                rx="13"
                fill="url(#pink)"
                stroke="#FDAE38"
                strokeWidth="2"
              />
              <path
                d="M27 51V21Q27 17 31 17H48Q52 17 52 21V51L39 42Z"
                fill="white"
              />
            </g>
          </g>
          <g className="flap">
            <use href="#panel" y="4" fill="#621FD0" />
            <use href="#panel" fill="url(#face)" />
            <use href="#panel" fill="url(#shine)" />
            <use
              href="#panel"
              fill="url(#reflection)"
              stroke="url(#edge)"
              strokeWidth="1.6"
            />
          </g>
          <g className="chain">
            <g
              transform="translate(267 147) rotate(-42)"
              stroke="white"
              strokeWidth="5.6"
              strokeLinecap="round"
            >
              <path d="M-5 -12H-16A12 12 0 0 0 -16 12H-5M5 -12H16A12 12 0 0 1 16 12H5M-11 0H11" />
            </g>
          </g>
        </g>
      </svg>
    </button>
  );
}
