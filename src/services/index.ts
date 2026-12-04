import { mockService } from './mock'
import { snapshotService } from './snapshot'
import { supabaseService } from './supabase'
import type { DataService } from './contracts'

export type DataMode = 'mock' | 'snapshot' | 'supabase'
const m = import.meta.env.VITE_DATA_MODE
export const dataMode: DataMode = m === 'supabase' || m === 'snapshot' ? m : 'mock'
const services: Record<DataMode, DataService> = { mock: mockService, snapshot: snapshotService, supabase: supabaseService }
export const dataService = services[dataMode]
export type { DataService } from './contracts'
