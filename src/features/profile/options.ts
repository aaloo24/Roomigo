import type { IconName } from '../../components/icon'

// The words people see for each saved value. The values must match the checks in supabase/migrations.
export const genders = { woman: 'Woman', man: 'Man', other: 'Non-binary or other' } as const
export const openTo = { woman: 'Women', man: 'Men', other: 'Non-binary and others' } as const
export const occupations = { student: 'I’m a student', professional: 'I’m working' } as const
export const flatStatuses = {
  need: 'I need a flat',
  have: 'I have a flat',
  either: 'Either, let’s look together',
} as const

export const habits = {
  sleep: {
    question: 'When do you sleep?',
    options: { early: 'Early bird', late: 'Night owl', flexible: 'It changes' },
  },
  food: {
    question: 'What do you eat?',
    options: { veg: 'Vegetarian', egg: 'Veg and eggs', nonveg: 'Non-vegetarian', vegan: 'Vegan', jain: 'Jain' },
  },
  smoking: { question: 'Do you smoke?', options: { no: 'No', outside: 'Only outside', yes: 'Yes' } },
  drinking: { question: 'Do you drink?', options: { no: 'No', sometimes: 'Sometimes', yes: 'Yes' } },
  cleanliness: {
    question: 'How clean do you keep your home?',
    options: { spotless: 'Spotless', tidy: 'Tidy enough', relaxed: 'Relaxed about it' },
  },
  guests: {
    question: 'How often do you have guests?',
    options: { rarely: 'Rarely', sometimes: 'Sometimes', often: 'Often' },
  },
} as const

export type Habit = keyof typeof habits
export const habitNames = Object.keys(habits) as Habit[]

export const languages = [
  'Hindi',
  'English',
  'Punjabi',
  'Haryanvi',
  'Bhojpuri',
  'Urdu',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Odia',
  'Assamese',
  'Nepali',
]
export const MAX_LANGUAGES = 8
export const MAX_AREAS = 5

export const sections = [
  { id: 'basics', icon: 'user', title: 'Let’s start with you', short: 'About you' },
  { id: 'work', icon: 'pencil', title: 'What do you do?', short: 'Study or work' },
  { id: 'lifestyle', icon: 'home', title: 'What are you like to live with?', short: 'Living together' },
  { id: 'search', icon: 'pin', title: 'What are you looking for?', short: 'The search' },
  { id: 'photo', icon: 'camera', title: 'Put a face to the name', short: 'Photo and bio' },
] as const satisfies readonly { id: string; icon: IconName; title: string; short: string }[]

export type SectionId = (typeof sections)[number]['id']

/** Chips for a profile. "No" says nothing on its own, so smoking and drinking get full words. */
export const habitChip = {
  sleep: habits.sleep.options,
  food: habits.food.options,
  smoking: { no: 'Non-smoker', outside: 'Smokes outside', yes: 'Smoker' },
  drinking: { no: 'Doesn’t drink', sometimes: 'Drinks sometimes', yes: 'Drinks' },
  cleanliness: { spotless: 'Spotless home', tidy: 'Tidy enough', relaxed: 'Relaxed about mess' },
  guests: { rarely: 'Rarely has guests', sometimes: 'Guests sometimes', often: 'Guests often' },
} as const satisfies { [K in Habit]: Record<keyof (typeof habits)[K]['options'], string> }

export const label = (options: Record<string, string>, value: string) => options[value] ?? value

export const showBudget = (min: number, max: number) => {
  const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`
  return min === max ? rupees(min) : `${rupees(min)} to ${rupees(max)}`
}

/** Fits on a card: ₹15k-20k */
export const shortBudget = (min: number, max: number) => {
  const thousands = (value: number) => `${Math.round(value / 100) / 10}`
  return min === max ? `₹${thousands(min)}k` : `₹${thousands(min)}k-${thousands(max)}k`
}
