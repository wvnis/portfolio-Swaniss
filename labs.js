/***********************
 * 1) Convertisseur IP *
 ***********************/
function parseIPv4(str){
  const oct = str.trim().split('.');
  if (oct.length !== 4) return null;
  const n = oct.map(v => Number(v));
  if (n.some(v => !Number.isInteger(v) || v < 0 || v > 255)) return null;
  return n;
}
function ipv4ToInt(oct){
  return ((oct[0]<<24) >>> 0) + (oct[1]<<16) + (oct[2]<<8) + (oct[3]>>>0);
}
function intToIPv4(u32){
  return [(u32>>>24)&255,(u32>>>16)&255,(u32>>>8)&255,u32&255].join('.');
}
function toBinDotted(oct){ return oct.map(n => n.toString(2).padStart(8,'0')).join('.'); }

function maskToCidr(maskStr){
  const m = parseIPv4(maskStr);
  if (!m) return null;
  const bits = toBinDotted(m).replace(/\./g,'');
  if (!/^1+0+$/.test(bits) && bits !== '1'.repeat(32) && bits !== '0'.repeat(32)) return null;
  return bits.indexOf('0') === -1 ? 32 : bits.indexOf('0');
}
function cidrToMask(cidr){
  const n = Number(cidr);
  if (!Number.isInteger(n) || n < 0 || n > 32) return null;
  const ones = n === 0 ? 0 : (0xFFFFFFFF << (32-n)) >>> 0;
  return intToIPv4(ones);
}

function onConvert(){
  const ipStr   = document.getElementById('ipIn').value.trim();
  const maskStr = document.getElementById('maskIn').value.trim();
  const out     = document.getElementById('convOut');

  if (!ipStr || !maskStr) { out.textContent = "⚠️ Entre une IP ET un masque."; return; }
  const ipOct = parseIPv4(ipStr);
  if (!ipOct){ out.textContent = "❌ IP invalide."; return; }
  const cidr = maskToCidr(maskStr);
  if (cidr === null){ out.textContent = "❌ Masque invalide (doit être contigu, ex: 255.255.255.0)."; return; }

  const ipInt   = ipv4ToInt(ipOct);
  const maskInt = ipv4ToInt(parseIPv4(maskStr));
  const netInt  = (ipInt & maskInt) >>> 0;
  const wildInt = (~maskInt) >>> 0;
  const bcastInt = (netInt | wildInt) >>> 0;

  let firstHost = "-", lastHost = "-", usable = 0;
  if (cidr < 31) {
    firstHost = intToIPv4((netInt + 1) >>> 0);
    lastHost  = intToIPv4((bcastInt - 1) >>> 0);
    usable    = Math.max(0, (2 ** (32 - cidr)) - 2);
  }

  out.textContent =
`IP:             ${ipStr}
IP (bin):       ${toBinDotted(ipOct)}
Masque:         ${maskStr}  (/ ${cidr})
Masque (bin):   ${toBinDotted(parseIPv4(maskStr))}
Réseau:         ${intToIPv4(netInt)}/${cidr}
Broadcast:      ${intToIPv4(bcastInt)}
Première IP:    ${firstHost}
Dernière IP:    ${lastHost}
Hôtes utilisables: ${usable}`;
}

/*******************************
 * 3) Visualisation réseau     *
 *******************************/
function setupTopology(){
  const info = document.getElementById('topoInfo');
  const topo = document.getElementById('topology');
  const svg  = document.getElementById('topoLines');

  const EDGES = [
    ['pc','sw'], ['pc','r1'], ['pc','fw'],
    ['sw','srv'], ['r1','dns'], ['fw','srv'], ['fw','db']
  ];

  const $ = sel => topo.querySelector(sel);
  const nodeCenter = (el)=>{
    const r = el.getBoundingClientRect();
    const p = topo.getBoundingClientRect();
    return { x: r.left - p.left + r.width/2, y: r.top - p.top + r.height/2 };
  };

  function drawLines(){
    svg.innerHTML = `
      <defs>
        <linearGradient id="gradTopo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#7c5cff"/><stop offset="100%" stop-color="#00e0a4"/>
        </linearGradient>
      </defs>`;
    EDGES.forEach(([a,b])=>{
      const A = $(`.node[data-id="${a}"]`);
      const B = $(`.node[data-id="${b}"]`);
      if(!A || !B) return;
      const pa = nodeCenter(A), pb = nodeCenter(B);
      const line = document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1', pa.x); line.setAttribute('y1', pa.y);
      line.setAttribute('x2', pb.x); line.setAttribute('y2', pb.y);
      line.dataset.edge = `${a}-${b}`;
      svg.appendChild(line);
    });
  }

  topo.querySelectorAll('.node').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const name = btn.dataset.name || 'Nœud';
      const extra = btn.dataset.info || '';
      info.textContent = `• ${name}: ${extra}${btn.classList.contains('down') ? ' — (DOWN)' : ''}`;
    });
  });

  document.querySelectorAll('[data-toggle]').forEach(b=>{
    b.addEventListener('click', ()=>{
      const id = b.getAttribute('data-toggle');
      const node = topo.querySelector(`.node[data-id="${id}"]`);
      if (!node) return;
      node.classList.toggle('down');
      info.textContent = node.classList.contains('down')
        ? `⚠️ ${node.dataset.name} est DOWN.`
        : `✅ ${node.dataset.name} est UP.`;
    });
  });

  function clearHL(){
    topo.querySelectorAll('.node.hl').forEach(n=>n.classList.remove('hl'));
    svg.querySelectorAll('line.hl').forEach(l=>l.classList.remove('hl'));
  }
  function hlPath(nodes){
    clearHL();
    nodes.forEach(id => topo.querySelector(`.node[data-id="${id}"]`)?.classList.add('hl'));
    for(let i=0;i<nodes.length-1;i++){
      const a = nodes[i], b = nodes[i+1];
      const line = svg.querySelector(`line[data-edge="${a}-${b}"], line[data-edge="${b}-${a}"]`);
      if (line) line.classList.add('hl');
    }
  }

  document.getElementById('btnPathSrv')?.addEventListener('click', ()=>{
    hlPath(['pc','sw','r1','fw','srv']);
    info.textContent = 'Chemin client → serveur';
  });
  document.getElementById('btnPathDns')?.addEventListener('click', ()=>{
    hlPath(['pc','sw','r1','dns']);
    info.textContent = 'Chemin client → DNS';
  });
  document.getElementById('btnResetTopo')?.addEventListener('click', ()=>{
    clearHL(); info.textContent = 'Topo réinitialisée.';
  });

  const ro = new ResizeObserver(()=> drawLines());
  ro.observe(topo);
  drawLines();
}

/*************
 * Bind UI   *
 *************/
window.addEventListener('DOMContentLoaded', ()=>{
  document.getElementById('btnConv')?.addEventListener('click', onConvert);
  document.getElementById('btnClearConv')?.addEventListener('click', ()=>{
    document.getElementById('ipIn').value = '';
    document.getElementById('maskIn').value = '';
    document.getElementById('convOut').textContent = '';
  });

  setupTopology();
});
