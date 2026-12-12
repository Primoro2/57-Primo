const FORMATIONS = [
  { id: 'logi_simple', name: 'Logistique simple', quota: 2 },
  { id: 'logi_avance', name: 'Logistique avancé', quota: 2 },
  { id: 'arme_kinetique', name: 'Arme lourde kinétique', quota: 3 },
  { id: 'arme_grenadier', name: 'Arme lourd grenadier', quota: 3 },
  { id: 'medecin_simple', name: 'Médecin de combat simple', quota: 3 },
  { id: 'facility_simple', name: 'Facility simple', quota: 3 },
  { id: 'facility_avance', name: 'Facility avancé', quota: 3 },
  { id: 'arme_campagne', name: 'Arme de campagne simple', quota: 3 },
  { id: 'sniper', name: 'Sniper', quota: 2 },
  { id: 'arme_roquette', name: 'Arme lourde à roquette', quota: 3 }
];

const DAYS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI', 'DIMANCHE'];
const HOURS = ['17h-18h', '18h-19h', '19h-20h', '20h-21h', '21h-22h', '22h-23h'];

// Chaque formateur associe un créneau ("JOUR_HEURE") à la liste précise des formations qu'il accepte ce jour-là
const DEFAULT_STATE = {
  trainers: {
    Firetech: {
      schedule: {
        'LUNDI_18h-19h': ['facility_simple', 'facility_avance'],
        'JEUDI_20h-21h': ['facility_simple', 'logi_simple', 'logi_avance'],
        'SAMEDI_18h-19h': ['facility_avance']
      }
    },
    Catalan: {
      schedule: {
        'VENDREDI_21h-22h': ['logi_avance', 'arme_campagne']
      }
    },
    Valkyrie: {
      schedule: {
        'JEUDI_20h-21h': ['arme_kinetique', 'arme_roquette'],
        'DIMANCHE_17h-18h': ['sniper', 'medecin_simple', 'arme_grenadier']
      }
    }
  },
  member: {
    formations: ['facility_simple', 'arme_roquette'],
    slots: ['JEUDI_19h-20h', 'JEUDI_20h-21h', 'SAMEDI_18h-19h']
  }
};

let state = JSON.parse(localStorage.getItem('foxhole_57e_sim_v2')) || JSON.parse(JSON.stringify(DEFAULT_STATE));
let activeModalSlot = null;

function saveState() {
  localStorage.setItem('foxhole_57e_sim_v2', JSON.stringify(state));
}

function resetSimulation() {
  state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  saveState();
  renderAll();
}

function getFormationName(id) {
  const f = FORMATIONS.find(item => item.id === id);
  return f ? f.name : id;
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
// PAGE 1 : FORMATEURS (CHOIX DES FORMATIONS PAR CRÉNEAU)
// =========================================================
function openSlotModal(slotKey) {
  activeModalSlot = slotKey;
  const trainerName = document.getElementById('trainerSelect').value;
  const currentFormations = state.trainers[trainerName].schedule[slotKey] || [];
  const [day, hour] = slotKey.split('_');

  document.getElementById('modalTitle').innerText = `🎓 ${trainerName.toUpperCase()} — ${day} ${hour}`;
  const container = document.getElementById('modalFormationList');
  container.innerHTML = '';

  FORMATIONS.forEach(f => {
    const checked = currentFormations.includes(f.id) ? 'checked' : '';
    container.innerHTML += `
      <label class="check-item">
        <span>
          <input type="checkbox" class="modal-formation-cb" value="${f.id}" ${checked} />
          ${f.name}
        </span>
        <span class="badge-quota">Quota min: ${f.quota}</span>
      </label>
    `;
  });

  document.getElementById('slotModal').style.display = 'flex';
}

function selectAllModalFormations(checkedState) {
  document.querySelectorAll('.modal-formation-cb').forEach(cb => {
    cb.checked = checkedState;
  });
}

function closeSlotModal(event) {
  if (event && event.target !== document.getElementById('slotModal')) return;
  document.getElementById('slotModal').style.display = 'none';
  activeModalSlot = null;
}

function saveModalSlot() {
  if (!activeModalSlot) return;
  const trainerName = document.getElementById('trainerSelect').value;
  const selected = Array.from(document.querySelectorAll('.modal-formation-cb:checked')).map(cb => cb.value);

  if (selected.length > 0) {
    state.trainers[trainerName].schedule[activeModalSlot] = selected;
  } else {
    delete state.trainers[trainerName].schedule[activeModalSlot];
  }

  saveState();
  closeSlotModal();
  renderTrainerCalendar();
}

function renderTrainerCalendar() {
  const activeTrainer = document.getElementById('trainerSelect').value;
  const activeSchedule = state.trainers[activeTrainer].schedule;
  const table = document.getElementById('trainerCalendarGrid');

  let html = '<thead><tr><th>HORAIRE</th>' + DAYS.map(d => `<th>${d}</th>`).join('') + '</tr></thead><tbody>';

  HOURS.forEach(hour => {
    html += `<tr><td class="hour-col">${hour}</td>`;
    DAYS.forEach(day => {
      const key = `${day}_${hour}`;
      const myFormations = activeSchedule[key] || [];

      // Autres formateurs sur ce même créneau
      const otherTrainers = Object.entries(state.trainers)
        .filter(([name, data]) => name !== activeTrainer && data.schedule[key] && data.schedule[key].length > 0)
        .map(([name, data]) => `${name} (${data.schedule[key].length})`);

      let cellClass = 'slot-cell';
      let label = '+';

      if (myFormations.length > 0) {
        cellClass += ' slot-trainer';
        const names = myFormations.map(id => getFormationName(id));
        const preview = names.length <= 2 ? names.join('<br>') : `${names[0]}<br>+${names.length - 1} autre(s)`;
        label = `🎓 <strong>${activeTrainer}</strong><span class="cell-tags">${preview}</span>`;
      } else if (otherTrainers.length > 0) {
        cellClass += ' slot-other';
        label = `👤 ${otherTrainers.join(', ')}`;
      }

      html += `<td class="${cellClass}" onclick="openSlotModal('${key}')">${label}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody>';
  table.innerHTML = html;

  const summary = document.getElementById('trainerSummaryBox');
  const entries = Object.entries(activeSchedule);
  summary.innerHTML = entries.length
    ? entries.map(([slot, fIds]) => `• <strong>${slot.replace('_', ' ')}</strong> : ${fIds.map(getFormationName).join(', ')}`).join('<br>')
    : 'Aucun créneau publié. Cliquez sur une case du calendrier ci-dessous.';
}

// =========================================================
// PAGE 2 : MEMBRES & CROISEMENT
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
        <span class="badge-quota">Quota min: ${f.quota}</span>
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

function findMatchesForSlot(slotKey) {
  const matches = [];
  Object.entries(state.trainers).forEach(([trainerName, data]) => {
    const offeredOnSlot = data.schedule[slotKey] || [];
    const commonFormations = offeredOnSlot.filter(fId => state.member.formations.includes(fId));
    commonFormations.forEach(fId => {
      matches.push({ trainer: trainerName, formationId: fId });
    });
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
        const firstMatchName = getFormationName(matches[0].formationId);
        const extra = matches.length > 1 ? ` (+${matches.length - 1})` : '';
        label = `⚡ MATCH<span class="cell-tags">${firstMatchName}${extra}<br>(${matches[0].trainer})</span>`;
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
          <div style="display:flex; justify-content:space-between; margin-bottom:6px; gap:8px;">
            <strong style="color:${isQuotaReached ? 'var(--amber)' : '#93c5fd'}; font-family:'Oswald',sans-serif;">
              ${isQuotaReached ? '✅ SESSION VALIDÉE (QUOTA ATTEINT)' : '⏳ EN ATTENTE DE JOUEURS'} — ${fObj.name.toUpperCase()}
            </strong>
            <span style="font-family:'JetBrains Mono',monospace; font-size:11px; white-space:nowrap;">${day} ${hour}</span>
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
    container.innerHTML = `<p class="subtext">Aucun créneau commun détecté pour l'instant entre vos disponibilités et les formations proposées par les formateurs.</p>`;
  }
}

function renderAll() {
  renderTrainerCalendar();
  renderMemberCalendar();
  runMatching();
}

renderAll();
