// Thème clair/sombre via switch
const root = document.documentElement;
const toggle = document.getElementById('themeToggle');

const saved = localStorage.getItem('theme');
if (saved === 'light') {
  root.classList.add('light');
  if (toggle) toggle.checked = true;
}

toggle?.addEventListener('change', ()=>{
  const toLight = toggle.checked;
  root.classList.toggle('light', toLight);
  localStorage.setItem('theme', toLight ? 'light' : 'dark');
});

// Apparition au scroll des éléments .reveal
const observer = new IntersectionObserver((entries)=>{
  entries.forEach(en => { if (en.isIntersecting) en.target.classList.add('revealed'); });
},{threshold:0.1});
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Compteur animé pour .num
function animateCounters(){
  document.querySelectorAll('.num').forEach(el=>{
    const target = +el.dataset.count || 0;
    let cur = 0;
    const step = Math.max(1, Math.ceil(target/50));
    const iv = setInterval(()=>{
      cur += step;
      if(cur >= target){ cur = target; clearInterval(iv); }
      el.textContent = cur;
    }, 20);
  });
}
window.addEventListener('load', animateCounters);

// ===== Carrousel (projets) =====
function initCarousel(id){
  const root  = document.getElementById(id);
  if(!root) return;

  const track = root.querySelector('.carousel-track');
  const slides = Array.from(track.querySelectorAll('.slide'));
  const prev  = root.querySelector('[data-dir="prev"]');
  const next  = root.querySelector('[data-dir="next"]');
  const dotsWrap = root.querySelector('.carousel-dots');

  // Build dots (sécurisé si l’élément existe)
  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slides.forEach((_,i)=>{
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Aller au slide ${i+1}`);
      b.addEventListener('click', ()=> goTo(i, true));
      dotsWrap.appendChild(b);
    });
  }

  const getGap = () => parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || 18);
  const slideWidth = () => slides[0]?.getBoundingClientRect().width || track.clientWidth*0.9;
  const step = () => slideWidth() + getGap();

  let index = 0;
  function clamp(i){ return Math.max(0, Math.min(i, slides.length-1)); }

  function goTo(i, smooth=false){
    index = clamp(i);
    const x = slides[index].offsetLeft - parseFloat(getComputedStyle(track).paddingLeft||0);
    track.scrollTo({ left:x, behavior: smooth ? 'smooth' : 'auto' });
    updateUI();
  }

  function updateIndexFromScroll(){
    const left = track.scrollLeft;
    let best = 0, bestDist = Infinity;
    slides.forEach((sl,i)=>{
      const dist = Math.abs(sl.offsetLeft - left);
      if (dist < bestDist){ bestDist = dist; best = i; }
    });
    index = best;
    updateUI();
  }

  function updateUI(){
    const maxScroll = track.scrollWidth - track.clientWidth - 2;
    if (prev) prev.disabled = track.scrollLeft <= 2 || index === 0;
    if (next) next.disabled = track.scrollLeft >= maxScroll || index === slides.length-1;
    if (dotsWrap){
      dotsWrap.querySelectorAll('button').forEach((d,i)=>{
        d.setAttribute('aria-current', i===index ? 'true' : 'false');
      });
    }
  }

  function scrollByDir(dir){ goTo(index + dir, true); }

  prev?.addEventListener('click', ()=> scrollByDir(-1));
  next?.addEventListener('click', ()=> scrollByDir(1));
  track.addEventListener('scroll', ()=> { requestAnimationFrame(updateIndexFromScroll); }, {passive:true});
  window.addEventListener('resize', ()=> goTo(index));
  goTo(0);

  // Drag souris / touch
  let isDown=false, startX=0, startLeft=0;
  const start = (x)=>{ isDown=true; startX=x; startLeft=track.scrollLeft; track.classList.add('dragging'); };
  const move  = (x)=>{ if(!isDown) return; track.scrollLeft = startLeft - (x - startX); };
  const end   = ()=>{ isDown=false; track.classList.remove('dragging'); };

  track.addEventListener('mousedown', e=> start(e.clientX));
  track.addEventListener('mousemove', e=> move(e.clientX));
  window.addEventListener('mouseup', end);

  track.addEventListener('touchstart', e=> start(e.touches[0].clientX), {passive:true});
  track.addEventListener('touchmove',  e=> move(e.touches[0].clientX),  {passive:true});
  track.addEventListener('touchend', end);

  // Accessibilité clavier
  track.setAttribute('tabindex','0');
  track.addEventListener('keydown', (e)=>{
    if (e.key === 'ArrowRight') { e.preventDefault(); scrollByDir(1); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); scrollByDir(-1); }
  });

  // ----- Autoplay (optionnel via data-*) -----
  const autoplay = root.dataset.autoplay === 'true';
  const interval = Math.max(2000, parseInt(root.dataset.interval||'4000',10));
  let timer = null;

  function play(){
    if (!autoplay) return;
    stop();
    timer = setInterval(()=>{
      if (index >= slides.length-1) { goTo(0, true); }
      else { scrollByDir(1); }
    }, interval);
  }
  function stop(){ if (timer) { clearInterval(timer); timer = null; } }

  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', play);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', play);
  track.addEventListener('mousedown', stop);
  track.addEventListener('touchstart', stop, {passive:true});
  track.addEventListener('touchend', play);

  play();
}
window.addEventListener('DOMContentLoaded', ()=>{ initCarousel('projCarousel'); });

// ==== Loader ====
function hideLoader(){
  const l = document.getElementById('loader');
  if(!l) return;
  l.classList.add('hide');
  setTimeout(()=> l.remove(), 450);
}
window.addEventListener('load', hideLoader);
setTimeout(hideLoader, 4000);
