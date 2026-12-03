const sourceSelector = '[data-skill-draggable="true"]';
const slotSelector = '[data-skill-slot]';
const dragThreshold = 7;

function createPreview(source) {
  const preview = document.createElement('div');
  const art = document.createElement('span');
  const name = document.createElement('strong');
  preview.className = 'skill-drag-preview';
  preview.setAttribute('aria-hidden', 'true');
  art.className = 'skills-art';
  art.dataset.skillIcon = source.icon ?? '';
  name.textContent = source.name;
  preview.append(art, name);
  return preview;
}

export function bindSkillDrag(panel, {getSource, canDrop, onDrop}) {
  const slots = Array.from(panel.querySelectorAll(slotSelector));
  let gesture;
  let hoveredSlot;
  let suppressClick = false;

  function slotAt(event) {
    const slot = document.elementFromPoint(event.clientX, event.clientY)?.closest(slotSelector);
    return slots.includes(slot) && slot.hasAttribute('data-skill-drop-target') ? slot : null;
  }

  function finish() {
    if (!gesture) return;
    const {pointerId, preview, origin} = gesture;
    gesture = null;
    if (!preview) return;

    suppressClick = true;
    preview.remove();
    origin.removeAttribute('data-skill-drag-origin');
    hoveredSlot?.removeAttribute('data-skill-drop-hover');
    hoveredSlot = null;
    for (const slot of slots) slot.removeAttribute('data-skill-drop-target');
    if (panel.hasPointerCapture(pointerId)) panel.releasePointerCapture(pointerId);
  }

  panel.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    suppressClick = false;
    const origin = event.target.closest(sourceSelector);
    if (!origin) return;
    if (event.pointerType === 'touch' && origin.hasAttribute('data-skill-entry')
      && !event.target.closest('[data-skill-drag-handle]')) return;
    const source = getSource(origin);
    if (!source) return;
    gesture = {pointerId:event.pointerId, origin, source, x:event.clientX, y:event.clientY};
  });

  panel.addEventListener('pointermove', event => {
    if (gesture?.pointerId !== event.pointerId) return;
    if (!gesture.preview) {
      if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < dragThreshold) return;
      panel.setPointerCapture(event.pointerId);
      gesture.preview = createPreview(gesture.source);
      panel.append(gesture.preview);
      gesture.origin.setAttribute('data-skill-drag-origin', '');
      for (const slot of slots) {
        slot.toggleAttribute('data-skill-drop-target', canDrop(gesture.source, Number(slot.dataset.skillSlot)));
      }
    }

    event.preventDefault();
    gesture.preview.style.left = `${event.clientX}px`;
    gesture.preview.style.top = `${event.clientY}px`;
    const slot = slotAt(event);
    if (slot !== hoveredSlot) {
      hoveredSlot?.removeAttribute('data-skill-drop-hover');
      hoveredSlot = slot;
      hoveredSlot?.setAttribute('data-skill-drop-hover', '');
    }
  });

  panel.addEventListener('pointerup', event => {
    if (gesture?.pointerId !== event.pointerId) return;
    const slot = gesture.preview && slotAt(event);
    const {source} = gesture;
    finish();
    if (slot) onDrop(source, Number(slot.dataset.skillSlot));
  });

  panel.addEventListener('pointerleave', () => {
    if (!gesture?.preview) finish();
  });
  panel.addEventListener('pointercancel', event => {
    if (gesture?.pointerId === event.pointerId) finish();
  });
  panel.addEventListener('lostpointercapture', event => {
    if (event.target === panel && gesture?.pointerId === event.pointerId) finish();
  });
  panel.addEventListener('click', event => {
    if (suppressClick && event.detail !== 0) {
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClick = false;
    }
  }, true);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && gesture?.preview) {
      event.preventDefault();
      event.stopImmediatePropagation();
      finish();
    }
  }, true);
  panel.closest('dialog')?.addEventListener('close', finish);
  window.addEventListener('blur', finish);
}
