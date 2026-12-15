// 여러 화면이 같이 쓰는 작은 도구: 알림, 물어보기 창, 끌어서 순서 바꾸기
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/* ---------- 알림 ---------- */
let toastTimer = 0;
export function toast(message, ms = 3200) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), ms);
}

/* ---------- 물어보기 창 ---------- */
// ask({ title, body, buttons: [{ label, value, kind }] }) → 누른 단추의 value (닫으면 null)
export function ask({ title, body = '', buttons = [{ label: '확인', value: true, kind: 'season' }], fields = [] }) {
  const dialog = $('#dialog');
  dialog.innerHTML = `
    <form method="dialog" class="dialog-box">
      <h2 class="dialog-title">${esc(title)}</h2>
      ${body ? `<div class="dialog-body">${body}</div>` : ''}
      ${fields.map((f) => `
        <label class="field">
          <span>${esc(f.label)}</span>
          <input name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}" ${f.maxlength ? `maxlength="${f.maxlength}"` : ''} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''} ${f.required ? 'required' : ''} autocomplete="off">
        </label>`).join('')}
      <div class="dialog-buttons">
        ${buttons.map((b, i) => `<button class="btn btn-${b.kind || 'ghost-dark'}" value="${i}" ${b.cancel ? 'formnovalidate' : ''}>${esc(b.label)}</button>`).join('')}
      </div>
    </form>`;
  return new Promise((resolve) => {
    const form = $('form', dialog);
    let picked = null;
    form.addEventListener('submit', (e) => {
      const index = Number(e.submitter?.value ?? 0);
      const values = Object.fromEntries(new FormData(form).entries());
      picked = { button: buttons[index], values };
    });
    dialog.addEventListener('close', () => {
      if (!picked || picked.button.cancel) return resolve(null);
      resolve(fields.length ? { value: picked.button.value, values: picked.values } : picked.button.value);
    }, { once: true });
    dialog.showModal();
    const first = $('input', dialog);
    if (first) first.focus();
  });
}

/* ---------- 끌어서 순서 바꾸기 (손가락·마우스) ---------- */
// list 안(여러 겹이어도 돼요)의 항목은 data-id를 갖고, 손잡이는 .drag-handle이에요. 다 끝나면 onDone(새 순서 id 배열)
export function enableDragSort(list, onDone) {
  list.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('.drag-handle');
    if (!handle || !list.contains(handle)) return;
    const item = handle.closest('[data-id]');
    if (!item) return;
    const box = item.parentElement;
    e.preventDefault();
    // 항목을 옮기면 붙잡기(capture)가 풀려서, 창 전체에서 움직임을 들어요.
    const pointerId = e.pointerId;
    item.classList.add('is-dragging');
    const before = [...box.children].map((c) => c.dataset.id).join();
    let scrollTimer = 0;
    let lastY = e.clientY;

    const place = (y) => {
      const others = [...box.children].filter((c) => c !== item && c.dataset.id);
      const next = others.find((c) => {
        const r = c.getBoundingClientRect();
        return y < r.top + r.height / 2;
      });
      if ((next || null) !== item.nextElementSibling) box.insertBefore(item, next || null);
    };
    const autoScroll = () => {
      const edge = 90;
      if (lastY < edge) window.scrollBy(0, -12);
      else if (lastY > window.innerHeight - edge) window.scrollBy(0, 12);
      place(lastY);
    };
    const move = (ev) => {
      if (ev.pointerId !== pointerId) return;
      ev.preventDefault();
      lastY = ev.clientY;
      place(lastY);
    };
    const end = (ev) => {
      if (ev.pointerId !== pointerId) return;
      clearInterval(scrollTimer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      item.classList.remove('is-dragging');
      const after = [...box.children].map((c) => c.dataset.id).filter(Boolean);
      if (after.join() !== before) onDone(after);
    };
    scrollTimer = setInterval(autoScroll, 30);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });
}

export function formatSize(bytes) {
  if (bytes > 1e9) return `${(bytes / 1e9).toFixed(1)}GB`;
  if (bytes > 1e6) return `${(bytes / 1e6).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))}KB`;
}

export function formatTime(sec) {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
