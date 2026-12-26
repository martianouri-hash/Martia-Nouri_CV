(() => {
  "use strict";
  const find = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  // On disk, the CV is already a local file. Open it in the PDF viewer.
  if (location.protocol === 'file:') {
    all('a[download]').forEach(link => {
      link.removeAttribute('download');
      link.target = '_blank';
      link.rel = 'noopener';
      link.lastChild.nodeValue = 'View CV';
    });
  }
  const toggle = find('.menu');
  const nav = find('#nav');
  const header = find('.header');
  function menu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    menu(open);
    if (open) find('a',nav).focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) menu(false);
  });
  document.addEventListener('focusin', e => { if (!header.contains(e.target)) menu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menu(false);
      toggle.focus();
    }
  });
  matchMedia('(max-width: 950px)').addEventListener('change', () => menu(false));
  const jumpLink = () => all('a',nav).forEach(a => a.classList.toggle('current',
    a.hash !== '' && a.hash === location.hash && a.pathname === location.pathname));
  window.addEventListener('hashchange',jumpLink);
  jumpLink();

  const hero = find('.hero');
  if (hero) {
    const slides = all('.scene', hero);
    const buttons = all('[data-slide]', hero);
    const watch = find('.hero-watch');
    const label = find('.scene-title a');
    let index = 0;
    function select(next) {
      index = (next + slides.length) % slides.length;
      const slide = slides[index];
      const link = find('a',slide);
      slides.forEach((s,i) => {
        s.hidden = i !== index;
        buttons[i].setAttribute('aria-pressed',String(i === index));
      });
      watch.href = link.href;
      Object.assign(watch.dataset,link.dataset);
      watch.setAttribute('aria-label','Watch gameplay for ' + slide.dataset.name);
      label.href = slide.dataset.page;
      label.textContent = slide.dataset.name;
      find('.scene-title span').textContent = slide.dataset.year;
      find('#position').textContent = String(index + 1).padStart(2,'0');
    }
    buttons.forEach((button,i) => button.addEventListener('click',() => select(i)));
    all('[data-dir]').forEach(button => button.addEventListener('click',() => select(index + Number(button.dataset.dir))));
    hero.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      select(index + (e.key === 'ArrowLeft' ? -1 : 1));
      if (e.target.matches('[data-slide]')) buttons[index].focus();
    });
    let touch;
    hero.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; },{passive:true});
    hero.addEventListener('touchend', e => {
      if (!touch) return;
      const dx = touch.clientX - e.changedTouches[0].clientX;
      const dy = touch.clientY - e.changedTouches[0].clientY;
      if (Math.abs(dx)>60 && Math.abs(dx)>2*Math.abs(dy)) select(index+(dx>0 ? 1 : -1));
      touch = null;
    },{passive:true});
    select(0);
  }

  all('[data-group]').forEach(group => {
    const choices = all('[data-filter]', group);
    const items = all('[data-item]', group);
    choices.forEach(btn => btn.addEventListener('click', () => {
      choices.forEach(b => b.setAttribute('aria-pressed',String(b === btn)));
      const key = btn.dataset.filter;
      items.forEach(item => { item.hidden = key !== 'all' && item.dataset.item !== key; });
      const count = items.filter(item => !item.hidden).length;
      find('[role=status]',group).textContent = count + (group.id==='work' ? ' project' : ' video') + (count === 1 ? '' : 's');
    }));
  });

  const nodes = all('[data-step]');
  nodes.forEach(node => node.addEventListener('click', () => nodes.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn === node));
    document.getElementById(btn.getAttribute('aria-controls')).hidden = btn !== node;
  })));

  const demo = find('#cauldron');
  if (demo) {
    const items = [];
    const undo = find('[data-undo]',demo);
    const reset = find('[data-reset]',demo);
    const add = all('[data-add]',demo);
    function check() {
      const mint = items.filter(t => t === 'Mint').length;
      const ember = items.filter(t => t === 'Ember').length;
      const incorrect = items.includes('Sage') || mint > 2 || ember > 1;
      const done = !incorrect && mint === 2 && ember === 1;
      find('.contents',demo).textContent = items.join('  +  ') || 'Empty cauldron';
      const msg = find('.feedback',demo);
      msg.textContent = done ? 'Recipe matched. Two Mint and one Ember, in any order.' :
        incorrect ? 'No match. Undo the extra or unexpected ingredient.' :
        !items.length ? 'Add ingredients in any order.' : 'Still needed: ' + [mint < 2 ? (2-mint)+' × Mint' : '', !ember ? '1 × Ember' : ''].filter(Boolean).join(' and ');
      msg.classList.toggle('matched',done);
      undo.disabled = reset.disabled = !items.length;
      add.forEach(btn => btn.disabled = items.length >= 4);
    }
    add.forEach(btn => btn.addEventListener('click', () => {items.push(btn.dataset.add);check();}));
    undo.addEventListener('click', () => {items.pop();check();});
    reset.addEventListener('click', () => {items.length=0;check();});
  }

  // YouTube embeds require an HTTP referrer. A file opened directly keeps its ordinary YouTube links.
  const modal = find('#movie');
  if (/^https?:$/.test(location.protocol) && modal.showModal) {
    let opener;
    all('a[data-clip]').forEach(a => a.addEventListener('click', e => {
      if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
      e.preventDefault();
      opener = a;
      const frame = document.createElement('iframe');
      frame.title = a.dataset.title;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'autoplay; picture-in-picture; encrypted-media; fullscreen';
      frame.allowFullscreen = true;
      frame.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.clip + '?autoplay=1&rel=0&start=' + Number(a.dataset.time);
      find('.screen').replaceChildren(frame);
      find('.altwatch a').href = a.href;
      find('#movie-name').textContent = frame.title;
      modal.showModal();
    }));
    find('.dismiss').addEventListener('click',() => modal.close());
    modal.addEventListener('click',e => { if (e.target === modal) modal.close(); });
    modal.addEventListener('close',() => {
      find('.screen').replaceChildren();
      opener?.focus({preventScroll:true});
    });
  }
  const copy = find('.copy');
  let timeout;
  copy.addEventListener('click', async () => {
    const status = find('.address [role=status]');
    clearTimeout(timeout);
    try {
      await navigator.clipboard.writeText(copy.dataset.email);
      status.textContent='Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(find('.address a'));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent='Email selected. Use Copy.';
    }
    timeout=setTimeout(() => status.textContent='',3200);
  });
})();
