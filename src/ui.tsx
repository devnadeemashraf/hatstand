// Shared controls. Menus, tabs, dialogs and tooltips are Radix primitives, so keyboard and screen reader behaviour is standard.
import { DropdownMenu as M, Tooltip as T } from 'radix-ui'
import { mark } from './brand.ts'
import { shapes, type IconName } from './icons.ts'
import { useGlide } from './live.ts'

export const Icon = ({ n, size = 20 }: { n: IconName; size?: number }) => (
  <svg
    className={`ic i-${n}`}
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth={30 / size}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    dangerouslySetInnerHTML={{ __html: shapes(n, size) }}
  />
)
export const Mark = ({ size = 24 }: { size?: number }) => (
  <span className="markbox" dangerouslySetInnerHTML={{ __html: mark(size) }} />
)
const mac = /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = mac ? '⌘' : 'Ctrl',
  ALT = mac ? '⌥' : 'Alt'
export const Keys = ({ k }: { k: string }) => (
  <span className="keys">
    {k.split(' ').map((x, i) => (
      <kbd key={i}>{x}</kbd>
    ))}
  </span>
)

export function Hint({
  label,
  keys,
  side,
  children,
}: {
  label: string
  keys?: string
  side?: 'top' | 'bottom' | 'left' | 'right'
  children: React.ReactNode
}) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content className="hint" side={side ?? 'bottom'} sideOffset={6} collisionPadding={8}>
          {label}
          {keys && <Keys k={keys} />}
        </T.Content>
      </T.Portal>
    </T.Root>
  )
}
type IconProps = React.ComponentProps<'button'> & {
  label: string
  keys?: string
  side?: 'top' | 'bottom' | 'left' | 'right'
}
/** An icon on its own always has a name for screen readers and a tooltip for everyone else. */
export const IconButton = ({ label, keys, side, className = '', children, ...rest }: IconProps) => (
  <Hint {...{ label, keys, side }}>
    <button type="button" aria-label={label} className={`icon ${className}`} {...rest}>
      {children}
    </button>
  </Hint>
)

export const Menu = M.Root,
  MenuTrigger = M.Trigger
export const MenuBody = ({
  children,
  align = 'start',
  width,
  onCloseAutoFocus,
}: {
  children: React.ReactNode
  align?: 'start' | 'end'
  width?: number
  onCloseAutoFocus?: (e: Event) => void
}) => (
  <M.Portal>
    <M.Content
      className="menu"
      data-keep
      align={align}
      sideOffset={4}
      collisionPadding={8}
      style={{ minWidth: width }}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {children}
    </M.Content>
  </M.Portal>
)
export const Item = ({
  icon,
  danger,
  keys,
  children,
  onSelect,
}: {
  icon?: React.ReactNode
  danger?: boolean
  keys?: string
  children: React.ReactNode
  onSelect: () => void
}) => (
  <M.Item className={`item ${danger ? 'danger' : ''}`} onSelect={onSelect}>
    {icon}
    <span>{children}</span>
    {keys && <Keys k={keys} />}
  </M.Item>
)
export const Rule = () => <M.Separator className="rule" />
export const MenuTitle = ({ children }: { children: React.ReactNode }) => (
  <M.Label className="menutitle">{children}</M.Label>
)
export const Choices = ({
  value,
  onChange,
  children,
}: {
  value: string
  onChange: (v: string) => void
  children: React.ReactNode
}) => (
  <M.RadioGroup value={value} onValueChange={onChange}>
    {children}
  </M.RadioGroup>
)
export const Choice = ({
  value,
  tag,
  note,
  children,
}: {
  value: string
  tag?: string
  note?: React.ReactNode
  children: React.ReactNode
}) => (
  <M.RadioItem className="item" value={value}>
    <i className="dot" data-tag={tag ?? 'none'} />
    <span>{children}</span>
    {note}
    <M.ItemIndicator className="tick">
      <Icon n="tick" size={16} />
    </M.ItemIndicator>
  </M.RadioItem>
)

/** Text that rolls to its new value, for counts that change while you work. */
export const Roll = ({ children }: { children: string }) => (
  <span className="roll">
    <span key={children}>{children}</span>
  </span>
)
/** A list whose selected row is marked by one highlight that glides between rows. */
export function Glide({ at, tag, children }: { at: string | null; tag?: string; children: React.ReactNode }) {
  const ref = useGlide<HTMLUListElement>(at)
  return (
    <ul className="rows-ui glide" data-tag={tag} ref={ref}>
      {children}
    </ul>
  )
}
