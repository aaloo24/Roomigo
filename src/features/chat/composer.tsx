import { motion } from 'framer-motion'
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Icon } from '../../components/icon'
import { MAX_LENGTH } from './api'

const emoji = [...'😀😂😊😉😍🤩😎🤗🤔😅🙈😴😢😮🙌👏👍👎👋🙏🤝💪🎉✨🔥🧡🏠🔑🪑🧹🍳🍕☕🎧📚🚇']

type Props = { name: string; onSend: (body: string) => void }

export function Composer({ name, onSend }: Props) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [body, setBody] = useState('')
  const [hasEmoji, setHasEmoji] = useState(false)

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (!body.trim()) return
    onSend(body.trim())
    setBody('')
    setHasEmoji(false)
    input.current?.focus()
  }

  const onKey = (event: KeyboardEvent) => {
    // On a phone's keyboard, Enter makes a new line. While choosing a word in Hindi and other scripts, it picks the word.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    if (matchMedia('(pointer: coarse)').matches) return
    submit(event)
  }

  const add = (one: string) => {
    const { selectionStart: start, selectionEnd: end } = input.current!
    if (body.length - (end - start) + one.length > MAX_LENGTH) return
    setBody(body.slice(0, start) + one + body.slice(end))
    requestAnimationFrame(() => input.current?.setSelectionRange(start + one.length, start + one.length))
  }

  return (
    <form
      onSubmit={submit}
      className="border-t border-[#f3e4dc] px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-5"
    >
      {hasEmoji && (
        <div
          role="group"
          aria-label="Emoji"
          className="mb-3 grid max-h-44 grid-cols-[repeat(auto-fill,minmax(44px,1fr))] overflow-y-auto rounded-3xl bg-white p-2"
        >
          {emoji.map((one) => (
            <button
              key={one}
              type="button"
              onClick={() => add(one)}
              className="hover:bg-cream grid h-11 cursor-pointer place-items-center rounded-xl text-2xl"
            >
              {one}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-end gap-2.5">
        <div className="has-[textarea:focus]:outline-brand flex min-h-[54px] min-w-0 flex-1 items-end rounded-[27px] bg-white pl-5 shadow-[0_10px_26px_-14px_rgba(150,70,30,.4)] has-[textarea:focus]:outline-2">
          <textarea
            ref={input}
            rows={1}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={onKey}
            maxLength={MAX_LENGTH}
            placeholder="Type a message..."
            aria-label={`Message to ${name}`}
            className="field-sizing-content max-h-36 min-w-0 flex-1 resize-none bg-transparent py-[15px] text-base leading-6 outline-0 placeholder:text-[#6f6872]"
          />
          <button
            type="button"
            onClick={() => setHasEmoji(!hasEmoji)}
            aria-expanded={hasEmoji}
            aria-label="Emoji"
            className="grid h-[54px] w-14 flex-none cursor-pointer place-items-center rounded-full"
          >
            <Icon name="smile" className="size-7" />
          </button>
        </div>
        <button
          type="submit"
          disabled={!body.trim()}
          aria-label="Send"
          className="btn bg-brand grid size-[54px] flex-none cursor-pointer place-items-center rounded-full text-white shadow-[0_10px_20px_-8px_rgba(254,92,6,.7)] disabled:cursor-default disabled:opacity-60"
        >
          <motion.span whileTap={{ x: 14, y: -10, scale: 0.7 }} transition={{ type: 'spring', stiffness: 300 }}>
            <Icon name="send" className="size-7" />
          </motion.span>
        </button>
      </div>
    </form>
  )
}
