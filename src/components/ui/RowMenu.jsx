import { useEffect, useId, useRef, useState } from "react"
import { MoreHorizontal } from "lucide-react"

/**
 * A small "More" menu for table rows: keeps rarely used and destructive actions
 * one click away instead of crowding every row. Keyboard: Enter/Space opens,
 * arrows move, Escape closes and returns focus to the button.
 *   items: [{ label, onClick, danger? }]
 */
export function RowMenu({ label = "More actions", items }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef(null)
  const button = useRef(null)
  const id = useId()

  useEffect(() => {
    if (!open) return undefined
    const first = wrap.current?.querySelector('[role="menuitem"]')
    first?.focus()
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false) }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [open])

  const onKeyDown = (e) => {
    const options = [...(wrap.current?.querySelectorAll('[role="menuitem"]') || [])]
    const i = options.indexOf(document.activeElement)
    if (e.key === "Escape") { setOpen(false); button.current?.focus() }
    if (e.key === "ArrowDown") { e.preventDefault(); options[(i + 1) % options.length]?.focus() }
    if (e.key === "ArrowUp") { e.preventDefault(); options[(i - 1 + options.length) % options.length]?.focus() }
  }

  return (
    <div ref={wrap} className="relative inline-block" onKeyDown={onKeyDown}>
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100">
        <MoreHorizontal aria-hidden="true" className="h-5 w-5" />
      </button>
      {open && (
        <div id={id} role="menu" className="absolute right-0 z-20 mt-1 min-w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" tabIndex={-1}
              onClick={() => { setOpen(false); it.onClick() }}
              className={`block w-full px-4 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 ${it.danger ? "text-red-700" : "text-gray-900"}`}>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
