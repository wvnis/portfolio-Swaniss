const services = [
  { name: "Site Web", status: "up" },
  { name: "API", status: "up" },
  { name: "Base de données", status: "up" }
];

let ticks = 0, downTicks = 0;

function renderServices(){
  const wrap = document.getElementById("services");
  if (!wrap) return;
  wrap.innerHTML = "";
  services.forEach(s=>{
    const statusText = s.status === "up" ? "✅ UP" : "❌ DOWN";
    const badgeClass = s.status === "up" ? "badge up" : "badge down";
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = `
      <h3 style="margin-top:0">${s.name}</h3>
      <p><span class="${badgeClass}">${statusText}</span></p>
    `;
    wrap.appendChild(div);
  });
}

function logIncident(msg){
  const ul = document.getElementById("incidentLog");
  if (!ul) return;
  const li = document.createElement("li");
  li.textContent = new Date().toLocaleTimeString()+" — "+msg;
  ul.prepend(li);
}

document.getElementById("simulateDown")?.addEventListener("click", ()=>{
  const i = Math.floor(Math.random()*services.length);
  services[i].status = services[i].status==="up" ? "down" : "up";
  logIncident(`${services[i].name} est ${services[i].status.toUpperCase()}`);
  renderServices();
});

function updateClock(){
  const el = document.getElementById('clock');
  if (el) el.textContent = new Date().toLocaleString();
}
setInterval(updateClock, 1000); updateClock();

setInterval(()=>{
  ticks++;
  const anyDown = services.some(s => s.status === "down");
  if (anyDown) downTicks++;
  const pct = ticks ? Math.round((1 - downTicks/ticks) * 100) : 100;
  const upEl = document.getElementById('uptime');
  if (upEl) upEl.textContent = pct + "%";
  renderServices();
}, 3000);

renderServices();
