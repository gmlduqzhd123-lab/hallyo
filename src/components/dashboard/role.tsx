'use client'

import { createContext } from 'react'
import type { UserRole } from '@/types/database'

export const DashboardRole = createContext<UserRole | null | undefined>(undefined)
