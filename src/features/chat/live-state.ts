import { create } from 'zustand'

/** Whether news arrives by itself. False while connecting and without internet. */
export const useIsLive = create(() => ({ isLive: false }))
