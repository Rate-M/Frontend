<template>
  <div class="landing">
    <header class="landing-header" id="top">
      <RouterLink to="/" aria-label="Rate&amp;Rated"><img :src="logo" alt="Rate&amp;Rated Dating" /></RouterLink>
      <RouterLink class="pill sign-in" to="/login">Iniciar sesión</RouterLink>
    </header>
    <main>
      <section class="hero">
        <img :src="logo" class="hero-logo" alt="Rate&amp;Rated Dating" />
        <h1>Personas verificadas. Citas reales.<br /><em>Reseñas honestas</em></h1>
        <p>Cada match es con una persona de identidad verificada. Después de cada cita, ambos dejan una reseña privada para reconocer las buenas experiencias y evitar que las malas se repitan.</p>
        <div class="hero-actions">
          <RouterLink class="pill black" to="/registro">Crear cuenta</RouterLink>
          <RouterLink class="pill" :to="{ name: 'Landing', hash: '#how-it-works' }">Cómo funciona</RouterLink>
        </div>
      </section>

      <section id="about" class="about">
        <img :src="aboutPhoto" alt="Dos personas vestidas de negro" />
        <div>
          <p class="about-label">Acerca de Rate<span>&amp;</span>Rated</p>
          <h2>Citas con<br /><em>estándares.</em></h2>
          <p class="about-copy">Conocer a alguien debería sentirse emocionante y darte confianza.<br />Rate&amp;Rated es una nueva forma de conocer gente, conectar de verdad y compartir experiencias reales.<br />Saber con quién estás conectando hace toda la diferencia.</p>
        </div>
      </section>

      <section id="how-it-works" class="how">
        <div class="how-intro">
          <h2>Cómo<br /><em>funciona</em></h2>
          <div class="how-photo"><img :src="howPhoto" alt="Fotografías en blanco y negro de parejas" /></div>
        </div>
        <ol class="steps">
          <li v-for="(step, index) in steps" :key="step.title">
            <span>0{{ index + 1 }}</span>
            <h3>{{ step.title }}</h3>
            <p>{{ step.text }}</p>
          </li>
        </ol>
      </section>

      <section class="review">
        <p>La experiencia de dejar una reseña</p>
        <h2>Cada cita tiene una historia.<br /><em>¿Cuál es la tuya?</em></h2>
        <p class="review-copy">Las buenas conexiones merecen reconocimiento. Todas las experiencias merecen ser escuchadas.</p>
        <p class="review-end">Citas reales. Experiencias reales.</p>
      </section>

      <section id="join" class="join">
        <p>Sé parte de algo nuevo</p>
        <h2>Tu próximo capítulo<br /><em>empieza aquí.</em></h2>
        <p class="join-copy">Únete a la lista de espera y sé de las primeras personas en probar Rate&amp;Rated.</p>
        <RouterLink class="pill" to="/registro">Crear cuenta</RouterLink>
      </section>
    </main>
    <footer>
      <img :src="logo" class="footer-logo" alt="Rate&amp;Rated Dating" />
      <div class="footer-columns">
        <nav aria-label="Explorar">
          <strong>Explorar</strong>
          <RouterLink :to="{ name: 'Landing', hash: '#about' }">Acerca de Rate&amp;Rated</RouterLink>
          <RouterLink :to="{ name: 'Landing', hash: '#how-it-works' }">Cómo funciona</RouterLink>
          <RouterLink :to="{ name: 'Landing', hash: '#join' }">Únete a la lista de espera</RouterLink>
        </nav>
        <div><strong>Legal</strong><p>Aviso de privacidad</p><p>Términos del servicio</p><p>Normas de la comunidad</p></div>
        <div><strong>Síguenos</strong><p>Instagram ↗</p><p>TikTok ↗</p><p>Contacto ↗</p></div>
      </div>
      <p class="copyright">© 2026 Rate&amp;Rated. Todos los derechos reservados.</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import logo from '../assets/Logo Rate&Rated Dating con Corazones copy.png'

import aboutPhoto from '../assets/figma/cd7b4.png'
import howPhoto from '../assets/figma/986f6.png'

const steps = [
  { title: 'Verifica tu identidad', text: 'Crea tu perfil, verifica tu identidad y muéstrate tal como eres.' },
  { title: 'Haz match', text: 'Conoce gente nueva, encuentra a alguien con quien conectes y empieza a conversar.' },
  { title: 'Comparte tu historia', text: 'Después de tu cita, comparte tu experiencia con una reseña honesta y respetuosa.' },
]
</script>

<style scoped>
.landing { --red: #b6030b; color: #000; }
section[id] { scroll-margin-top: 69px; }
h1, h2 { font-family: var(--font-heading); font-weight: var(--rm-weight-strong); line-height: 1.15; }
h2 { font-size: clamp(44px, 5vw, 64px); }
em, .about-label span { color: var(--red); }
.landing-header {
  position: sticky;
  z-index: 2;
  top: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 69px;
  padding-inline: clamp(20px, 4.84vw, 62px) 22px;
  background: white;
  box-shadow: 0 4px 4px #0000000d;
}
.landing-header a:first-child { color: inherit; text-decoration: none; }
.landing-header img { display: block; width: clamp(108px, 16vw, 155px); max-height: 56px; object-fit: contain; }
.pill {
  display: inline-grid;
  place-items: center;
  min-height: 47px;
  width: 160px;
  max-width: 100%;
  padding: 8px;
  border: 1px solid var(--red);
  border-radius: 999px;
  background: var(--red);
  color: white;
  text-align: center;
  text-decoration: none;
  text-transform: uppercase;
  font-size: 12px;
  font-weight: var(--rm-weight-heading);
}
.pill:hover { filter: brightness(.88); color: white; }
.sign-in, .sign-in:hover { background: white; color: black; }
.black { background: black; border-color: black; }
.hero { min-height: clamp(550px, 59.6vw, 763px); padding: clamp(64px, 8.2vw, 105px) 20px 50px; text-align: center; }
.hero-logo { display: block; width: min(100%, 570px); height: auto; margin: 0 auto 28px; }
.hero h1 { font-size: 32px; }
.hero p { max-width: 435px; margin: 22px auto 30px; font-size: 12px; }
.hero-actions { display: flex; justify-content: center; gap: 10px; }
.about {
  min-height: clamp(580px, 65vw, 832px);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  padding-top: clamp(55px, 7.2vw, 92px);
  text-align: center;
}
.about img { display: block; width: 81%; margin-inline: auto; }
.about > div { grid-column: 2; }
.about-label { font-size: clamp(24px, 2.8vw, 36px); font-weight: var(--rm-weight-heading); text-transform: uppercase; }
.about h2 { margin-top: clamp(48px, 6vw, 78px); }
.about-copy { width: min(86%, 406px); margin: clamp(42px, 6.4vw, 82px) auto; font-size: clamp(16px, 1.875vw, 24px); }
.how { min-height: clamp(620px, 65vw, 832px); padding: clamp(52px, 7.65vw, 98px) 4% 64px; }
.how-intro { display: grid; grid-template-columns: 42% 58%; align-items: center; }
.how h2 { text-align: center; font-size: clamp(55px, 7.5vw, 96px); text-transform: uppercase; }
.how-photo { position: relative; isolation: isolate; padding-right: 6%; }
.how-photo::before { content: ''; position: absolute; inset: 12% 0 12% 76%; background: var(--red); z-index: -1; }
.how-photo img { display: block; width: 100%; }
.steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6%; max-width: 900px; list-style: none; margin: -3% 0 0 2%; position: relative; }
.steps span { display: block; border-bottom: 1px solid var(--red); padding-bottom: 12px; color: var(--red); font-weight: var(--rm-weight-strong); }
.steps h3 { margin: 8px 0; font-size: 20px; }
.steps p { max-width: 215px; }
.review, footer { color: white; background: black; }
.review { min-height: 416px; padding: 54px 24px 38px; }
.review h2 { margin-top: 14px; font-size: 48px; }
.review > p, .join > p { text-transform: uppercase; }
.review .review-copy { margin-top: 30px; font-size: 20px; text-transform: none; }
.review-end { border-top: 3px solid var(--red); margin-top: 36px; padding-top: 36px; }
.join { min-height: 555px; padding: 90px 20px; text-align: center; }
.join h2 { margin-top: 10px; }
.join .join-copy { margin: 18px auto 50px; font-size: 14px; text-transform: none; color: #5c5959; }
.join .pill { width: 259px; }
footer { min-height: 333px; padding: 24px 4% 18px; font-size: 12px; }
.footer-logo { display: block; width: min(100%, 190px); height: auto; filter: brightness(0) invert(1); }
.footer-columns { display: flex; flex-wrap: wrap; gap: 18px clamp(25px, 12vw, 155px); line-height: 30px; margin-top: 12px; }
.footer-columns strong { text-transform: uppercase; }
.footer-columns a { display: block; color: white; text-decoration: none; }
.footer-columns a:hover { text-decoration: underline; }
.copyright { border-top: 1px solid #555; text-align: center; padding-top: 22px; margin-top: 24px; color: #a09a9a; font-size: 10px; }
@media (max-width: 680px) {
  .hero-logo { margin-bottom: 24px; }
  .hero { min-height: auto; padding-bottom: 90px; }
  .about, .how-intro, .steps { grid-template-columns: 1fr; }
  .about > div { grid-column: auto; padding-top: 20px; }
  .about img { max-width: 430px; }
  .about h2, .about-copy { margin-top: 24px; }
  .how-intro { gap: 20px; }
  .steps { gap: 24px; margin: 24px 0 0; }
  .steps p { max-width: none; }
}
</style>
