import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { track } from '../../analytics/analytics'
import { getSupabase } from '../../lib/supabase'
import { useUser } from '../auth/session'
import type { Answers } from './questions'

const quizKey = (userId: string) => ['quiz', userId]

async function loadQuiz(userId: string): Promise<Answers | null> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('quiz_answers')
    .select('wake, bed, home_days, noise, music, cooking, weekends, pets, bills')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export function useQuiz() {
  const { userId } = useUser()
  return useQuery({ queryKey: quizKey(userId), queryFn: () => loadQuiz(userId) })
}

/** Saves all answers, or with null removes them. Scores change with it, so everything that shows one loads again. */
export function useSaveQuiz(onDone: () => void) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (answers: Answers | null) => {
      const supabase = await getSupabase()
      const quiz = supabase.from('quiz_answers')
      const { error } = answers ? await quiz.upsert({ id: userId, ...answers }) : await quiz.delete().eq('id', userId)
      if (error) throw error
    },
    onSuccess: (_, answers) => {
      if (answers) track('quiz_completed')
      queryClient.setQueryData(quizKey(userId), answers)
      onDone()
      return queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'quiz' })
    },
    onError: (error) => console.error('Could not save the quiz', error),
  })
}
