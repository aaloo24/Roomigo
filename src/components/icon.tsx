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
