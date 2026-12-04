import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'

async function capture(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(name + '.png')
  await page.screenshot({ path })
  await info.attach(name, { path, contentType: 'image/png' })
}

async function signIn(page: Page, account: string) {
  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill(account + '@example.test')
  await page.getByLabel('Contraseña', { exact: true }).fill('Pruebas-RateM-2026!')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).not.toHaveURL(/\/login$/)
}

test('soporte aprueba una solicitud y habilita el acceso al perfil', async ({ page, browser }, info) => {
  await page.goto('/confirmar-correo/' + 'a'.repeat(64))
  await expect(page).toHaveURL(/\/verificacion$/)
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
  await signIn(page, 'solicitud')
  await expect(page).toHaveURL(/\/verificacion$/)
  await expect(page.getByRole('button', { name: 'Consultar mi verificación' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Solicitar verificación' }).click()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Empezar' }).click()
  await page.getByRole('radio', { name: /INE/ }).check()
  await page.getByRole('button', { name: 'Continuar' }).click()
  for (const field of ['Frente', 'Reverso', 'selfie']) {
    await expect(page.getByRole('heading', { name: new RegExp(field, 'i') })).toBeVisible()
    if (field === 'selfie') {
      await expect(page.getByRole('button', { name: 'Subir una foto' })).toHaveCount(0)
      await expect(page.locator('input[type=file]')).toHaveCount(0)
      await page.getByRole('button', { name: 'Abrir cámara' }).click()
      await expect.poll(() => page.locator('video').evaluate((video) => (video as HTMLVideoElement).videoWidth)).toBeGreaterThan(0)
      await page.getByRole('button', { name: 'Tomar foto' }).click()
    } else {
      await expect(page.getByRole('button', { name: 'Subir una foto' })).toBeVisible()
      await page.locator('input[type=file]').setInputFiles('src/assets/logo.png')
    }
    await page.getByRole('button', { name: 'Usar esta foto' }).click()
  }
  await page.getByRole('button', { name: 'Enviar para verificar' }).click()
  await expect(page.getByRole('status')).toContainText('Soporte recibió tu solicitud')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Consultar mi verificación' })).toBeVisible()
  const timeline = page.getByRole('list', { name: 'Estado de la verificación' })
  await expect(timeline).toHaveCount(0)
  await page.getByRole('button', { name: 'Consultar mi verificación' }).click()
  await expect(timeline.locator('[aria-current=step]')).toHaveText(/En revisión/)
  await expect(page.getByRole('button', { name: 'Consultar mi verificación' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Solicitar verificación' })).toHaveCount(0)
  await capture(page, info, 'solicitud')

  const staff = await browser.newPage()
  try {
    await signIn(staff, 'soporte')
    await staff.getByRole('button', { name: 'Verificaciones' }).click()
    await staff.getByRole('button', { name: 'Abrir acciones' }).click()
    await expect(staff.getByRole('img', { name: 'Frente del documento' })).toBeVisible()
    await expect(staff.getByRole('img', { name: 'Reverso del documento' })).toBeVisible()
    await expect(staff.getByRole('img', { name: 'Selfie' })).toBeVisible()
    await staff.getByLabel('Acción').selectOption('approved')
    await staff.getByLabel('Motivo').fill('Identidad y mayoría de edad comprobadas en la prueba.')
    await capture(staff, info, 'decision-soporte')
    await staff.getByRole('button', { name: 'Guardar decisión' }).click()
    await expect(staff.getByRole('listitem').getByText('Aprobado', { exact: true })).toBeVisible()
    await staff.getByRole('button', { name: 'Ver detalle' }).click()
    const detail = staff.getByRole('dialog', { name: 'Detalle de la verificación' })
    await expect(detail.getByText('Identidad y mayoría de edad comprobadas en la prueba.')).toBeVisible()
    await expect(detail.getByRole('img', { name: 'Frente del documento' })).toBeVisible()
    await expect(detail.getByRole('img', { name: 'Reverso del documento' })).toBeVisible()
    await expect(detail.getByRole('button', { name: 'Guardar decisión' })).toHaveCount(0)
    await detail.getByRole('button', { name: 'Cerrar', exact: true }).click()
    await staff.getByRole('button', { name: 'Ver detalle' }).click()
    await expect(detail.getByRole('img', { name: 'Frente del documento' })).toBeVisible()
  } finally {
    await staff.close()
  }

  await expect(timeline.locator('[aria-current=step]')).toHaveText(/Aprobada/, { timeout: 12000 })
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/perfil\/crear$/)
})

test('dos personas registran asistencia GPS y publican sus reseñas', async ({ browser }, info) => {
  const options = {
    permissions: ['geolocation'],
    geolocation: { latitude: 25.54, longitude: -103.44, accuracy: 15 },
  }
  const first = await browser.newPage(options)
  const second = await browser.newPage(options)
  try {
    await Promise.all([first, second].map((page) => page.route('https://www.openstreetmap.org/**', (route) => route.abort())))
    for (const [index, page] of [first, second].entries()) {
      await signIn(page, index === 0 ? 'cita-a' : 'cita-b')
      if (index === 1) {
        await expect(page).toHaveURL(/\/perfil\/crear$/)
        await page.locator('input[type=file]').setInputFiles('src/assets/logo.png')
        await page.getByLabel('Nombre para mostrar').fill('Segunda cuenta de prueba')
        await page.getByLabel('Fecha de nacimiento').fill('1995-05-01')
        await page.locator('input[name=pf-looking-for]').first().check()
        await page.getByRole('group', { name: 'Me interesan' }).getByRole('checkbox').first().check()
        await page.locator('#pf-terms').check()
        await page.getByRole('button', { name: 'Crear perfil' }).click()
        await expect(page.getByRole('heading', { name: '¡Tu perfil está listo!' })).toBeVisible()
      }
      if (index === 0) {
        await page.goto('/lugares', { waitUntil: 'domcontentloaded' })
        await page.getByRole('button', { name: 'Cerca de mí' }).click()
        await expect(page.getByRole('heading', { name: 'Café de prueba' })).toBeVisible()
        await expect(page.getByTitle('Ubicación del lugar en OpenStreetMap')).toHaveAttribute(
          'src', /^https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?/,
        )
        await expect(page.getByRole('link', { name: 'Invitar aquí' })).toHaveAttribute('href', /lugar=[a-f0-9]{24}/)
        await page.getByText('Proponer un lugar', { exact: true }).click()
        await page.getByLabel('Nombre', { exact: true }).fill('Lugar pendiente')
        await page.getByLabel('Dirección', { exact: true }).fill('Dirección de prueba, Torreón')
        await expect(page.getByLabel('Latitud')).toHaveCount(0)
        await page.route('**/api/places/address-search', (route) => route.fulfill({
          json: { results: [{ label: 'Dirección de prueba, Torreón', latitude: 25.54, longitude: -103.44 }] },
        }))
        await page.getByRole('button', { name: 'Buscar dirección' }).click()
        await expect(page.getByText('Ubicación encontrada')).toBeVisible()
        await expect(page.getByRole('link', { name: 'Ver punto en el mapa' })).toHaveAttribute('href', /mlat=25.54/)
        await page.getByRole('button', { name: 'Enviar a Soporte' }).click()
        await expect(page.getByText(/Lugar enviado/)).toBeVisible()
        await expect(page.getByRole('heading', { name: 'Lugar pendiente' })).toHaveCount(0)
      }
      await page.goto('/citas')
      await page.context().grantPermissions(['geolocation'], { origin: new URL(page.url()).origin })
      await page.context().setGeolocation(options.geolocation)
      await page.getByRole('tab', { name: 'Confirmadas' }).click()
      await page.getByRole('button', { name: 'Autorizar y verificar ubicación' }).click()
      if (index === 0) await expect(page.getByText(/Tu asistencia quedó registrada/)).toBeVisible()
    }
    await expect(second.getByText('Asistencia confirmada por ubicación.')).toBeVisible()
    await first.getByRole('button', { name: 'Actualizar asistencia' }).click()
    await expect(first.getByText('Asistencia confirmada por ubicación.')).toBeVisible()
    await capture(first, info, 'asistencia-gps')

    for (const [index, page] of [first, second].entries()) {
      await page.getByLabel('Calificación').selectOption(index === 0 ? '5' : '4')
      await page.getByLabel('Comentario (opcional)').fill(index === 0 ? 'Muy puntual' : '<strong>Buena conversación</strong>')
      await page.getByRole('button', { name: 'Enviar reseña' }).click()
      if (index === 0) await expect(page.getByText(/reseña sigue privada/)).toBeVisible()
    }
    await expect(second.getByText('Muy puntual')).toBeVisible()
    await first.getByRole('button', { name: 'Actualizar reseñas' }).click()
    await expect(first.getByText('<strong>Buena conversación</strong>', { exact: true })).toBeVisible()
    await expect(first.locator('.review strong')).toHaveCount(0)
    await capture(first, info, 'resenas-publicadas')
  } finally {
    await first.close()
    await second.close()
  }
})


test('el catálogo permite buscar un lugar lejano y elegirlo para una cita', async ({ page }) => {
  await page.route('https://www.openstreetmap.org/**', (route) => route.abort())
  await signIn(page, 'cita-a')
  await page.goto('/lugares', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Cerca de mí' }).click()
  await expect(page.getByRole('heading', { name: 'Café de prueba' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Mirador lejano/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Todo el catálogo' }).click()
  await page.getByRole('searchbox', { name: 'Buscar lugares' }).fill('nuevo leon')
  await page.getByRole('button', { name: /Mirador lejano/ }).click()
  await expect(page.getByRole('heading', { name: 'Mirador lejano' })).toBeVisible()
  await expect(page.getByTitle('Ubicación del lugar en OpenStreetMap')).toHaveAttribute('src', /marker=25.68%2C-100.31/)
  await page.getByRole('link', { name: 'Invitar aquí' }).click()
  await expect(page.getByRole('button', { name: /Mirador lejano/ })).toBeVisible()
})

test('Soporte comprueba el marcador y publica un lugar con fotos', async ({ page, browser }) => {
  await page.route('https://www.openstreetmap.org/**', (route) => route.abort())
  await signIn(page, 'soporte')
  await page.getByRole('button', { name: 'Lugares', exact: true }).click()
  const existing = page.getByRole('listitem').filter({ hasText: 'Mirador lejano' })
  await existing.getByRole('button', { name: 'Abrir acciones' }).click()
  await expect(page.getByTitle('Mapa del lugar en revisión')).toHaveAttribute('src', /marker=25.68%2C-100.31/)
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar', exact: true }).click()
  await existing.getByRole('button', { name: 'Agregar fotos', exact: true }).click()
  const photos = page.getByRole('dialog', { name: 'Mirador lejano' })
  await photos.getByLabel('Agregar fotos del lugar').setInputFiles('src/assets/logo.png')
  await photos.getByRole('button', { name: 'Guardar fotos' }).click()
  await expect(page.getByText('Fotos agregadas al lugar.')).toBeVisible()


  await page.route('**/api/moderation/places/address-search', (route) => route.fulfill({
    json: { results: [{ label: 'Avenida de prueba, Torreón', latitude: 25.54, longitude: -103.44 }] },
  }))
  await page.getByRole('button', { name: 'Agregar lugar' }).click()
  const form = page.getByRole('dialog', { name: 'Agregar lugar al catálogo' })
  await form.getByLabel('Nombre', { exact: true }).fill('Lugar con foto de prueba')
  await form.getByLabel('Dirección', { exact: true }).fill('Avenida de prueba, Torreón')
  await form.getByRole('button', { name: 'Buscar dirección' }).click()
  await expect(form.getByTitle('Mapa de la ubicación que se va a publicar')).toHaveAttribute('src', /marker=25.54%2C-103.44/)
  await form.getByLabel('Fotos del lugar (opcional)').setInputFiles('src/assets/logo.png')
  await expect(form.getByRole('img', { name: 'Vista previa de la foto 1' })).toBeVisible()
  await form.getByRole('button', { name: 'Publicar lugar' }).click()
  await expect(page.getByText('Lugar con foto de prueba ya está en el catálogo.')).toBeVisible()

  const member = await browser.newPage()
  try {
    await member.route('https://www.openstreetmap.org/**', (route) => route.abort())
    await signIn(member, 'cita-a')
    await member.goto('/lugares', { waitUntil: 'domcontentloaded' })
    await member.getByRole('button', { name: /Lugar con foto de prueba/ }).click()
    const photo = member.getByRole('img', { name: 'Foto 1 de Lugar con foto de prueba' })
    await expect(photo).toBeVisible()
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    const pagesBefore = member.context().pages().length
    await member.getByRole('button', { name: 'Ver foto 1 de lugar con foto de prueba en grande' }).click()
    const viewer = member.getByRole('dialog', { name: 'Fotos de Lugar con foto de prueba' })
    await expect(viewer.getByRole('img', { name: 'Foto 1 de Lugar con foto de prueba' })).toBeVisible()
    expect(member.context().pages()).toHaveLength(pagesBefore)
    await member.keyboard.press('Escape')
    await expect(viewer).toBeHidden()
  } finally {
    await member.close()
  }
})

async function openChatPair(browser: Browser) {
  const sender = await browser.newPage()
  const recipient = await browser.newPage()
  await signIn(sender, 'cita-a')
  await sender.goto('/chats')
  await sender.locator('a[href^="/chat/"]').first().click()
  await expect(sender).toHaveURL(/\/chat\/[a-f0-9]{24}$/)
  await expect(sender.getByRole('button', { name: 'Adjuntar foto' })).toBeEnabled()

  await signIn(recipient, 'cita-b')
  // Si la prueba corre sola, la segunda cuenta todavía no tiene perfil y la app pide crearlo.
  if (/\/perfil\/crear$/.test(recipient.url())) {
    await recipient.locator('input[type=file]').setInputFiles('src/assets/logo.png')
    await recipient.getByLabel('Nombre para mostrar').fill('Segunda cuenta de prueba')
    await recipient.getByLabel('Fecha de nacimiento').fill('1995-05-01')
    await recipient.locator('input[name=pf-looking-for]').first().check()
    await recipient.getByRole('group', { name: 'Me interesan' }).getByRole('checkbox').first().check()
    await recipient.locator('#pf-terms').check()
    await recipient.getByRole('button', { name: 'Crear perfil' }).click()
    await expect(recipient.getByRole('heading', { name: '¡Tu perfil está listo!' })).toBeVisible()
  }
  await recipient.goto(sender.url())
  await expect(recipient.getByRole('button', { name: 'Adjuntar foto' })).toBeEnabled()

  return { sender, recipient }
}

test('una persona envía una foto en el chat y su match la recibe', async ({ browser }) => {
  const { sender, recipient } = await openChatPair(browser)
  try {
    await sender.locator('form.composer input[type=file]').setInputFiles('src/assets/logo.png')
    await expect(sender.getByRole('img', { name: 'Foto que vas a enviar' })).toBeVisible()
    await sender.getByRole('textbox', { name: 'Mensaje' }).fill('Mira esta foto')
    await sender.getByRole('button', { name: 'Enviar foto' }).click()

    const sent = sender.getByRole('img', { name: 'Foto que enviaste' })
    await expect(sent).toBeVisible()
    await expect.poll(() => sent.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await expect(sender.getByRole('img', { name: 'Foto que vas a enviar' })).toHaveCount(0)

    const received = recipient.getByRole('img', { name: /^Foto de / }).first()
    await expect(received).toBeVisible()
    await expect.poll(() => received.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await expect(recipient.getByText('Mira esta foto')).toBeVisible()
    await recipient.getByRole('button', { name: /^Ver foto de .* en grande$/ }).first().click()
    await expect(recipient.getByRole('dialog', { name: /^Foto de / })).toBeVisible()
    await recipient.getByRole('button', { name: 'Cerrar foto' }).click()

    await recipient.goto('/chats')
    await expect(recipient.getByText('📷 Mira esta foto')).toBeVisible()
  } finally {
    await sender.close()
    await recipient.close()
  }
})

test('una foto de una vez solo se puede abrir una vez', async ({ browser }) => {
  const { sender, recipient } = await openChatPair(browser)
  try {
    await sender.locator('form.composer input[type=file]').setInputFiles('src/assets/logo.png')
    await sender.getByRole('button', { name: 'Ver una vez' }).click()
    await expect(sender.getByRole('button', { name: 'Ver una vez' })).toHaveAttribute('aria-pressed', 'true')
    await sender.getByRole('button', { name: 'Enviar foto' }).click()
    await expect(sender.getByText('Foto de una vez · Enviada').last()).toBeVisible()
    await expect(sender.getByRole('img', { name: 'Foto de una vez' })).toHaveCount(0)

    const open = recipient.getByRole('button', { name: 'Ver foto · una vez' })
    await expect(open).toBeVisible()
    await open.click()
    const viewer = recipient.getByRole('dialog', { name: 'Foto de una vez' })
    const image = viewer.getByRole('img', { name: 'Foto de una vez' })
    await expect(image).toBeVisible()
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    await viewer.getByRole('button', { name: 'Cerrar foto' }).click()
    await expect(recipient.getByRole('button', { name: 'Ver foto · una vez' })).toHaveCount(0)
    await expect(recipient.getByText('Foto abierta')).toBeVisible()
    await expect(sender.getByText('Foto de una vez · Abierta')).toBeVisible()

    await recipient.reload()
    await expect(recipient.getByText('Foto abierta')).toBeVisible()
    await expect(recipient.getByRole('button', { name: 'Ver foto · una vez' })).toHaveCount(0)
  } finally {
    await sender.close()
    await recipient.close()
  }
})
