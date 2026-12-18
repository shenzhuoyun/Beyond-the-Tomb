(() => {
  const app = document.querySelector('.app');
  const mini = document.querySelector('#mapMini');
  if (!app || !mini || !window.TOUR) return;

  // The marker follows the visitor from the surface, through the gate, and
  // progressively toward the rear chambers. The two middle photographs are
  // separate stops within the central complex, so the marker never jumps back.
  const stepX = [34, 125, 307, 489, 580, 762, 762];

  function makePlanSvg(id, dotId) {
    return `<svg id="${id}" class="tomb-plan" viewBox="0 0 1000 340" role="img" aria-label="明蜀王陵地宫中轴线平面示意图">
      <path class="axis-line" d="M28 174 H966"/><path class="axis-arrow" d="M966 174 l-15 -8 v16 z"/>
      <g class="plan-zone" data-step="0"><rect x="8" y="140" width="80" height="68" rx="3"/><text class="plan-label" x="48" y="174">八字墙</text><rect x="88" y="140" width="74" height="68" rx="3"/><text class="plan-label" x="125" y="174">大门</text></g>
      <g class="plan-zone" data-step="1"><rect x="178" y="140" width="76" height="68" rx="3"/><text class="plan-label" x="216" y="174">前庭</text><rect x="269" y="140" width="76" height="68" rx="3"/><text class="plan-label" x="307" y="174">前殿</text></g>
      <g class="plan-zone" data-step="2"><rect x="360" y="140" width="76" height="68" rx="3"/><text class="plan-label" x="398" y="174">正庭</text><rect x="451" y="140" width="76" height="68" rx="3"/><text class="plan-label" x="489" y="174">正殿</text></g>
      <g class="plan-zone" data-step="3"><rect x="542" y="140" width="167" height="68" rx="3"/><text class="plan-label" x="625" y="174">中庭</text></g>
      <g class="plan-zone" data-step="4"><rect x="724" y="140" width="159" height="68" rx="3"/><text class="plan-label" x="803" y="174">后殿 / 寝宫</text><rect x="904" y="140" width="72" height="68" rx="3"/><text class="plan-label" x="940" y="174">影壁</text></g>
      <g class="plan-side" data-step="1"><rect x="181" y="48" width="70" height="43" rx="2"/><text class="plan-label" x="216" y="69">配殿·左</text><rect x="181" y="257" width="70" height="43" rx="2"/><text class="plan-label" x="216" y="278">配殿·右</text></g>
      <g class="plan-side" data-step="2"><rect x="363" y="48" width="70" height="43" rx="2"/><text class="plan-label" x="398" y="69">配殿·左</text><rect x="363" y="257" width="70" height="43" rx="2"/><text class="plan-label" x="398" y="278">配殿·右</text></g>
      <g class="plan-side" data-step="3"><rect x="545" y="48" width="70" height="43" rx="2"/><text class="plan-label" x="580" y="69">配殿·左</text><rect x="545" y="257" width="70" height="43" rx="2"/><text class="plan-label" x="580" y="278">配殿·右</text></g>
      <g class="plan-side" data-step="4"><rect x="727" y="48" width="70" height="43" rx="2"/><text class="plan-label" x="762" y="69">耳室·左</text><rect x="727" y="257" width="70" height="43" rx="2"/><text class="plan-label" x="762" y="278">耳室·右</text></g>
      <circle class="plan-dot-halo" cx="${stepX[1]}" cy="174" r="15"/><circle id="${dotId}" class="plan-dot" cx="${stepX[1]}" cy="174" r="7"/>
    </svg>`;
  }

  const miniSvg = mini.querySelector('svg');
  miniSvg.outerHTML = makePlanSvg('tombPlanMini', 'planDot');
  mini.querySelector('.map-copy').textContent = '依考古资料重绘的空间示意 · 红点标记当前探索位置';
  mini.classList.add('waiting');

  const bridge = document.createElement('section');
  bridge.className = 'entry-bridge';
  bridge.id = 'entryBridge';
  bridge.setAttribute('aria-hidden', 'true');
  bridge.innerHTML = `
    <button class="bridge-skip" type="button">跳过动画</button>
    <div class="bridge-content">
      <p class="bridge-kicker">明蜀王陵 · 地下王府</p>
      <h1 class="bridge-title">事死如事生</h1>
      <div class="palace-stage" aria-hidden="true">
        <svg class="palace-outline" viewBox="0 0 940 320" role="img" aria-label="依据中轴线与对称院落绘制的蜀王府二维示意">
          <path class="palace-axis" d="M470 18V302"/>
          <path class="palace-wall" d="M180 288H760M220 282V226H720V282M246 220V160H694V220M276 154V94H664V154M312 88V42H628V88"/>
          <path class="palace-hall" d="M360 263H580L600 278H340ZM380 254V229H560V254M330 203H610L628 219H312ZM354 194V164H586V194M345 137H595L612 151H328ZM365 128V99H575V128M382 78H558L574 91H366ZM397 69V48H543V69"/>
          <path class="palace-wing" d="M235 265H307V239H235ZM633 265H705V239H633ZM261 198H326V175H261ZM614 198H679V175H614ZM292 139H344V117H292ZM596 139H648V117H596ZM340 81H382V61H340ZM558 81H600V61H558Z"/>
          <path class="palace-detail" d="M340 278H600M312 219H628M328 151H612M366 91H574M354 255V229M586 255V229M354 194V164M586 194V164M365 128V99M575 128V99M397 69V48M543 69V48"/>
          <text x="470" y="305">中轴对称 · 三进院落</text>
        </svg>
        <div class="ground-line"><span>地表</span></div>
      </div>
      <div class="bridge-story">
        <p class="story-first"><span data-copy="古人崇尚"></span><span class="mark-gold" data-copy="“事死如事生”"></span><span data-copy="，认为"></span><span class="mark-red" data-copy="死亡并非终结"></span><span data-copy="，而是另一个世界的延续。"></span></p>
        <p class="story-second"><span data-copy="因此，明代蜀王将生前所居的蜀王府，"></span><span class="mark-gold" data-copy="按规制缩建于此"></span><span data-copy="。整座地宫为仿木结构，"></span><span class="mark-gold" data-copy="沿中轴线对称布局"></span><span data-copy="，呈"></span><span class="mark-red" data-copy="“三进三重殿”"></span><span data-copy="的四合院格局。"></span></p>
      </div>
      <div class="bridge-plan-card">
        <div class="map-head">${window.TOUR?.title || '僖王陵'}地宫 · 中轴线平面示意 <span>由入口向后逐段展开</span></div>
        ${makePlanSvg('tombPlanFull', 'bridgePlanDot')}
      <div class="map-copy">八字墙 → 大门 → 前庭/前殿 → 正庭/正殿 → 中庭 → 后殿/寝宫　·　配殿、耳室左右对称</div>
      </div>
      <p class="bridge-epigram">一砖一石，皆仿王府形制。</p>
    </div>`;
  app.append(bridge);
  document.querySelector('#intro')?.remove();

  const entryFlash = document.createElement('section');
  entryFlash.className = 'entry-flash';
  entryFlash.setAttribute('aria-hidden', 'true');
  entryFlash.innerHTML = `<div><h1 class="entry-flash-title">明蜀王陵 · ${window.TOUR?.title || '僖王陵'}</h1><div class="entry-flash-note">幽闭恐惧症勿入</div></div>`;
  if (window.TOUR?.transitionImage) {
    entryFlash.classList.add('image-only');
    entryFlash.innerHTML = `<img class="entry-flash-image" src="${encodeURI(window.TOUR.transitionImage)}" alt="陵园入口题刻">`;
  }
  app.append(entryFlash);

  const storyOne = bridge.querySelector('.story-first');
  const storyTwo = bridge.querySelector('.story-second');
  const planCard = bridge.querySelector('.bridge-plan-card');
  const epigram = bridge.querySelector('.bridge-epigram');
  let timers = [];
  let running = false;
  let completed = false;
  let finishCallback = null;
  let flashRunning = false;
  let flashTimer = 0;

  function setDot(svg, x) {
    const dot = svg?.querySelector('.plan-dot');
    const halo = svg?.querySelector('.plan-dot-halo');
    if (dot) dot.setAttribute('cx', x);
    if (halo) halo.setAttribute('cx', x);
  }

  window.updateTombMap = (sceneIndex) => {
    const scene = Math.max(0, Math.min(stepX.length - 1, Number(sceneIndex) || 0));
    setDot(document.querySelector('#tombPlanMini'), stepX[scene]);
    const stage = [-1, 0, 1, 2, 3, 4, 4][scene];
    document.querySelectorAll('#tombPlanMini .plan-zone, #tombPlanMini .plan-side').forEach((group) => {
      group.classList.toggle('lit', Number(group.dataset.step) <= stage);
    });
  };

  function lightStage(step) {
    bridge.querySelectorAll('#tombPlanFull .plan-zone, #tombPlanFull .plan-side').forEach((group) => {
      if (Number(group.dataset.step) <= step) group.classList.add('lit');
    });
    const points = [125, 307, 489, 580, 762];
    setDot(document.querySelector('#tombPlanFull'), points[step]);
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  function writeAll(paragraph) {
    paragraph.querySelectorAll('[data-copy]').forEach((part) => { part.textContent = part.dataset.copy || ''; });
  }

  function typeParagraph(paragraph, speed, done) {
    const parts = [...paragraph.querySelectorAll('[data-copy]')];
    parts.forEach((part) => { part.textContent = ''; });
    const chars = parts.flatMap((part) => Array.from(part.dataset.copy || '').map((char) => [part, char]));
    let position = 0;
    paragraph.classList.add('typing');
    const typeNext = () => {
      if (!running) return;
      if (position >= chars.length) {
        paragraph.classList.remove('typing');
        paragraph.classList.add('visible');
        if (done) done();
        return;
      }
      const [part, char] = chars[position++];
      part.textContent += char;
      later(typeNext, speed);
    };
    typeNext();
  }

  function revealMini() {
    mini.classList.remove('waiting', 'map-target');
    mini.classList.add('revealed', 'map-reveal-final');
  }

  function finishImmediately() {
    if (!running || completed) return;
    completed = true;
    clearTimers();
    revealMini();
    bridge.classList.remove('active');
    bridge.setAttribute('aria-hidden', 'true');
    running = false;
    const done = finishCallback;
    finishCallback = null;
    if (done) done();
  }

  function shrinkPlan() {
    if (!running || completed) return;
    completed = true;
    clearTimers();
    const from = planCard.getBoundingClientRect();
    mini.classList.remove('waiting');
    mini.classList.add('map-target');
    const to = mini.getBoundingClientRect();
    const scale = Math.min(to.width / from.width, to.height / from.height);
    planCard.classList.add('shrinking');
    Object.assign(planCard.style, {
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      transform: 'translate(0, 0) scale(1)',
    });
    void planCard.offsetWidth;
    planCard.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${scale})`;
    epigram.classList.add('fading');
    later(() => {
      mini.classList.remove('map-target');
      mini.classList.add('revealed', 'map-reveal-final');
      bridge.classList.remove('active');
      bridge.setAttribute('aria-hidden', 'true');
      running = false;
      const done = finishCallback;
      finishCallback = null;
      if (done) done();
    }, 1320);
  }

  function runBridge(done) {
    if (running) return;
    running = true;
    completed = false;
    finishCallback = done;
    clearTimers();
    bridge.classList.remove('sinking', 'plan-phase');
    bridge.classList.remove('story-phase');
    storyOne.classList.remove('visible', 'typing');
    storyTwo.classList.remove('visible', 'typing');
    storyOne.querySelectorAll('[data-copy]').forEach((part) => { part.textContent = ''; });
    storyTwo.querySelectorAll('[data-copy]').forEach((part) => { part.textContent = ''; });
    planCard.classList.remove('visible', 'shrinking');
    epigram.classList.remove('visible', 'fading');
    planCard.removeAttribute('style');
    bridge.querySelectorAll('#tombPlanFull .plan-zone, #tombPlanFull .plan-side').forEach((group) => group.classList.remove('lit'));
    setDot(document.querySelector('#tombPlanFull'), 102);
    bridge.classList.add('active');
    bridge.setAttribute('aria-hidden', 'false');

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      writeAll(storyOne);
      writeAll(storyTwo);
      storyOne.classList.add('visible');
      storyTwo.classList.add('visible');
      bridge.classList.add('sinking', 'plan-phase');
      planCard.classList.add('visible');
      for (let step = 0; step < 5; step++) lightStage(step);
      epigram.classList.add('visible');
      later(shrinkPlan, 700);
      return;
    }

    const showPlan = () => {
      bridge.classList.add('sinking');
      later(() => {
        bridge.classList.add('plan-phase');
        planCard.classList.add('visible');
        for (let step = 0; step < 5; step++) later(() => lightStage(step), 280 + step * 650);
        later(() => epigram.classList.add('visible'), 3500);
        later(shrinkPlan, 5500);
      }, 900);
    };
    const revealStoryAfterPlanDescends = () => {
      bridge.classList.add('sinking');
      later(() => {
        bridge.classList.remove('sinking');
        bridge.classList.add('story-phase');
        later(() => typeParagraph(storyOne, 42, () => {
          later(() => typeParagraph(storyTwo, 40, () => later(showPlan, 700)), 500);
        }), 380);
      }, 1350);
    };
    later(revealStoryAfterPlanDescends, 3000);
  }

  window.routeEntryFlash = (target, current) => {
    if (window.entryFlashBypass) return false;
    const route = window.TOUR?.warningTransition || { from: 0, to: 1 };
    if (Number(current) !== Number(route.from) || Number(target) !== Number(route.to)) return false;
    if (flashRunning) return true;
    flashRunning = true;
    const showFlash = () => {
      entryFlash.setAttribute('aria-hidden', 'false');
      entryFlash.classList.add('active');
      flashTimer = setTimeout(() => {
        entryFlash.classList.remove('active');
        entryFlash.setAttribute('aria-hidden', 'true');
        flashTimer = setTimeout(() => {
          flashRunning = false;
          window.entryFlashBypass = true;
          window.change(target);
          window.entryFlashBypass = false;
        }, 420);
      }, window.TOUR?.transitionImage ? 1350 : 1150);
    };
    const flashImage = entryFlash.querySelector('.entry-flash-image');
    if (flashImage && !flashImage.complete) {
      flashImage.addEventListener('load', showFlash, { once: true });
      flashImage.addEventListener('error', () => {
        flashImage.remove();
        entryFlash.classList.remove('image-only');
        entryFlash.innerHTML = `<div><h1 class="entry-flash-title">明蜀王陵 · ${window.TOUR?.title || '昭王陵'}</h1><div class="entry-flash-note">由此入陵</div></div>`;
        showFlash();
      }, { once: true });
    } else if (flashImage && !flashImage.naturalWidth) {
      flashImage.remove();
      entryFlash.classList.remove('image-only');
      entryFlash.innerHTML = `<div><h1 class="entry-flash-title">明蜀王陵 · ${window.TOUR?.title || '昭王陵'}</h1><div class="entry-flash-note">由此入陵</div></div>`;
      showFlash();
    } else showFlash();
    return true;
  };

  window.routeEntryTransition = (target, current) => {
    if (window.entryBridgeBypass) return false;
    if (window.TOUR?.bridgeTransition === false) return false;
    if (Number(current) !== 1 || Number(target) !== 2) return false;
    runBridge(() => {
      window.playExploreFootsteps?.();
      window.entryBridgeBypass = true;
      window.change(target);
      window.entryBridgeBypass = false;
      window.updateTombMap(target);
    });
    return true;
  };

  bridge.querySelector('.bridge-skip').addEventListener('click', finishImmediately);
  document.addEventListener('keydown', (event) => {
    if (flashRunning && event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      clearTimeout(flashTimer);
      flashRunning = false;
      entryFlash.classList.remove('active');
      entryFlash.setAttribute('aria-hidden', 'true');
      window.entryFlashBypass = true;
      window.change(Number((window.TOUR?.warningTransition || { to: 1 }).to));
      window.entryFlashBypass = false;
      return;
    }
    if (running && event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      finishImmediately();
    }
  }, true);

  const backScene = document.querySelector('#backScene');
  backScene?.addEventListener('click', () => {
    document.querySelector('#panelMask')?.classList.remove('show');
    document.querySelector('#viewer')?.classList.remove('show');
    const active = Number(document.querySelector('.route-stop.active')?.dataset.i || 0);
    if (active > 0) window.change(active - 1);
    else window.location.href = '../1%20%E5%9C%B0%E5%9B%BE%E9%A1%B5/map.html';
  });

  window.openPinDetail = (pin) => {
    const scenes = pin.scenes || [];
    const details = pin.details || [];
    const isDestination = (item) => window.TOUR.scenes.findIndex((scene) => scene.src === item.src);

    const panel = document.querySelector('.panel');
    const title = document.querySelector('#panelTitle');
    const text = document.querySelector('#panelText');
    const gallery = document.querySelector('#panelGallery');
    const media = document.querySelector('#media');
    const panelMask = document.querySelector('#panelMask');
    panel.classList.remove('with-gallery');
    title.textContent = pin.title || pin.label || '場景解讀';
    const overviewIntro = '僖王陵于1978年发掘，墓主为明太祖朱元璋曾孙、明朝第三代蜀王朱友壎。地面四周原建有陵墙，沿中轴线建有大门、神道、享殿、方城明楼等建筑，明末毁于战火。';
    text.textContent = pin.intro || (pin.title === '概览' ? overviewIntro : '');
    gallery.replaceChildren();
    media.replaceChildren();

    const images = scenes.filter((item) => isDestination(item) < 0).concat(details);
    if (images.length) {
      panel.classList.add('with-gallery');
      let selected = 0;
      const imageFrame = document.createElement('div');
      imageFrame.className = 'panel-gallery-image';
      const image = document.createElement('img');
      image.alt = `${title.textContent} 相关图像`;
      imageFrame.append(image);
      const caption = document.createElement('div');
      caption.className = 'panel-gallery-caption';
      const controls = document.createElement('div');
      controls.className = 'panel-gallery-controls';
      const previous = document.createElement('button');
      previous.type = 'button';
      previous.textContent = '← 上一张';
      previous.setAttribute('aria-label', '查看上一张图片');
      const count = document.createElement('span');
      count.className = 'panel-gallery-count';
      const next = document.createElement('button');
      next.type = 'button';
      next.textContent = '下一张 →';
      next.setAttribute('aria-label', '查看下一张图片');
      controls.append(previous, count, next);

      const renderImage = () => {
        image.src = encodeURI(images[selected].src);
        caption.textContent = `${title.textContent} · ${selected + 1} / ${images.length}`;
        count.textContent = images.length > 1 ? `${selected + 1} / ${images.length}` : '图像';
        previous.disabled = images.length < 2;
        next.disabled = images.length < 2;
      };
      previous.onclick = () => { selected = (selected + images.length - 1) % images.length; renderImage(); };
      next.onclick = () => { selected = (selected + 1) % images.length; renderImage(); };
      gallery.append(imageFrame, caption, controls);
      renderImage();
    }

    const hasSceneRoute = scenes.some((item) => isDestination(item) >= 0);
    if (!pin.intro && hasSceneRoute) text.textContent = '沿中轴向前推动摇杆，即可继续深入下一空间。';
    else if (!pin.intro && !scenes.length && !details.length) text.textContent = '此处暂无补充内容。';
    panelMask.classList.add('show');
  };

  window.updateTombMap(0);
})();
