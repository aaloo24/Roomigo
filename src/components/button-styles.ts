import { cva } from 'class-variance-authority'

// White on the brand orange is readable only as large bold text, so never go below 18.7px here.
export const buttonStyles = cva(
  'btn inline-flex cursor-pointer items-center justify-center gap-2.5 font-bold whitespace-nowrap disabled:cursor-default',
  {
    variants: {
      tone: {
        primary: 'bg-brand text-white shadow-[0_12px_26px_-12px_rgba(254,92,6,.75)]',
        night: 'text-white shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.75)]',
        plain: 'bg-white text-ink shadow-[0_10px_26px_-14px_rgba(150,70,30,.4)]',
      },
      size: {
        md: 'min-h-14 rounded-[19px] px-7 text-[19px]',
        nav: 'btn-nav',
        hero: 'btn-hero rounded-[19px]',
      },
    },
    defaultVariants: { tone: 'primary', size: 'md' },
  },
)
