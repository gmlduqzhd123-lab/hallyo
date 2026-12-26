import { createContext } from 'react'

export const initial = { name: '', grade: '', scroll: 0 }
export const ListState = createContext<{ filters: typeof initial; update: (filters: typeof initial) => void }>({
  filters: initial, update: () => {},
})
