'use strict';

/* Portfolio Ethan Lagneau — animations, navigation et formulaire n8n.
   IMPORTANT : remplacer la valeur de WEBHOOK_URL par l'URL de PRODUCTION du
   Webhook n8n seulement après avoir terminé et testé le workflow.
   Aucun secret ni clé API ne doit être ajouté ici : ce fichier est public. */
const WEBHOOK_URL = 'REMPLACER_PAR_URL_PRODUCTION';

(function () {
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.site-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.textContent = isOpen ? 'Fermer ✕' : 'Menu ☰';
    });
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animatedItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.10, rootMargin: '0px 0px -30px 0px' });
    animatedItems.forEach(el => observer.observe(el));
  } else {
    animatedItems.forEach(el => el.classList.add('visible'));
  }

  const slides = Array.from(document.querySelectorAll('.hero-slide'));
  const picks = Array.from(document.querySelectorAll('.slide-button'));
  if (slides.length) {
    let index = 0;
    let timer = null;
    const switchSlide = next => {
      index = (next + slides.length) % slides.length;
      slides.forEach((s, i) => { s.classList.toggle('active', i === index); s.setAttribute('aria-hidden', String(i !== index)); });
      picks.forEach((b, i) => { b.classList.toggle('active', i === index); b.setAttribute('aria-pressed', String(i === index)); });
    };
    const stop = () => { if (timer !== null) clearInterval(timer); timer = null; };
    const start = () => { stop(); if (!reducedMotion && !document.hidden) timer = setInterval(() => switchSlide(index + 1), 5500); };
    picks.forEach((button, i) => button.addEventListener('click', () => { switchSlide(i); start(); }));
    const hero = document.querySelector('.hero');
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', start);
    hero.addEventListener('focusin', stop);
    hero.addEventListener('focusout', event => { if (!hero.contains(event.relatedTarget)) start(); });
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    switchSlide(0);
    start();
  }

  /* Date de coaching facultative, sans date passée. */
  const dateField = document.querySelector('input[name="date_souhaitee"]');
  if (dateField) {
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateField.min = localDate;
  }

  const form = document.getElementById('portfolio-contact-form');
  if (!form) return;
  const sendButton = form.querySelector('button[type="submit"]');
  const responseBox = document.getElementById('form-response');
  const showResponse = (message, isError) => {
    responseBox.textContent = message; // sécurise l'affichage du contenu reçu
    responseBox.classList.add('visible');
    responseBox.classList.toggle('error', !!isError);
    responseBox.setAttribute('role', isError ? 'alert' : 'status');
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    responseBox.classList.remove('visible', 'error');

    if (!WEBHOOK_URL.startsWith('https://') || WEBHOOK_URL === 'REMPLACER_PAR_URL_PRODUCTION') {
      showResponse('Le formulaire sera bientôt disponible. Le workflow n8n doit d’abord être connecté : aucun message n’a été envoyé.', true);
      return;
    }

    const fields = ['nom', 'email', 'organisation', 'message', 'date_souhaitee', 'heure_souhaitee'];
    const data = new FormData(form);
    const body = new URLSearchParams();
    fields.forEach(name => body.append(name, String(data.get(name) || '')));
    sendButton.disabled = true;
    const originalText = sendButton.innerHTML;
    sendButton.textContent = 'Envoi en cours…';
    try {
      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        body: body // application/x-www-form-urlencoded ; sans en-tête personnalisé ni no-cors
      });
      let payload = {};
      try { payload = await response.json(); } catch (_) { /* réponse non JSON */ }

      if (response.status === 200 && payload.ok === true && typeof payload.reference === 'string') {
        const message = typeof payload.message === 'string' ? payload.message : 'Votre demande a bien été reçue.';
        showResponse(`${message} Référence : ${payload.reference}`, false);
        form.reset();
      } else if (response.status === 400) {
        showResponse(typeof payload.message === 'string' ? payload.message : 'Votre demande contient une information invalide.', true);
      } else {
        showResponse('L’envoi n’a pas pu être confirmé. Veuillez réessayer ultérieurement.', true);
      }
    } catch (_) {
      showResponse('Connexion au service indisponible. Vérifiez le lien du formulaire ou réessayez plus tard.', true);
    } finally {
      sendButton.disabled = false;
      sendButton.innerHTML = originalText;
    }
  });
})();
