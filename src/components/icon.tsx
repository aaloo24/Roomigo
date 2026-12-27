import type { ReactNode } from 'react'

const paths = {
  home: <path d="M3.2 11.6 12 4l8.8 7.6M5.6 10v9.2h4.2v-4.8a2.2 2.2 0 0 1 4.4 0v4.8h4.2V10" strokeWidth="2.5" />,
  right: <path d="M4 12h16M14 6l6 6-6 6" />,
  left: <path d="M20 12H4M10 6l-6 6 6 6" />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
      <path d="m4.500 7.500 7.500 6 7.500-6" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="3" />
      <path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.5" />
    </>
  ),
  camera: (
    <>
      <path d="M4 9.500A2.500 2.500 0 0 1 6.500 7H8l1.300-2h5.400L16 7h1.500A2.500 2.500 0 0 1 20 9.500v7a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500z" />
      <circle cx="12" cy="12.8" r="3.2" />
    </>
  ),
  pencil: <path d="m5 19 .8-3.800L15.600 5.400a2 2 0 0 1 2.900 2.900L8.800 18.200zM13.800 7.200l2.900 2.900" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="3" />
      <path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" strokeWidth="3" />,
  check: <path d="m6 12.5 4 4 8-9" strokeWidth="3.2" />,
  plus: <path d="M12 5v14M5 12h14" strokeWidth="2.4" />,
  key: (
    <path
      fill="currentColor"
      fillRule="evenodd"
      strokeWidth=".8"
      d="M12 1.9 4.7 7.8h1.5v4c0 .6.4 1 1 1h3.3v7.6l1.5 1.7 1.5-1.7v-1h2.2v-2h-2.2v-1.3h1.7v-1.9h-1.7v-1.4h3.3c.6 0 1-.4 1-1v-4h1.5zM12 6.4a1.7 1.7 0 0 1 1.7 1.7v2.1h-3.4V8.1A1.7 1.7 0 0 1 12 6.4z"
    />
  ),
  keyOutline: (
    <>
      <path strokeWidth="1.7" d="M12 2.6 5 8.2h1.5v4.2h4v7.4l1.5 1.5 1.5-1.5v-1.3h2.1v-2.3h-2.1v-3.8h4V8.2H19z" />
      <path strokeWidth="1.7" d="M12 6.8v2.6" />
    </>
  ),
  bookmark: (
    <path d="M7 3.800h10a1.800 1.800 0 0 1 1.800 1.800v14.600L12 15.700l-6.800 4.500V5.600A1.800 1.800 0 0 1 7 3.800z" />
  ),
  bookmarkFull: (
    <path
      fill="currentColor"
      d="M7 3.800h10a1.800 1.800 0 0 1 1.800 1.800v14.600L12 15.700l-6.800 4.500V5.600A1.800 1.800 0 0 1 7 3.800z"
    />
  ),
  shield: (
    <path d="M12 3 5 5.700v5.500c0 4.500 2.900 7.800 7 9.600 4.100-1.800 7-5.100 7-9.600V5.700zM8.800 11.800l2.300 2.300 4.200-4.400" />
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.400 15a1.650 1.650 0 0 0 .330 1.820l.060.060a2 2 0 1 1-2.830 2.830l-.060-.060a1.650 1.650 0 0 0-2.800 1.170V21a2 2 0 1 1-4 0v-.090a1.650 1.650 0 0 0-2.900-1.260l-.060.060a2 2 0 1 1-2.830-2.830l.060-.060A1.650 1.650 0 0 0 3.090 14H3a2 2 0 1 1 0-4h.090a1.650 1.650 0 0 0 1.260-2.900l-.060-.060a2 2 0 1 1 2.830-2.830l.060.060A1.650 1.650 0 0 0 10 3.090V3a2 2 0 1 1 4 0v.090a1.650 1.650 0 0 0 2.900 1.260l.060-.060a2 2 0 1 1 2.830 2.830l-.060.060A1.650 1.650 0 0 0 20.910 10H21a2 2 0 1 1 0 4h-.090a1.650 1.650 0 0 0-1.510 1z" />
    </>
  ),
  flag: <path d="M6 21V4M6 4.500c4-2 7 2 12 0v9c-5 2-8-2-12 0" />,
  dots: <path d="M5.5 12h.01M12 12h.01M18.5 12h.01" strokeWidth="3.6" />,
  smile: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M8.3 14c1.9 2.9 5.500 2.900 7.400 0M9 9.600h.01M15 9.600h.01" />
    </>
  ),
  send: (
    <path
      fill="currentColor"
      fillRule="evenodd"
      strokeWidth="1.5"
      d="M4 4.600 21 12 4 19.400l2.300-6.500H13v-1.800H6.300z"
    />
  ),
  chat: (
    <>
      <path d="M12 4c4.9 0 8.5 3.1 8.5 7.3S16.9 18.6 12 18.6c-.8 0-1.6-.1-2.3-.3L5.3 20.3l.8-3.5c-1.6-1.3-2.6-3.2-2.6-5.5C3.5 7.1 7.1 4 12 4z" />
      <path d="M9.3 11.3h.01M14.7 11.3h.01" strokeWidth="2.6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4.3" fill="currentColor" stroke="none" />
      <path fill="currentColor" stroke="none" d="M4 20.5c.3-4.5 3.6-7 8-7s7.7 2.5 8 7z" />
    </>
  ),
  swap: <path d="M4 9.5h13.5M13.5 5l4.5 4.5M20 14.5H6.5M10.5 19 6 14.5" strokeWidth="2.8" />,
  wallet: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="3.5" />
      <path d="M9 9h6M9 12h6M10 9c4 0 4 5.5 0 5.5l3 2.5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.4 7-11.5a7 7 0 0 0-14 0C5 14.6 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.4" />
    </>
  ),
  star: (
    <path
      fill="currentColor"
      strokeWidth="1.5"
      d="m12 3.2 2.7 5.6 6.1.85-4.45 4.28 1.08 6.07L12 17.08 6.57 20l1.08-6.07L3.2 9.65l6.1-.85z"
    />
  ),
  bolt: <path fill="currentColor" strokeWidth="1.2" d="M13.8 2.8 5.2 13.2h5.3l-1.3 8 8.7-10.7h-5.4z" />,
  filter: (
    <>
      <path d="M3 6.5h7M15 6.5h6M3 12h11M19 12h2M3 17.5h4M12 17.5h9" />
      <path d="M12.5 4.2v4.600M16.500 9.700v4.600M9.500 15.200v4.600" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.800 20c.6-4 3.500-6 7.200-6s6.600 2 7.200 6z" />
    </>
  ),
  bed: <path d="M3 19v-8.500h18V19M3 16h18M5.500 10.500V6h13v4.500M8 10.500V8.500h3v2M13 10.500V8.500h3v2" />,
  food: <path d="M7 3v7M4.500 3v5a2.500 2.500 0 0 0 5 0V3M7 10v11M17 21v-7M17 14c-3 0-3.500-11 0-11s3 11 0 11z" />,
  bag: (
    <>
      <rect x="3.500" y="7.500" width="17" height="12" rx="2.500" />
      <path d="M8.500 7.500V6A2 2 0 0 1 10.500 4h3a2 2 0 0 1 2 2v1.500M3.500 12.500h17M12 11.500v2" />
    </>
  ),
  map: <path d="M9 4 3.500 6.500v13L9 17l6 3 5.500-2.500v-13L15 7zM9 4v13M15 7v13" />,
  list: <path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01" strokeWidth="2.6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 7.200V12l3.200 2" />
    </>
  ),
  sparkle: (
    <path d="M12 3.500c.8 4.900 3.600 7.700 8.500 8.500-4.900.8-7.700 3.600-8.500 8.500-.8-4.900-3.600-7.700-8.500-8.500 4.900-.8 7.700-3.600 8.500-8.500z" />
  ),
  train: (
    <>
      <rect x="5.500" y="3.500" width="13" height="13.500" rx="3.500" />
      <path d="M5.500 11h13M9 14h.01M15 14h.01M8.500 17l-2 3.500M15.500 17l2 3.500" />
    </>
  ),
  college: <path d="M2.500 9.500 12 5l9.500 4.500L12 14zM6.500 11.500v5c3 2.500 8 2.500 11 0v-5M21.500 9.500v5" />,
  bars: <path d="M5 6h14M5 12h9M5 18h12" strokeWidth="3" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof paths

export function Icon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`block flex-none ${className}`}
    >
      {paths[name]}
    </svg>
  )
}
