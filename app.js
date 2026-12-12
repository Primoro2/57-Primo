const FORMATIONS = [
  { id: 'sapeur', name: 'SAPEUR / DÉMINAGE & FORTIFICATIONS', quota: 3 },
  { id: 'facility', name: 'FACILITY / GESTION INFRASTRUCTURE', quota: 3 },
  { id: 'inf_base', name: 'INFANTERIE DE BASE & TRANCHÉES', quota: 4 },
  { id: 'arty', name: 'ARTILLERIE (SPOTTER & SERVANT)', quota: 4 },
  { id: 'tank', name: 'BLINDÉS (CHEF DE CHAR & TIREUR)', quota: 3 },
  { id: 'logi', name: 'LOGISTIQUE FRONT & BACKLINE', quota: 2 }
];

const DAYS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI', 'DIMANCHE'];
const HOURS = ['17h-18h', '18h-19h', '19h-20h', '20h-21h', '21h-22h', '22h-23h'];

// État par défaut pour que la démo soit immédiatement parlante
const DEFAULT_STATE = {
  trainers: {
    Firetech: {
      formations: ['sapeur', 'facility'],
      slots: ['LUNDI_18h-19h', 'JEUDI_20h-21h', 'SAMEDI_18h-19h']
    },
    Catalan: {
      formations: ['facility', 'logi'],
      slots: ['VENDREDI_21h-22h']
    },
    Valkyrie: {
      formations: ['inf_base', 'arty'],
      slots: ['DIMANCHE_17h-18h']
    }
  },
  member: {
    formations: ['sapeur'],
    slots: ['JEUDI_19h-20h', 'JEUDI_20h-21h', 'SAMEDI_18h-19h']
  }
};

let state = JSON.parse(localStorage.getItem('foxhole_57e_sim')) || JSON.parse(JSON.stringify(DEFAULT_STATE));

function saveState() {
  localStorage.setItem('foxhole_57e_sim', JSON.stringify(state));
}

function resetSimulation() {
  state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  saveState();
  renderAll();
}

// Navigation entre les 2 pages
function switchPage(page, event) {
  if (event) event.preventDefault();

  document.getElementById('page-trainer').style.display = page === 'trainer' ? 'block' : 'none';
  document.getElementById('page-member').style.display = page === 'member' ? 'block' : 'none';

  document.getElementById('navTrainer').classList.toggle('active', page === 'trainer');
  document.getElementById('navMember').classList.toggle('active', page === 'member');

  const badge = document.getElementById('sidebarRoleBadge');
  badge.innerText = page === 'trainer' ? '🎓 MODE FORMATEUR' : '👤 MEMBRE';

  renderAll();
}

function filterList(query, containerId) {
  const items = document.getElementById(containerId).querySelectorAll('.check-item');
  items.forEach(item => {
    item.style.display = item.innerText.toLowerCase().includes(query.toLowerCase()) ? 'flex' : 'none';
  });
}

// =========================================================
// LOGIQUE PAGE 1 : FORMATEURS
// =========================================================
function renderTrainerFormations() {
  const trainerName = document.getElementById('trainerSelect').value;
  const trainerData = state.trainers[trainerName];
  const container = document.getElementById('trainerFormationList');
  container.innerHTML = '';

  FORMATIONS.forEach(f => {
    const checked = trainerData.formations.includes(f.id) ? 'checked' : '';
    container.innerHTML += `
      <label class="check-item">
        <span>
          <input type="checkbox" ${checked} onchange="toggleTrainerFormation('${f.id}')" />
          ${f.name}
        </span>
        <span class="badge-quota">Quota: ${f.quota}</span>
      </label>
    `;
  });
}

function toggleTrainerFormation(formationId) {
  const trainerName = document.getElementById('trainerSelect').value;
  const list = state.trainers[trainerName].formations;
  const idx = list.indexOf(formationId);
  if (idx > -1) list.splice(idx, 1);
  else list.push(formationId);

  saveState();
  renderTrainerCalendar();
}

function toggleTrainerSlot(slotKey) {
  const trainerName = document.getElementById('trainerSelect').value;
  const slots = state.trainers[trainerName].slots;
  const idx = slots.indexOf(slotKey);
  if (idx > -1) slots.splice(idx, 1);
  else slots.push(slotKey);

  saveState();
  renderTrainerCalendar();
}

function saveTrainerSlots() {
  saveState();
  alert('Disponibilités du formateur enregistrées ! Passez maintenant sur "2. Réservation Membre" pour tester le croisement.');
}

function renderTrainerCalendar() {
  renderTrainerFormations();
  const activeTrainer = document.getElementById('trainerSelect').value;
  const activeData = state.trainers[activeTrainer];
  const table = document.getElementById('trainerCalendarGrid');

  let html = '<thead><tr><th>HORAIRE</th>' + DAYS.map(d => `<th>${d}</th>`).join('') + '</tr></thead><tbody>';

  HOURS.forEach(hour => {
    html += `<tr><td class="hour-col">${hour}</td>`;
    DAYS.forEach(day => {
      const key = `${day}_${hour}`;
      const isCurrentTrainer = activeData.slots.includes(key);

      // Vérifie si un autre formateur a pris ce créneau
      const otherTrainers = Object.entries(state.trainers)
        .filter(([name, data]) => name !== activeTrainer && data.slots.includes(key))
        .map(([name]) => name);

      let cellClass = 'slot-cell';
      let label = '+';

      if (isCurrentTrainer) {
        cellClass += ' slot-trainer';
        const tags = activeData.formations.map(id => id.toUpperCase()).join(', ') || 'AUCUNE FORMA';
        label = `🎓 ${activeTrainer}<br><small>${tags}</small>`;
      } else if (otherTrainers.length > 0) {
        cellClass += ' slot-other';
        label = `👤 ${otherTrainers.join(', ')}`;
      }

      html += `<td class="${cellClass}" onclick="toggleTrainerSlot('${key}')">${label}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody>';
  table.innerHTML = html;

  const summary = document.getElementById('trainerSummaryBox');
  summary.innerHTML = activeData.slots.length
    ? activeData.slots.map(s => `• ${s.replace('_', ' ')} (${activeData.formations.join(', ') || 'aucune forma'})`).join('<br>')
    : 'Aucun créneau sélectionné pour ce formateur.';
}

// =========================================================
// LOGIQUE PAGE 2 : MEMBRES & CROISEMENT
// =========================================================
function renderMemberFormations() {
  const container = document.getElementById('memberFormationList');
  container.innerHTML = '';

  FORMATIONS.forEach(f => {
    const checked = state.member.formations.includes(f.id) ? 'checked' : '';
    container.innerHTML += `
      <label class="check-item">
        <span>
          <input type="checkbox" ${checked} onchange="toggleMemberFormation('${f.id}')" />
          ${f.name}
        </span>
        <span class="badge-quota">Quota min: ${f.quota} joueurs</span>
      </label>
    `;
  });
}

function toggleMemberFormation(formationId) {
  const list = state.member.formations;
  const idx = list.indexOf(formationId);
  if (idx > -1) list.splice(idx, 1);
  else list.push(formationId);

  saveState();
  renderMemberCalendar();
  runMatching();
}

function toggleMemberSlot(slotKey) {
  const slots = state.member.slots;
  const idx = slots.indexOf(slotKey);
  if (idx > -1) slots.splice(idx, 1);
  else slots.push(slotKey);

  saveState();
  renderMemberCalendar();
  runMatching();
}

// Trouve les formateurs compatibles sur un créneau donné
function findMatchesForSlot(slotKey) {
  const matches = [];
  Object.entries(state.trainers).forEach(([trainerName, data]) => {
    if (data.slots.includes(slotKey)) {
      const commonFormations = data.formations.filter(f => state.member.formations.includes(f));
      commonFormations.forEach(fId => {
        matches.push({ trainer: trainerName, formationId: fId });
      });
    }
  });
  return matches;
}

function renderMemberCalendar() {
  renderMemberFormations();
  const table = document.getElementById('memberCalendarGrid');

  let html = '<thead><tr><th>HORAIRE</th>' + DAYS.map(d => `<th>${d}</th>`).join('') + '</tr></thead><tbody>';

  HOURS.forEach(hour => {
    html += `<tr><td class="hour-col">${hour}</td>`;
    DAYS.forEach(day => {
      const key = `${day}_${hour}`;
      const isMemberDispo = state.member.slots.includes(key);
      const matches = isMemberDispo ? findMatchesForSlot(key) : [];

      let cellClass = 'slot-cell';
      let label = '+';

      if (isMemberDispo && matches.length > 0) {
        cellClass += ' slot-match';
        label = `⚡ MATCH : ${matches[0].formationId.toUpperCase()}<br><small>Formateur: ${matches[0].trainer}</small>`;
      } else if (isMemberDispo) {
        cellClass += ' slot-user';
        label = '✓ Dispo';
      }

      html += `<td class="${cellClass}" onclick="toggleMemberSlot('${key}')">${label}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody>';
  table.innerHTML = html;

  const summary = document.getElementById('memberSummaryBox');
  summary.innerHTML = state.member.slots.length
    ? state.member.slots.map(s => `• ${s.replace('_', ' ')}`).join('<br>')
    : 'Aucun créneau sélectionné.';
}

function runMatching() {
  const container = document.getElementById('matchedSessionsContainer');
  const simRecruits = document.getElementById('simulateOtherRecruits').checked;
  container.innerHTML = '';

  let foundAny = false;

  state.member.slots.forEach(slotKey => {
    const matches = findMatchesForSlot(slotKey);
    matches.forEach(m => {
      foundAny = true;
      const fObj = FORMATIONS.find(f => f.id === m.formationId);
      const [day, hour] = slotKey.split('_');

      const participants = simRecruits
        ? ['Primor090 (Vous)', 'Kael', 'Maverick']
        : ['Primor090 (Vous)'];

      const isQuotaReached = participants.length >= fObj.quota;

      container.innerHTML += `
        <div class="match-card ${isQuotaReached ? '' : 'pending'}">
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <strong style="color:${isQuotaReached ? 'var(--amber)' : '#93c5fd'}; font-family:'Oswald',sans-serif;">
              ${isQuotaReached ? '✅ SESSION VALIDÉE (QUOTA ATTEINT)' : '⏳ EN ATTENTE DE JOUEURS'} — ${fObj.name}
            </strong>
            <span style="font-family:'JetBrains Mono',monospace; font-size:11px;">${day} ${hour}</span>
          </div>
          <div style="font-size:12px; color:#9ba3af;">
            Formateur : <strong>${m.trainer}</strong> • Inscrits : <strong>${participants.length}/${fObj.quota}</strong> (${participants.join(', ')})
          </div>
          ${
            isQuotaReached
              ? `<div class="discord-embed">
                  <strong>🤖 [BOT 57E] ANNONCE DISCORD GÉNÉRÉE :</strong><br>
                  📢 Formation <strong>${fObj.name}</strong> confirmée ce <strong>${day} à ${hour}</strong> (Formateur : <strong>${m.trainer}</strong>) !<br>
                  👥 Joueurs inscrits : ${participants.join(', ')} — <em>Places libres ouvertes aux retardataires, cliquez sur ✅ pour rejoindre !</em>
                </div>`
              : `<div style="margin-top:8px; font-size:11px; color:var(--text-muted);">
                  Il manque encore ${fObj.quota - participants.length} joueur(s) sur ce créneau pour déclencher l'annonce Discord automatique.
                </div>`
          }
        </div>
      `;
    });
  });

  if (!foundAny) {
    container.innerHTML = `<p class="subtext">Aucun créneau commun détecté pour l'instant entre vos disponibilités et celles publiées dans l'Espace Formateurs.</p>`;
  }
}

function renderAll() {
  renderTrainerCalendar();
  renderMemberCalendar();
  runMatching();
}

// Initialisation
renderAll();
