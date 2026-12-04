// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { beforeAll, expect, it } from 'vitest'
import PhotoGallery from '../components/media/PhotoGallery.vue'

beforeAll(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true, value(this: HTMLDialogElement) { this.open = true },
    })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true, value(this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')) },
    })
  }
})

const photos = ['/a.png', '/b.png', '/c.png']

it('abre la foto elegida en un modal en lugar de enlazar a otra pestaña', async () => {
  const view = mount(PhotoGallery, { props: { photos, name: 'Café' }, attachTo: document.body })
  expect(view.find('a').exists()).toBe(false)
  const thumbs = view.findAll('button.thumb')
  expect(thumbs).toHaveLength(3)
  expect(thumbs[1]!.attributes('aria-label')).toBe('Ver foto 2 de café en grande')
  await thumbs[1]!.trigger('click')
  const dialog = view.get<HTMLDialogElement>('dialog')
  expect(dialog.element.open).toBe(true)
  expect(dialog.get('figure img').attributes('src')).toBe('/b.png')
  expect(dialog.get('figcaption').text()).toBe('2 de 3')
  view.unmount()
})

it('recorre las fotos con botones y flechas, y da la vuelta al final', async () => {
  const view = mount(PhotoGallery, { props: { photos, name: 'Café' }, attachTo: document.body })
  await view.findAll('button.thumb')[2]!.trigger('click')
  const dialog = view.get('dialog')
  await dialog.get('button.next').trigger('click')
  expect(dialog.get('figure img').attributes('src')).toBe('/a.png')
  await dialog.trigger('keydown', { key: 'ArrowLeft' })
  expect(dialog.get('figure img').attributes('src')).toBe('/c.png')
  await dialog.get('button.close').trigger('click')
  expect((dialog.element as HTMLDialogElement).open).toBe(false)
  expect(dialog.find('figure').exists()).toBe(false)
  view.unmount()
})

it('con una sola foto no muestra navegación ni contador', async () => {
  const view = mount(PhotoGallery, { props: { photos: ['/a.png'], name: 'Café' }, attachTo: document.body })
  await view.get('button.thumb').trigger('click')
  expect(view.find('button.nav').exists()).toBe(false)
  expect(view.find('figcaption').exists()).toBe(false)
  view.unmount()
})
