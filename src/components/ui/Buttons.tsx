import type { ButtonHTMLAttributes } from 'react'

import { buttonClass, type Variant } from './buttonStyles'
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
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
