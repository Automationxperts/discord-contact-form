(function () {
  'use strict';

  const script = document.currentScript;
  if (!script) {
    return;
  }

  // Resolve relative to the script so sub-path hosting (GitHub Pages) works too.
  const frameUrl = new URL('../index.html', script.src);
  frameUrl.searchParams.set('embed', '1');

  const title = script.dataset.title || '';
  const subtitle = script.dataset.subtitle || '';
  const subjects = script.dataset.subjects || '';

  if (title) {
    frameUrl.searchParams.set('title', title);
  }
  if (subtitle) {
    frameUrl.searchParams.set('subtitle', subtitle);
  }
  if (subjects) {
    frameUrl.searchParams.set('subjects', subjects);
  }

  const iframe = document.createElement('iframe');
  iframe.src = frameUrl.toString();
  iframe.title = title || 'Contact form';
  iframe.loading = 'lazy';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.style.display = 'block';
  iframe.style.width = '100%';
  iframe.style.maxWidth = script.dataset.maxWidth || '560px';
  iframe.style.height = `${Number(script.dataset.height) || 760}px`;
  iframe.style.margin = '0 auto';
  iframe.style.border = '0';
  iframe.style.colorScheme = 'dark';

  const target = script.dataset.target ? document.querySelector(script.dataset.target) : null;
  if (target) {
    target.replaceChildren(iframe);
  } else if (script.parentElement && script.parentElement !== document.head) {
    script.insertAdjacentElement('afterend', iframe);
  } else if (document.body) {
    document.body.appendChild(iframe);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      document.body.appendChild(iframe);
    });
  }

  window.addEventListener('message', function (event) {
    if (event.source !== iframe.contentWindow) {
      return;
    }

    const data = event.data;
    if (!data || data.type !== 'discord-contact-form:height') {
      return;
    }

    const height = Number(data.height);
    if (Number.isFinite(height) && height > 0) {
      iframe.style.height = `${Math.max(360, Math.ceil(height))}px`;
    }
  });
})();
