(() => {
  'use strict';

  const one = selector => document.querySelector(selector);
  const cover = one('#cover');
  const receipt = one('#received');
  const card = one('#card');
  const gift = one('#unwrap');
  const payment = one('#shortfall');
  const soundButton = one('#sound');
  const shareHelp = one('#share-help');
  const cardURL = one('link[rel=canonical]').href;
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let opening = false;
  let audio;
  let toastTimer;

  // Fixed positions make the scattered foil look the same after re-opening the card.
  function scatterFoil() {
    let seed = 317;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const dust = document.createDocumentFragment();
    for (let n = 0; n < 116; n++) {
      const x = 3 + random() * 94;
      const y = 6 + random() * 83;
      if ((x > 27 && x < 73 && y < 33) || (x > 37 && x < 63 && y > 70)) continue;
      const dot = document.createElement('i');
      const soft = random() > .72;
      if (soft) dot.className = 'soft';
      const width = soft ? 1 + random() * 2.8 : .7 + random() * 2.5;
      dot.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + width +
        'px;height:' + (soft ? width : width * (1 + random() * 1.42)) +
        'px;opacity:' + (.18 + random() * .68) + ';--turn:' + random() * 180 + 'deg';
      dust.append(dot);
    }
    one('.motes').append(dust);
  }

  function chime(notes) {
    if (soundButton.getAttribute('aria-pressed') !== 'true') return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!audio) audio = new Audio();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const time = audio.currentTime;
      notes.forEach(([freq, delay, length, volume]) => {
        const start = time + delay;
        const source = audio.createOscillator();
        const envelope = audio.createGain();
        source.type = 'sine';
        source.frequency.value = freq;
        envelope.gain.setValueAtTime(.0001, start);
        envelope.gain.exponentialRampToValueAtTime(volume, start + .012);
        envelope.gain.exponentialRampToValueAtTime(.0001, start + length);
        source.connect(envelope);
        envelope.connect(audio.destination);
        source.start(start);
        source.stop(start + length + .03);
        source.onended = () => { source.disconnect(); envelope.disconnect(); };
      });
    } catch { /* Continue silently if the embedded browser blocks audio. */ }
  }

  soundButton.addEventListener('click', () => {
    const enabled = soundButton.getAttribute('aria-pressed') !== 'true';
    soundButton.setAttribute('aria-pressed', String(enabled));
    soundButton.title = enabled ? '关闭音效' : '开启音效';
    if (!enabled && audio) {
      audio.close().catch(() => {});
      audio = null;
    }
    if (enabled) chime([[660, 0, .22, .06], [880, .08, .33, .05]]);
  });

  function animate(el, frames, options) {
    if (lessMotion.matches || typeof el.animate !== 'function') return null;
    return el.animate(frames, options);
  }

  function celebrate() {
    if (lessMotion.matches || !Element.prototype.animate) return;
    const area = one('#confetti');
    const reach = Math.min(innerWidth * .6, innerHeight * .79);
    const colors = ['#ffdb7b', '#ffefb0', '#f59233', '#e24b20', '#ffd84d'];
    for (let n = 0; n < 56; n++) {
      const piece = document.createElement('i');
      const side = n % 2 ? 1 : -1;
      const x = side * (.15 + Math.random() * .94) * reach;
      const y = -(18 + Math.random() * 43);
      const spin = Math.random() * 360;
      piece.style.background = colors[n % colors.length];
      piece.style.width = (3 + Math.random() * 6) + 'px';
      piece.style.height = (6 + Math.random() * 10) + 'px';
      area.append(piece);
      const pos = (dx, dy, turns) => 'translate(' + dx + 'px,' + dy + 'vh) rotate(' + (spin + turns * side) + 'deg) rotateY(' + turns * 1.7 + 'deg)';
      const move = piece.animate([
        { transform: pos(0, 0, 0), opacity: 0, offset: 0 },
        { transform: pos(x * .29, y * .66, 96), opacity: 1, offset: .13 },
        { transform: pos(x * .72, y, 230), opacity: 1, offset: .37 },
        { transform: pos(x, y * .52, 410), opacity: .95, offset: .6 },
        { transform: pos(x * 1.2, 49, 740), opacity: 0, offset: 1 }
      ], {duration: 1050 + Math.random() * 900, delay: Math.random() * 125, fill: 'both'});
      move.onfinish = () => piece.remove();
    }
  }

  function openGift() {
    if (opening || cover.hidden) return;
    opening = true;
    chime([[523.25,0,.34,.045],[659.26,.095,.36,.05],[783.99,.19,.45,.046],[1046.5,.33,.68,.065],[1318.51,.36,.8,.027]]);
    animate(one('.present img'), [
      {transform: 'rotate(0)'}, {transform: 'scale(.94) rotate(-7deg)',offset:.28},
      {transform: 'scale(1.05) rotate(6deg)',offset:.58}, {transform: 'scale(1.18) rotate(-3deg)'}
    ], {duration: 375, easing: 'ease-in-out'});
    const out = animate(cover, [{opacity:1},{opacity:1,offset:.6},{opacity:0}],
      {duration: 380, easing: 'ease-out'});
    const reveal = () => {
      cover.hidden = true;
      card.classList.add('signed');
      one('#breakdown').open = true;
      receipt.hidden = false;
      window.scrollTo(0, 0);
      one('#congrats').focus({preventScroll: true});
      animate(receipt, [
        {opacity: 0, transform: 'translateY(50px) scale(.86)'},
        {opacity: 1, transform: 'translateY(-3px) scale(1.012)',offset:.8},
        {opacity: 1, transform: 'none'}
      ],{duration: 480, easing:'cubic-bezier(.17,.72,.22,1)'});
      opening = false;
      celebrate();
    };
    if (out) out.finished.then(reveal, reveal);
    else reveal();
  }

  gift.addEventListener('click', openGift);
  one('#again').addEventListener('click', () => {
    one('#confetti').replaceChildren();
    one('#toast').hidden = true;
    receipt.hidden = true;
    cover.hidden = false;
    card.classList.remove('signed');
    window.scrollTo(0, 0);
    one('#title').focus({preventScroll: true});
    animate(cover, [{opacity: 0, transform: 'scale(.97)'}, {opacity: 1, transform:'none'}], {duration: 240});
  });

  function showDialog(box) {
    if (typeof box.showModal === 'function') box.showModal();
    else {
      box.setAttribute('open', '');
      box.querySelector('button').focus();
      card.setAttribute('inert', '');
    }
  }

  function dismiss(box) {
    if (typeof box.close === 'function') box.close();
    else {
      box.removeAttribute('open');
      card.removeAttribute('inert');
    }
  }
  for (const box of document.querySelectorAll('dialog')) {
    box.querySelectorAll('.close,.dismiss').forEach(b => b.addEventListener('click', () => dismiss(box)));
    box.addEventListener('click', event => {
      if (event.target !== box) return;
      const rect = box.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dismiss(box);
    });
  }

  // Deliberately local, with no access to account information or payment APIs.
  one('#repay').addEventListener('click', () => {
    one('#toast').hidden = true;
    showDialog(payment);
    chime([[392,0,.23,.055],[293.66,.13,.28,.05],[196,.26,.48,.053]]);
  });

  function showToast(message) {
    clearTimeout(toastTimer);
    const toast = one('#toast');
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => {toast.hidden = true;}, 2900);
  }

  async function sendGift() {
    const payload = {
      title: '许家印的礼物', text: '一份沉甸甸的心意，等你签收。', url: cardURL
    };
    if (navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    if (payment.hasAttribute('open')) dismiss(payment);
    try {
      await navigator.clipboard.writeText(cardURL);
      showToast('贺卡链接已复制，粘贴发给好友吧');
    } catch {
      const field = one('#card-link');
      field.value = cardURL;
      showDialog(shareHelp);
      field.focus();
      field.select();
    }
  }

  document.querySelectorAll('[data-share]').forEach(button => button.addEventListener('click', sendGift));
  scatterFoil();
})();
