(() => {
  const scenes = window.TOUR?.scenes || [];
  const img = document.querySelector('#sceneImg');
  const camera = document.querySelector('#camera');
  const curtain = document.querySelector('#travelCurtain');
  const stick = document.querySelector('#stickRing');
  const knob = document.querySelector('#stickKnob');
  const soundButton = document.querySelector('#soundToggle');
  const ending = document.querySelector('#endingReveal');
  const room = document.querySelector('#room');
  if (!img || !camera || !curtain || !window.change) return;

  const originalChange = window.change;
  let activeScene = 0;
  let travel = null;
  let approachShown = false;
  let approachPreviewed = false;
  let approachPreviewTimer = 0;
  let movement = { x: 0, z: 0 };
  let direction = { x: 0, y: 0 };
  let movementFrame = 0;
  let previousFrameTime = 0;
  let lastStepTime = 0;
  let stickPointer = null;
  let audioEnabled = true;
  let audioContext = null;
  let roomToneGain = null;
  const footstepClip = new Audio(encodeURI(window.TOUR?.footstepSrc || '音效/脚步声.mp3'));
  footstepClip.preload = 'auto';
  footstepClip.volume = .75;
  const pickupClip = new Audio(encodeURI(window.TOUR?.pickupSrc || '音效/拾取物品声音.mp3'));
  pickupClip.preload = 'auto';
  pickupClip.volume = .4;
  const sceneClip = new Audio(encodeURI(window.TOUR?.sceneSoundSrc || '音效/出现.mp3'));
  sceneClip.preload = 'auto';
  sceneClip.volume = .2;
  let mediaUnlocked = false;
  let endingShown = false;
  let endingTimer = 0;
  let advanceLocked = false;
  let pendingScene = null;
  const visited = new Set();
  const discoveredFinalPins = new Set();

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function applySceneDepth(index) {
    if (!room) return;
    // Surface stays natural; the passage is dim, the inscription hall is
    // deliberately brighter for reading, then the rear rooms recede into dark.
    const levels = window.TOUR?.depthLevels || [1, 1, 1, .82, .60, .42, .32];
    room.dataset.depth = String(index);
    room.style.setProperty('--room-brightness', String(levels[index] ?? .13));
    room.dataset.lighting = (levels[index] ?? .13) >= .95 ? 'open' : 'dark';
  }
  applySceneDepth(activeScene);

  function initAudio() {
    if (!audioEnabled) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContext) {
      audioContext = new AudioContextClass();
      const length = audioContext.sampleRate * 2;
      const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        last = (last + .025 * (Math.random() * 2 - 1)) / 1.025;
        data[i] = last * 3.5;
      }
      const source = audioContext.createBufferSource();
      const lowpass = audioContext.createBiquadFilter();
      roomToneGain = audioContext.createGain();
      source.buffer = buffer;
      source.loop = true;
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 520;
      roomToneGain.gain.value = .004;
      source.connect(lowpass).connect(roomToneGain).connect(audioContext.destination);
      source.start();
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  }

  function unlockMedia() {
    if (mediaUnlocked) return;
    mediaUnlocked = true;
    [footstepClip, pickupClip, sceneClip].forEach((clip) => {
      clip.muted = true;
      const attempt = clip.play();
      if (attempt?.then) attempt.then(() => {
        clip.pause();
        clip.currentTime = 0;
        clip.muted = false;
      }).catch(() => { clip.muted = false; });
      else clip.muted = false;
    });
  }

  function makeFootstep(when, weight) {
    if (!audioContext || !audioEnabled) return;
    const duration = .18;
    const length = Math.floor(audioContext.sampleRate * duration);
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
    const noise = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const noiseGain = audioContext.createGain();
    noise.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 230 + Math.random() * 110;
    filter.Q.value = .7;
    noiseGain.gain.setValueAtTime(.0001, when);
    noiseGain.gain.exponentialRampToValueAtTime(.026 * weight, when + .012);
    noiseGain.gain.exponentialRampToValueAtTime(.0001, when + duration);
    noise.connect(filter).connect(noiseGain).connect(audioContext.destination);
    noise.start(when);
    noise.stop(when + duration);

    const thud = audioContext.createOscillator();
    const thudGain = audioContext.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(72 + Math.random() * 10, when);
    thud.frequency.exponentialRampToValueAtTime(47, when + .12);
    thudGain.gain.setValueAtTime(.0001, when);
    thudGain.gain.exponentialRampToValueAtTime(.012 * weight, when + .01);
    thudGain.gain.exponentialRampToValueAtTime(.0001, when + .14);
    thud.connect(thudGain).connect(audioContext.destination);
    thud.start(when);
    thud.stop(when + .15);
  }

  function singleStep(weight = .7) {
    initAudio();
    if (!audioEnabled) return;
    footstepClip.currentTime = 0;
    if (audioContext) makeFootstep(audioContext.currentTime + .01, Math.max(.28, weight));
    const attempt = footstepClip.play();
    attempt?.catch?.(() => { if (audioContext && audioEnabled) makeFootstep(audioContext.currentTime + .01, Math.max(.32, weight)); });
  }

  function footsteps() {
    initAudio();
    if (!audioEnabled) return;
    singleStep();
    setTimeout(() => { if (audioEnabled) singleStep(); }, 470);
    setTimeout(() => { if (audioEnabled) singleStep(); }, 940);
  }

  function clickSound() {
    if (!audioEnabled) return;
    pickupClip.currentTime = 0;
    const attempt = pickupClip.play();
    attempt?.catch?.((error) => console.warn('点位音效未能播放', pickupClip.currentSrc, error));
    initAudio();
    if (!audioContext || !audioEnabled) return;
    const now = audioContext.currentTime;
    const tone = audioContext.createOscillator();
    const gain = audioContext.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(760, now);
    tone.frequency.exponentialRampToValueAtTime(430, now + .075);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.006, now + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .09);
    tone.connect(gain).connect(audioContext.destination);
    tone.start(now);
    tone.stop(now + .095);
  }

  function endingChime() {
    initAudio();
    if (!audioContext || !audioEnabled) return;
    const start = audioContext.currentTime + .04;
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const tone = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const at = start + index * .12;
      tone.type = 'sine';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.014, at + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, at + .65);
      tone.connect(gain).connect(audioContext.destination);
      tone.start(at);
      tone.stop(at + .68);
    });
  }

  window.playExploreFootsteps = footsteps;
  window.playExploreStep = singleStep;

  function alignHotspots() {
    const scene = scenes[activeScene];
    if (!scene || !img.naturalWidth || !img.naturalHeight) return;
    // Match object-fit: contain, but cap at native pixels so low-res source
    // images are never enlarged to fill the viewport.
    const scale = Math.min(1, innerWidth / img.naturalWidth, innerHeight / img.naturalHeight);
    const offsetX = (innerWidth - img.naturalWidth * scale) / 2;
    const offsetY = (innerHeight - img.naturalHeight * scale) / 2;
    document.querySelectorAll('#hotspots .hotspot').forEach((button, i) => {
      const pin = scene.pins?.[i];
      if (!pin) return;
      const point = approachShown && pin.near ? pin.near : pin;
      const x = offsetX + (Number(point.x) / 100) * img.naturalWidth * scale;
      const y = offsetY + (Number(point.y) / 100) * img.naturalHeight * scale;
      button.style.left = `${(x / innerWidth) * 100}%`;
      button.style.top = `${(y / innerHeight) * 100}%`;
      const title = String(pin.title || '');
      const focusName = title.includes('石棺床') ? 'bed' : title.includes('双龙') ? 'dragon' : '';
      if (activeScene === 5 && focusName) {
        document.querySelector('#hotspots')?.style.setProperty(`--focus-${focusName}-x`, `${x}px`);
        document.querySelector('#hotspots')?.style.setProperty(`--focus-${focusName}-y`, `${y}px`);
      }
    });
  }

  function renderCamera() {
    const z = movement.z;
    // Scene movement comes from the authored approach photos and scene changes;
    // avoid digital zoom that would soften the original photographs.
    const zoom = 0;
    const retreat = 0;
    const x = -movement.x * Math.min(innerWidth * .052, 56);
    const y = Math.max(0, z) * 24 - Math.max(0, -z) * 16;
    camera.style.transform = `translate3d(${x}px,${y}px,0) scale(${1 + zoom - retreat})`;
  }

  function loadApproach(near) {
    const scene = scenes[activeScene];
    if (!scene?.approach || approachShown === near) return;
    approachShown = near;
    const source = near ? scene.approach.src : scene.src;
    curtain.classList.add('turning');
    document.querySelector('#room')?.style.setProperty('--scene-bg', `url("${encodeURI(source)}")`);
    img.style.opacity = 0;
    img.addEventListener('load', () => {
      window.fit?.();
      alignHotspots();
      setTimeout(() => curtain.classList.remove('turning'), 180);
      if (near) {
        clearTimeout(approachPreviewTimer);
        approachPreviewTimer = setTimeout(() => {
          if (approachShown) { approachPreviewed = true; loadApproach(false); }
        }, 1900);
      }
    }, { once: true });
    img.addEventListener('error', () => curtain.classList.remove('turning'), { once: true });
    img.src = encodeURI(source);
    img.alt = near ? `${scene.title} · 走近墓门` : scene.title;
  }

  function resetMovement() {
    if (movementFrame) cancelAnimationFrame(movementFrame);
    movementFrame = 0;
    movement = { x: 0, z: 0 };
    direction = { x: 0, y: 0 };
    if (stickPointer !== null) {
      try { stick?.releasePointerCapture(stickPointer); } catch (_) {}
      stickPointer = null;
    }
    approachShown = false;
    approachPreviewed = false;
    clearTimeout(approachPreviewTimer);
    if (knob) { knob.style.left = '50%'; knob.style.top = '50%'; }
    renderCamera();
  }

  function maybeShowEnding() {
    visited.add(activeScene);
    const finalPins = scenes.at(-1)?.pins || [];
    if (activeScene !== scenes.length - 1 || endingShown || !finalPins.length || !finalPins.every((pin) => discoveredFinalPins.has(pin.id || pin.title))) return;
    endingShown = true;
    endingTimer = setTimeout(() => {
      endingTimer = 0;
      if (activeScene !== scenes.length - 1 || travel || Math.hypot(direction.x, direction.y) > .045 || document.querySelector('#panelMask.show, #viewer.show')) { endingShown = false; return; }
      endingChime();
      ending?.classList.add('visible');
      ending?.setAttribute('aria-hidden', 'false');
    }, 420);
  }

  function cancelPendingEnding() {
    if (!endingTimer) return;
    clearTimeout(endingTimer);
    endingTimer = 0;
    endingShown = false;
  }

  window.noteExplorePin = (pin) => {
    if (activeScene !== scenes.length - 1 || !pin) return;
    discoveredFinalPins.add(pin.id || pin.title);
  };
  window.checkExploreEnding = maybeShowEnding;

  function finishTravel(target) {
    if (!travel || travel.target !== target || travel.revealing) return;
    travel.revealing = true;
    setTimeout(() => {
      if (!travel || travel.target !== target) return;
      curtain.classList.remove('black');
      setTimeout(() => {
        if (travel?.target !== target) return;
        travel = null;
      }, 1500);
    }, 720);
  }

  function runTravel(target) {
    if (travel) return;
    travel = { target, revealing: false };
    curtain.classList.remove('turning');
    curtain.classList.add('black');
    footsteps();
    setTimeout(() => {
      if (!travel || travel.target !== target) return;
      activeScene = target;
      applySceneDepth(target);
      resetMovement();
      window.roomTravelBypass = true;
      originalChange(target);
      window.roomTravelBypass = false;
      setTimeout(() => finishTravel(target), 5200);
    }, 1750);
  }

  window.change = (sceneIndex) => {
    const target = (Number(sceneIndex) + scenes.length) % scenes.length;
    const from = activeScene;
    if (target !== from) {
      cancelPendingEnding();
      resetMovement();
    }
    if (target !== from) initAudio();
    if (window.roomTravelBypass) {
      activeScene = target;
      pendingScene = target;
      applySceneDepth(target);
      resetMovement();
      return originalChange(sceneIndex);
    }
    // Keep the authored entrance and palace-to-tomb sequences intact.
    if (target > from && ((from === 0 && target === 1) || (from === 1 && target === 2))) footsteps();
    if (target !== from && !((from === 0 && target === 1) || (from === 1 && target === 2))) {
      pendingScene = target;
      runTravel(target);
      return true;
    }
    activeScene = target;
    pendingScene = target;
    applySceneDepth(target);
    return originalChange(sceneIndex);
  };

  function updateJoystick(event) {
    const rect = stick.getBoundingClientRect();
    const radius = rect.width / 2 - 30;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, radius / length);
    const x = dx * scale;
    const y = dy * scale;
    direction = { x: x / radius, y: y / radius };
    knob.style.left = `calc(50% + ${x}px)`;
    knob.style.top = `calc(50% + ${y}px)`;
    if (!movementFrame) {
      previousFrameTime = performance.now();
      movementFrame = requestAnimationFrame(moveFrame);
    }
  }

  function moveFrame(time) {
    if (document.querySelector('#panelMask.show, #viewer.show') || ending?.classList.contains('visible')) {
      direction = { x: 0, y: 0 };
      movementFrame = 0;
      if (knob) { knob.style.left = '50%'; knob.style.top = '50%'; }
      return;
    }
    if (travel || curtain.classList.contains('black')) { movementFrame = 0; return; }
    const dt = Math.min(.05, Math.max(.008, (time - previousFrameTime) / 1000));
    previousFrameTime = time;
    const intensity = Math.hypot(direction.x, direction.y);
    if (intensity < .045) { movementFrame = 0; return; }
    movement.x = clamp(movement.x + direction.x * dt * .65, -1, 1);
    const travelAxis = Math.abs(direction.y) >= .24 ? direction.y : 0;
    if (travelAxis) movement.z = clamp(movement.z - travelAxis * dt * .82, -.24, 1);
    renderCamera();

    const approach = scenes[activeScene]?.approach;
    if (approach && !approachShown && !approachPreviewed && movement.z > .3) loadApproach(true);
    if (approachShown && movement.z < .18) { clearTimeout(approachPreviewTimer); loadApproach(false); }

    const forwardThreshold = scenes[activeScene]?.approach ? .72 : .55;
    if (!advanceLocked && direction.y < -.24 && movement.z >= forwardThreshold && activeScene < scenes.length - 1) {
      advanceLocked = true;
      movementFrame = 0;
      window.change(activeScene + 1);
      return;
    }
    if (!advanceLocked && direction.y > .24 && movement.z <= -.16 && activeScene > 0) {
      advanceLocked = true;
      movementFrame = 0;
      window.change(activeScene - 1);
      return;
    }

    if (direction.y < -.24 && time - lastStepTime > 740 / Math.max(.48, intensity)) {
      singleStep(.52);
      lastStepTime = time;
    }
    movementFrame = requestAnimationFrame(moveFrame);
  }

  stick?.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    unlockMedia();
    cancelPendingEnding();
    initAudio();
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    updateJoystick(event);
  });
  stick?.addEventListener('pointermove', (event) => {
    if (event.pointerId === stickPointer) {
      cancelPendingEnding();
      updateJoystick(event);
    }
  });
  const releaseStick = (event) => {
    if (event.pointerId !== stickPointer) return;
    stickPointer = null;
    direction = { x: 0, y: 0 };
    if (knob) { knob.style.left = '50%'; knob.style.top = '50%'; }
  };
  stick?.addEventListener('pointerup', releaseStick);
  stick?.addEventListener('pointercancel', releaseStick);

  const keyVector = new Set();
  function syncKeyboard() {
    direction = {
      x: Number(keyVector.has('ArrowRight') || keyVector.has('d')) - Number(keyVector.has('ArrowLeft') || keyVector.has('a')),
      y: Number(keyVector.has('ArrowDown') || keyVector.has('s')) - Number(keyVector.has('ArrowUp') || keyVector.has('w')),
    };
    if ((Math.abs(direction.x) + Math.abs(direction.y)) && !movementFrame) {
      initAudio();
      previousFrameTime = performance.now();
      movementFrame = requestAnimationFrame(moveFrame);
    }
  }
  document.addEventListener('keydown', (event) => {
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(event.key)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    unlockMedia();
    if (document.querySelector('#panelMask.show') || ending?.classList.contains('visible') || travel || curtain.classList.contains('black')) {
      keyVector.delete(event.key);
      direction = { x: 0, y: 0 };
      return;
    }
    keyVector.add(event.key);
    syncKeyboard();
  }, true);
  document.addEventListener('keyup', (event) => {
    keyVector.delete(event.key);
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(event.key)) syncKeyboard();
  }, true);

  document.addEventListener('click', (event) => {
    unlockMedia();
    if (event.target.closest('.hotspot')) clickSound();
  }, true);
  document.querySelector('#soundToggle')?.addEventListener('click', () => {
    audioEnabled = !audioEnabled;
    soundButton.textContent = `声景：${audioEnabled ? '开' : '关'}`;
    soundButton.setAttribute('aria-pressed', String(audioEnabled));
    if (audioEnabled) initAudio();
    if (audioEnabled) unlockMedia();
    if (!audioEnabled) [footstepClip, pickupClip, sceneClip].forEach((clip) => clip.pause());
    if (roomToneGain && audioContext) roomToneGain.gain.setTargetAtTime(audioEnabled ? .004 : .0001, audioContext.currentTime, .3);
  });
  document.querySelector('#endingClose')?.addEventListener('click', () => {
    ending?.classList.remove('visible');
    ending?.setAttribute('aria-hidden', 'true');
  });

  img.addEventListener('load', () => {
    alignHotspots();
    if (pendingScene === activeScene) {
      pendingScene = null;
      advanceLocked = false;
      if (audioEnabled && mediaUnlocked) {
        sceneClip.currentTime = 0;
        sceneClip.play().catch(() => {});
      }
      if (stickPointer !== null && Math.hypot(direction.x, direction.y) > .045 && !movementFrame && !travel) {
        previousFrameTime = performance.now();
        movementFrame = requestAnimationFrame(moveFrame);
      }
    }
    maybeShowEnding();
    if (travel && travel.target === activeScene) finishTravel(activeScene);
  });
  img.addEventListener('error', () => {
    if (travel && travel.target === activeScene) finishTravel(activeScene);
    curtain.classList.remove('turning');
  });

  addEventListener('resize', alignHotspots);
})();
