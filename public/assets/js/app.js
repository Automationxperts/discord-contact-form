(function () {
  'use strict';

  const DEFAULT_SUBJECTS = [
    'General Inquiry',
    'Technical Support',
    'Billing',
    'Sales',
    'Feedback',
    'Bug Report',
    'Partnership',
    'Other'
  ];

  const config = window.APP_CONFIG || {};
  const configuredEndpoint = typeof config.contactEndpoint === 'string' ? config.contactEndpoint.trim() : '';
  const isGitHubPages = /\.github\.io$/i.test(window.location.hostname);
  const params = new URLSearchParams(window.location.search);
  const isEmbedMode = params.get('embed') === '1';

  // Netlify serves the function on the same origin. GitHub Pages has no
  // serverless runtime, so its build sets contactEndpoint to the Netlify URL.
  const contactEndpoint = configuredEndpoint || (window.location.protocol === 'file:'
    ? 'http://localhost:8888/.netlify/functions/contact'
    : '/.netlify/functions/contact');

  const form = document.getElementById('contactForm');
  const statusArea = document.getElementById('formStatus');
  const submitButton = document.getElementById('submitButton');
  const resetButton = document.getElementById('resetButton');
  const subjectInput = document.getElementById('subjectInput');
  const messageInput = document.getElementById('messageInput');
  const messageCounter = document.getElementById('messageCounter');
  const websiteInput = document.getElementById('websiteInput');

  function normalizeSubjects(value) {
    const source = Array.isArray(value)
      ? value
      : typeof value === 'string'
        ? (value.includes('|') ? value.split('|') : value.split(','))
        : [];
    const seen = new Set();
    const subjects = [];

    for (const item of source) {
      const subject = String(item || '').trim();
      if (!subject || subject.length > 80 || seen.has(subject)) {
        continue;
      }

      seen.add(subject);
      subjects.push(subject);

      if (subjects.length >= 20) {
        break;
      }
    }

    return subjects;
  }

  const querySubjects = params.get('subjects');
  const subjectOptions = normalizeSubjects(
    querySubjects
      ? (querySubjects.includes('|') ? querySubjects.split('|') : querySubjects.split(','))
      : (config.subjects || DEFAULT_SUBJECTS)
  );
  const availableSubjects = subjectOptions.length > 0
    ? subjectOptions
    : normalizeSubjects(DEFAULT_SUBJECTS);

  function applyEmbedOptions() {
    if (isEmbedMode) {
      document.body.classList.add('embed-mode');
    }

    const title = params.get('title');
    if (title) {
      document.querySelector('.form-header h1').textContent = title;
    }

    const subtitle = params.get('subtitle');
    if (subtitle) {
      document.querySelector('.form-header p').textContent = subtitle;
    }
  }

  function populateSubjects() {
    subjectInput.replaceChildren();

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Select a category';
    placeholder.disabled = true;
    placeholder.selected = true;
    placeholder.defaultSelected = true;
    subjectInput.appendChild(placeholder);

    for (const subject of availableSubjects) {
      const option = document.createElement('option');
      option.value = subject;
      option.textContent = subject;
      subjectInput.appendChild(option);
    }
  }

  let embedHeightFrame = 0;

  function postEmbedHeight() {
    if (!isEmbedMode || window.parent === window) {
      return;
    }

    const height = Math.ceil(document.body.getBoundingClientRect().height);
    window.parent.postMessage({ type: 'discord-contact-form:height', height }, '*');
  }

  function scheduleEmbedHeight() {
    if (!isEmbedMode) {
      return;
    }

    window.cancelAnimationFrame(embedHeightFrame);
    embedHeightFrame = window.requestAnimationFrame(postEmbedHeight);
  }

  applyEmbedOptions();
  populateSubjects();

  if (isEmbedMode) {
    if ('ResizeObserver' in window) {
      new ResizeObserver(scheduleEmbedHeight).observe(document.body);
    }
    window.addEventListener('load', scheduleEmbedHeight);
    window.addEventListener('resize', scheduleEmbedHeight);
    scheduleEmbedHeight();
  }

  function setStatus(type, message) {
    statusArea.replaceChildren();
    if (!message) {
      return;
    }

    const alertBox = document.createElement('div');
    alertBox.className = `alert alert-${type} py-2 mb-0`;
    alertBox.textContent = message;
    statusArea.appendChild(alertBox);
  }

  function setSending(sending) {
    submitButton.disabled = sending;
    resetButton.disabled = sending;

    if (sending) {
      submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Sending...';
    } else {
      submitButton.textContent = 'Send message';
    }
  }

  function updateMessageCounter() {
    messageCounter.textContent = `${messageInput.value.length} / ${messageInput.maxLength}`;
  }

  function clearForm() {
    form.reset();
    form.classList.remove('was-validated');
    updateMessageCounter();
  }

  function focusFirstInvalidField() {
    const firstInvalid = form.querySelector(':invalid');
    if (firstInvalid) {
      firstInvalid.focus();
    }
  }

  function setCookie(name, value, days) {
    let expires = '';
    if (days) {
      const date = new Date();
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
      expires = '; expires=' + date.toUTCString();
    }
    document.cookie = name + '=' + (value || '') + expires + '; path=/; SameSite=Lax';
  }

  function getCookie(name) {
    const nameEQ = name + '=';
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i++) {
      let cookie = cookies[i];
      while (cookie.charAt(0) === ' ') {
        cookie = cookie.substring(1, cookie.length);
      }
      if (cookie.indexOf(nameEQ) === 0) {
        return cookie.substring(nameEQ.length, cookie.length);
      }
    }
    return null;
  }

  function generateUserId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function getUserId() {
    let userId = getCookie('userId');
    if (!userId) {
      userId = generateUserId();
      setCookie('userId', userId, 365);
    }
    return userId;
  }

  function getBrowser(userAgent) {
    // Edge and Opera both include "Chrome" and "Safari" in their UA strings,
    // so they must be checked before Chrome/Safari.
    if (userAgent.includes('Edg')) {
      return 'Microsoft Edge';
    } else if (userAgent.includes('OPR') || userAgent.includes('Opera')) {
      return 'Opera';
    } else if (userAgent.includes('Firefox')) {
      return 'Mozilla Firefox';
    } else if (userAgent.includes('Chrome')) {
      return 'Google Chrome';
    } else if (userAgent.includes('Safari')) {
      return 'Apple Safari';
    } else {
      return 'Unknown';
    }
  }

  function getOperatingSystem(userAgent) {
    const operatingSystems = [
      // iOS must be checked before Mac: modern iPadOS reports "Macintosh".
      { name: 'iOS', searchString: 'iPhone|iPad|iPod' },
      { name: 'Android', searchString: 'Android' },
      { name: 'Windows', searchString: 'Win' },
      { name: 'Linux', searchString: 'Linux' },
      { name: 'Mac', searchString: 'Mac' }
    ];

    for (const os of operatingSystems) {
      if (new RegExp(os.searchString, 'i').test(userAgent)) {
        return os.name;
      }
    }

    return 'Unknown';
  }

  function getDeviceName(userAgent) {
    const deviceKeywords = [
      { keyword: 'SM-G532M', name: 'Samsung Galaxy J2 Prime' },
      { keyword: 'M2010J19SL', name: 'Xiaomi Redmi 9T' },
      { keyword: 'moto g (8) power)', name: 'Motorola Moto G8 power' },
      { keyword: 'CPH2207', name: 'OPPO Find X3 Neo' },
      { keyword: 'sm-a546b', name: 'Samsung Galaxy A54' },
      { keyword: 'RMX1971', name: 'Realme 5 Pro RMX1971' },
      { keyword: 'RMX1921', name: 'Realme XT' },
      { keyword: 'MAR-LX1A', name: 'Huawei P30 lite' },
      { keyword: 'X671B', name: 'Infinix Note 12 Pro 5G' },
      { keyword: 'SM-A705FN', name: 'Samsung Galaxy A70' },
      { keyword: 'M2101K7BNY', name: 'Xiaomi Redmi Note 10S' },
      { keyword: 'Pixel 3a', name: 'Google Pixel 3A' },
      { keyword: 'SM-A146P', name: 'Samsung Galaxy A14 5G' },
      { keyword: 'iPhone13,4', name: 'iPhone 13 Pro' },
      { keyword: 'Pixel 6 Pro', name: 'Google Pixel 6 Pro' },
      { keyword: 'OnePlus9T', name: 'OnePlus 9T' },
      { keyword: 'Redmi Note 11', name: 'Xiaomi Redmi Note 11' },
      { keyword: 'Galaxy Z Fold 3', name: 'Samsung Galaxy Z Fold 3' },
      { keyword: 'Sony Xperia 5 III', name: 'Sony Xperia 5 III' },
      { keyword: 'LG Velvet 2', name: 'LG Velvet 2' },
      { keyword: 'ASUS ROG Phone 5', name: 'ASUS ROG Phone 5' },
      { keyword: 'iPad Pro 12.9 (2023)', name: 'iPad Pro 12.9 (2023)' },
      { keyword: 'Mi 11 Lite', name: 'Xiaomi Mi 11 Lite' }
    ];

    for (const device of deviceKeywords) {
      if (userAgent.includes(device.keyword)) {
        return device.name;
      }
    }

    return 'Unknown device';
  }

  function getGPU() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        return 'Unknown';
      }

      const extension = gl.getExtension('WEBGL_debug_renderer_info');
      if (!extension) {
        return 'Unknown';
      }

      return gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) || 'Unknown';
    } catch (error) {
      console.error('Error reading GPU information:', error);
      return 'Unknown';
    }
  }

  function errorMessageForStatus(status) {
    if (status === 400) {
      return 'Some details look invalid. Please check the form and try again.';
    }
    if (status === 403) {
      return 'This form is not allowed to send messages from this site.';
    }
    if (status === 429) {
      return 'Too many messages were sent. Please wait a minute and try again.';
    }
    if (status === 502) {
      return 'Discord could not receive the message. Please try again later.';
    }
    if (status === 500) {
      return 'The contact form is not configured correctly. Please try again later.';
    }
    return "Couldn't send your message. Check your connection and try again.";
  }

  async function sendContact(event) {
    event.preventDefault();

    form.classList.add('was-validated');
    if (!form.checkValidity()) {
      setStatus('warning', 'Please fix the highlighted fields and try again.');
      focusFirstInvalidField();
      return;
    }

    // Honeypot: real visitors never fill this off-screen field.
    if (websiteInput.value.trim() !== '') {
      setStatus('success', 'Message sent successfully.');
      clearForm();
      return;
    }

    if (!configuredEndpoint && isGitHubPages) {
      setStatus('danger', 'This GitHub Pages build is missing its contact endpoint. Set the CONTACT_ENDPOINT repository variable and redeploy.');
      return;
    }

    setStatus('', '');
    setSending(true);

    const userAgent = navigator.userAgent;
    const payload = {
      name: document.getElementById('nameInput').value.trim(),
      mobile: document.getElementById('discordInput').value.trim(),
      email: document.getElementById('emailInput').value.trim(),
      subject: subjectInput.value.trim(),
      message: document.getElementById('messageInput').value.trim(),
      consent: true,
      website: websiteInput.value,
      userAgent: userAgent,
      language: navigator.language,
      browser: getBrowser(userAgent),
      operatingSystem: getOperatingSystem(userAgent),
      gpu: getGPU(),
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      deviceModel: getDeviceName(userAgent),
      cookieId: getUserId()
    };

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(contactEndpoint, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(errorMessageForStatus(response.status));
      }

      setStatus('success', 'Message sent successfully. We will get back to you soon.');
      clearForm();
      document.getElementById('nameInput').focus();
    } catch (error) {
      console.error('Error sending contact form:', error);
      if (error.name === 'AbortError') {
        setStatus('danger', 'The request timed out. Check your connection and try again.');
      } else {
        setStatus('danger', error.message || "Couldn't send your message. Check your connection and try again.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSending(false);
    }
  }

  messageInput.addEventListener('input', updateMessageCounter);
  updateMessageCounter();
  form.addEventListener('submit', sendContact);

  resetButton.addEventListener('click', () => {
    clearForm();
    setStatus('', '');
    setSending(false);
    document.getElementById('nameInput').focus();
  });
})();
