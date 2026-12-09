import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const styles: Record<Variant, string> = {
  primary: 'border-accent bg-accent text-on-accent hover:border-accent-deep hover:bg-accent-deep',
  secondary: 'border-fg bg-transparent hover:bg-fg hover:text-bg',
  ghost: 'border-transparent text-muted hover:bg-elevated hover:text-fg',
  danger: 'border-accent-deep text-accent-text hover:border-accent hover:bg-accent hover:text-on-accent',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const base =
  'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap border px-3.5 text-[12.5px] font-semibold tracking-[0.01em] transition-[background,color,border-color,transform] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50'

/** The same look on an anchor, for actions that leave the app instead of running code. */
export function buttonClass(variant: Variant = 'secondary', className = '') {
  return `${base} ${styles[variant]} ${className}`
}

export function Button({ variant = 'secondary', className = '', type = 'button', ...rest }: Props) {
  return <button type={type} className={buttonClass(variant, className)} {...rest} />
}

/** Square icon button with a hairline border, as used in toolbars and drawers. */
export function IconButton({ className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`inline-grid size-8 place-items-center border border-line bg-transparent transition-colors hover:border-fg hover:bg-fg hover:text-bg disabled:opacity-40 ${className}`}
      {...rest}
    />
  )
}

export const inputClass = 'h-9 w-full border border-line2 bg-surface px-3 text-[12.5px] text-fg'
