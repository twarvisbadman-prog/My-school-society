/* upload_fast.js — direct-to-R2 uploader with progress, parallel parts and retry.
   Add to upload.html:  <script src="/upload_fast.js" defer></script>
   Works with the existing Django upload form (same field names). */
(function () {
  const form = document.querySelector('form[enctype="multipart/form-data"]');
  if (!form) return;
  const fileInput = form.querySelector('input[type=file]');
  if (!fileInput) return;

  const PARALLEL = 4;
  const RETRIES = 3;

  // ── progress UI ──
  const box = document.createElement('div');
  box.style.cssText = 'display:none;margin-top:16px;font-family:inherit';
  box.innerHTML =
    '<div style="height:12px;background:#e7e5e4;border-radius:99px;overflow:hidden">' +
    '<div id="fuBar" style="height:100%;width:0;background:linear-gradient(90deg,#c2410c,#be185d);transition:width .15s"></div></div>' +
    '<div id="fuText" style="margin-top:8px;font-size:.85rem;color:#57534e"></div>';
  form.appendChild(box);
  const bar = box.querySelector('#fuBar');
  const text = box.querySelector('#fuText');

  const fmt = (b) => (b / 1048576).toFixed(1) + ' MB';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function api(path, payload) {
    const r = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    let j = {};
    try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j.success) {
      const err = new Error(j.error || 'Server error');
      err.status = r.status;
      throw err;
    }
    return j;
  }

  function putBlob(url, blob, contentType, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', url);
      if (contentType) xhr.setRequestHeader('Content-Type', contentType);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded);
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300
          ? resolve(xhr.getResponseHeader('ETag'))
          : reject(Object.assign(new Error('PUT ' + xhr.status), { status: xhr.status }));
      xhr.onerror = () => reject(Object.assign(new Error('network'), { status: 0 }));
      xhr.send(blob);
    });
  }

  async function putWithRetry(url, blob, ct, onProgress) {
    let last;
    for (let i = 0; i < RETRIES; i++) {
      try { return await putBlob(url, blob, ct, onProgress); }
      catch (e) { last = e; onProgress(0); await sleep(600 * (i + 1)); }
    }
    throw last;
  }

  form.addEventListener('submit', async (ev) => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return; // let the browser show "required"
    ev.preventDefault();

    const submitBtn = form.querySelector('[type=submit],button:not([type=button])');
    if (submitBtn) submitBtn.disabled = true;
    box.style.display = 'block';
    bar.style.width = '0';
    text.style.color = '#57534e';
    text.textContent = 'Preparing upload…';

    const fd = new FormData(form);
    let token = null;
    try {
      const init = await api('/api/upload/init/', {
        filename: file.name, size: file.size, content_type: file.type,
      });
      token = init.token;
      const loaded = {};
      const update = () => {
        const sum = Object.values(loaded).reduce((a, b) => a + b, 0);
        const pct = Math.min(99, Math.round((sum / file.size) * 100));
        bar.style.width = pct + '%';
        text.textContent = 'Uploading… ' + pct + '% (' + fmt(sum) + ' / ' + fmt(file.size) + ')';
      };

      let parts = [];
      if (init.mode === 'single') {
        await putWithRetry(init.url, file, init.content_type, (n) => { loaded[0] = n; update(); });
      } else {
        const size = init.part_size;
        const total = init.urls.length;
        parts = new Array(total);
        let next = 0;
        const worker = async () => {
          while (next < total) {
            const i = next++;
            const blob = file.slice(i * size, Math.min(file.size, (i + 1) * size));
            const etag = await putWithRetry(init.urls[i], blob, null, (n) => { loaded[i] = n; update(); });
            if (!etag) throw new Error('missing_etag');
            loaded[i] = blob.size;
            parts[i] = { PartNumber: i + 1, ETag: etag };
            update();
          }
        };
        await Promise.all(Array.from({ length: Math.min(PARALLEL, total) }, worker));
      }

      text.textContent = 'Saving…';
      const meta = {};
      ['file_type', 'module', 'course', 'description', 'privacy', 'passcode',
       'university', 'custom_university'].forEach((k) => { meta[k] = fd.get(k) || ''; });
      const done = await api('/api/upload/complete/', Object.assign({ token, parts }, meta));

      bar.style.width = '100%';
      text.style.color = '#15803d';
      text.textContent = done.message;
      form.reset();
      setTimeout(() => { window.location.href = '/browse/'; }, 1800);
    } catch (e) {
      console.error('[fast upload]', e);
      if (token) { api('/api/upload/abort/', { token }).catch(() => {}); }
      // Network/CORS failure on a small file → fall back to the classic server upload
      if ((e.status === 0 || e.status === 503) && file.size <= 4 * 1048576) {
        text.textContent = 'Switching to standard upload…';
        form.submit();
        return;
      }
      text.style.color = '#dc2626';
      text.textContent = '❌ ' + (e.message === 'network' || e.status === 0
        ? 'Upload blocked. Check storage CORS settings.' : e.message);
      if (submitBtn) submitBtn.disabled = false;
    }
  });
})();
