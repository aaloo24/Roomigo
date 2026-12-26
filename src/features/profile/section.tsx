import { BasicsForm } from './basics-form'
import { LifestyleForm } from './lifestyle-form'
import type { SectionId } from './options'
import { PhotoForm } from './photo-form'
import { SearchForm } from './search-form'
import type { SectionProps } from './section-form'
import { WorkForm } from './work-form'

const forms = {
  basics: BasicsForm,
  work: WorkForm,
  lifestyle: LifestyleForm,
  search: SearchForm,
  photo: PhotoForm,
}

export function Section({ id, ...props }: SectionProps & { id: SectionId }) {
  const Form = forms[id]
  return <Form {...props} />
}
