import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// Radix Select items cannot have value "". Use NONE_VALUE for an option that means
// "empty/all", and convert at the boundary so page state keeps using ''.
export const NONE_VALUE = '__none__'
export const toSelectValue = (value) =>
  value === '' || value === null || value === undefined ? NONE_VALUE : String(value)
export const fromSelectValue = (value) => (value === NONE_VALUE ? '' : value)
