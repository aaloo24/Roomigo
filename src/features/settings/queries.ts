import { useQuery } from '@tanstack/react-query'
import { loadVerification } from './api'

export const VERIFICATION_KEY = ['verification']

export const useVerification = () => useQuery({ queryKey: VERIFICATION_KEY, queryFn: loadVerification })
