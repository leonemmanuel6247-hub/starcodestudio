/* Script unique des sites générés par Star Code Studio.
   Le site et l'API visée sont injectés avant ce fichier :
   window.STARCODE_API (base de l'API, '' si même origine) et window.STARCODE_SITE (identifiant du site). */
(function () {
  'use strict';

  /* Menu de navigation sur écran étroit */
  document.querySelectorAll('.nav-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var nav = document.getElementById(btn.getAttribute('aria-controls') || 'nav-principale');
      if (!nav) return;
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* Formulaires : envoi vers /api/forms/:siteId (aucune clé dans la page). */
  function setNotice(form, text, ok) {
    var notice = form.querySelector('.notice');
    if (!notice) return;
    notice.textContent = text;
    notice.className = 'notice ' + (ok ? 'ok' : 'err');
  }

  document.querySelectorAll('form[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (value, key) { data[key] = String(value).trim(); });

      /* Piège à robots : le champ caché « website » doit rester vide. */
      if (data.website) {
        setNotice(form, 'Merci ! Votre message a bien été pris en compte.', true);
        form.reset();
        return;
      }

      var button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      setNotice(form, 'Envoi en cours…', true);

      var api = (window.STARCODE_API || '').replace(/\/+$/, '');
      var site = window.STARCODE_SITE || form.getAttribute('data-site') || 'site';
      var endpoint = api + '/api/forms/' + encodeURIComponent(site);

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
        .then(function (res) {
          if (!res.ok) {
            return res.json().catch(function () { return {}; }).then(function (body) {
              throw new Error(body && body.error ? body.error : 'Erreur ' + res.status);
            });
          }
          return res.json();
        })
        .then(function () {
          var isSignup = form.getAttribute('data-form') === 'signup';
          setNotice(form, isSignup ? '✅ Inscription envoyée ! Vous serez contacté très bientôt.' : '✅ Message envoyé ! Nous vous répondrons dans les meilleurs délais.', true);
          form.reset();
        })
        .catch(function (err) {
          setNotice(form, '❌ ' + (err && err.message ? err.message : 'Erreur — vérifiez votre connexion et réessayez.'), false);
        })
        .finally(function () {
          if (button) button.disabled = false;
        });
    });
  });
})();
