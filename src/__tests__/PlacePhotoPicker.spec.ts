// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import PlacePhotoPicker from '../components/places/PlacePhotoPicker.vue'

beforeEach(() => {
  let next = 0
  vi.stubGlobal('URL', Object.assign(URL, {
    createObjectURL: vi.fn(() => `blob:preview-${++next}`),
    revokeObjectURL: vi.fn(),
  }))
})
afterEach(() => vi.unstubAllGlobals())

function photo(name: string, type = 'image/png', size = 1024) {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

function mountPicker(limit = 3, disabled = false) {
  const view = mount(PlacePhotoPicker, {
    attachTo: document.body,
    props: { modelValue: [] as File[], limit, label: 'Fotos del lugar (opcional)', disabled },
  })
  return view
}

async function choose(view: ReturnType<typeof mount>, files: File[]) {
  const input = view.get('input[type="file"]')
  Object.defineProperty(input.element, 'files', { configurable: true, value: files })
  await input.trigger('change')
}

it('oculta el control nativo y conserva la selección múltiple accesible', () => {
  const view = mountPicker()
  const input = view.get<HTMLInputElement>('input[type="file"]')
  expect(input.element.multiple).toBe(true)
  expect(input.element.accept).toBe('image/jpeg,image/png')
  expect(input.classes()).toContain('picker-input')
  expect(input.element.labels?.[0]?.querySelector('.picker-title')?.textContent).toBe('Fotos del lugar (opcional)')
  expect(view.get('.picker-button').text()).toBe('Elegir fotos')
  expect(view.get('.picker-status').text()).toBe('Ninguna foto seleccionada')
  expect(input.attributes('aria-describedby')).toBe(view.get('small').attributes('id'))
  view.unmount()
})

it('muestra el resumen y las vistas previas de las fotos válidas', async () => {
  const view = mountPicker()
  await choose(view, [photo('a.png'), photo('b.jpg', 'image/jpeg')])
  expect(view.emitted('update:modelValue')?.at(-1)?.[0]).toHaveLength(2)
  await view.setProps({ modelValue: [photo('a.png'), photo('b.jpg', 'image/jpeg')] })
  expect(view.get('.picker-status').text()).toBe('2 fotos seleccionadas')
  expect(view.get('.picker-button').text()).toBe('Cambiar fotos')
  expect(view.findAll('.previews img')).toHaveLength(2)
  view.unmount()
})

it.each([
  ['más fotos que el límite', [photo('a.png'), photo('b.png')]],
  ['un formato no permitido', [photo('a.gif', 'image/gif')]],
  ['una foto de más de 5 MB', [photo('a.png', 'image/png', 5 * 1024 * 1024 + 1)]],
])('rechaza %s', async (_, files) => {
  const view = mountPicker(1)
  await choose(view, files)
  expect(view.emitted('update:modelValue')?.at(-1)?.[0]).toEqual([])
  expect(view.get('[role="alert"]').text()).toContain('Revisa la cantidad')
  view.unmount()
})

it('deshabilita el input cuando el panel está ocupado', () => {
  const view = mountPicker(3, true)
  expect(view.get<HTMLInputElement>('input[type="file"]').element.disabled).toBe(true)
  expect(view.get('.picker').classes()).toContain('disabled')
  view.unmount()
})
