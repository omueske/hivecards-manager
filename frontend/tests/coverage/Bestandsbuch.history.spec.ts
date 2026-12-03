import { vi, describe, it, expect, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'

const activeEntry = {
  id: 'b1',
  sequenceNo: 1,
  applicationDate: '2026-03-01',
  medicineName: 'Oxalsäure',
  revisions: [
    { changedAt: '2026-03-02T10:00:00.000Z', source: 'manual', changes: { amount: { from: '10 ml', to: '20 ml' } } },
  ],
}
const deletedEntry = {
  id: 'b2',
  sequenceNo: 2,
  applicationDate: '2026-03-05',
  deletedAt: '2026-03-06T08:00:00.000Z',
  deletedReason: 'manual',
  revisions: [],
}

vi.mock('../../src/api-client/services/DefaultService', () => {
  const DefaultService = {
    getApiV1Bestandsbuch: vi.fn(async (_year?: number, _hiveId?: string, includeDeleted?: boolean) =>
      includeDeleted ? [activeEntry, deletedEntry] : [activeEntry],
    ),
    getApiV1BestandsbuchYears: vi.fn().mockResolvedValue([2026]),
    getApiV1Hives: vi.fn().mockResolvedValue({ items: [] }),
    getApiV1Apiaries: vi.fn().mockResolvedValue([]),
    getApiV1TreatmentAgents: vi.fn().mockResolvedValue([]),
    getApiV1UsersMe: vi.fn().mockResolvedValue({ username: 'Imker' }),
  }
  return { DefaultService }
})

import Bestandsbuch from '../../src/pages/Bestandsbuch.vue'

const flush = async () => {
  await new Promise((r) => setTimeout(r, 0))
  await Promise.resolve()
}

describe('Bestandsbuch.vue – deleted entries and history', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('hides deleted entries by default and loads them when the toggle is on', async () => {
    const { DefaultService } = await import('../../src/api-client/services/DefaultService')
    const wrapper = shallowMount(Bestandsbuch as any, { global: { plugins: [createPinia()] } })
    await flush()
    const vm = wrapper.vm as any
    expect(vm.entries.map((e: any) => e.id)).toEqual(['b1'])

    vm.showDeleted = true
    await vm.loadEntries()
    expect(DefaultService.getApiV1Bestandsbuch).toHaveBeenLastCalledWith(expect.any(Number), undefined, true)
    expect(vm.entries.map((e: any) => e.id)).toEqual(['b1', 'b2'])
  })

  it('opens the history dialog and formats changes', async () => {
    const wrapper = shallowMount(Bestandsbuch as any, { global: { plugins: [createPinia()] } })
    await flush()
    const vm = wrapper.vm as any

    vm.openHistory(activeEntry)
    expect(vm.historyDialogVisible).toBe(true)
    expect(vm.historyEntry.id).toBe('b1')
    expect(vm.fieldLabel('amount')).toBe('Applied amount')
    expect(vm.fieldLabel('unknownField')).toBe('unknownField')
    expect(vm.formatValue(null)).toBe('–')
    expect(vm.formatValue('20 ml')).toBe('20 ml')
    expect(vm.formatDateTime('2026-03-02T10:00:00.000Z')).toContain('2026')
  })
})
