import { site } from '../config/site'
import { Icon } from './icon'

export function Logo() {
  return (
    <span className="logo inline-flex items-center gap-[7px]">
      <Icon name="home" className="logo-mark text-brand" />
      <b className="font-extrabold tracking-[-.035em]">{site.name}</b>
    </span>
  )
}
