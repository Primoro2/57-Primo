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

// Chaque créneau ("JOUR_HEURE") pointe vers une formation précise pour le formateur
const DEFAULT_STATE = {
  trainers: {
    Firetech: {
      slots: {
        'LUNDI_18h-19h': 'facility_simple',
        'JEUDI_20h-21h': 'facility_avance',
        'SAMEDI_18h-19h': 'logi_simple'
      }
    },
    Catalan: {
      slots: {
        'VENDREDI_21h-22h': 'logi_avance'
      }
    },
    Valkyrie: {
      slots: {
        'DIMANCHE_17h-18h': 'sniper'
      }
    }
  },
  member: {
    formations: ['facility_avance', 'arme_roquette'],
    slots: ['JEUDI_19h-20h', 'JEUDI_20h-21h', 'SAMEDI_18h-19h']
  }
};

let state = JSON.parse(localStorage.getItem('foxhole_57e_sim_v3')) || JSON.parse(JSON.stringify(DEFAULT_STATE));

function saveState() {
  localStorage.setItem('foxhole_57e_sim_v3', JSON.stringify(state));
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

function switchPage(page, event) {
  if (event) event.preventDefault();

  document.getElementById('page-trainer').style.display = page === 'trainer' ? 'block' : 'none';
  document.getElementById('page-member').style.display = page === 'member' ? 'block' : 'none';

  document.getElementById('navTrainer').classList.toggle('active', page === 'trainer');
  document.getElementById('navMember').classList.toggle('active', page === 'member');

  document.getElementById('sidebarRoleBadge').innerText =
    page === 'trainer' ? '🎓 MODE FORMATEUR' : '👤 MEMBRE';

  renderAll();
}

function filterList(query, containerId) {
  const items = document.getElementById(containerId).querySelectorAll('.check-item');
  items.forEach(item => {
    item.style.display = item.innerText.toLowerCase().includes(query.toLowerCase()) ? 'flex' : 'none';
  });
}

// =========================================================
// PAGE 1 : FORMATEURS (CHOIX DIRECT PAR HORAIRE)
// =========================================================
function setTrainerSlotFormation(slotKey, formationId) {
  const trainerName = document.getElementById('trainerSelect').value;
  if (formationId) {
    state.trainers[trainerName].slots[slotKey] = formationId;
  } else {
    delete state.trainers[trainerName].slots[slotKey];
  }
  saveState();
  renderTrainerCalendar();
  runMatching();
}

function renderTrainerCalendar() {
  const activeTrainer = document.getElementById('trainerSelect').value;
  const activeSlots = state.trainers[activeTrainer].slots;
  const table = document.getElementById('trainerCalendarGrid');

  let html = '<thead><tr><th>HORAIRE</th>' + DAYS.map(d => `<th>${d}</th>`).join('') + '</tr></thead><tbody>';

  HOURS.forEach(hour => {
    html += `<tr><td class="hour-col">${hour}</td>`;
    DAYS.forEach(day => {
      const key = `${day}_${hour}`;
      const selectedFormation = activeSlots[key] || '';

      const otherTrainers = Object.entries(state.trainers)
        .filter(([name, data]) => name !== activeTrainer && data.slots[key])
        .map(([name, data]) => `${name}: ${getFormationName(data.slots[key])}`);

      let cellClass = '';
      if (selectedFormation) cellClass = 'slot-trainer';
      else if (otherTrainers.length > 0) cellClass = 'slot-other';

      const optionsHtml =
        `<option value="">-- Aucune --</option>` +
        FORMATIONS.map(f => `<option value="${f.id}" ${selectedFormation === f.id ? 'selected' : ''}>${f.name}</option>`).join('');

      const otherHtml = otherTrainers.length
        ? `<span class="other-trainer-hint">👤 ${otherTrainers.join(' | ')}</span>`
        : '';

      html += `
        <td class="${cellClass}">
          <select class="slot-select" onchange="setTrainerSlotFormation('${key}', this.value)">
            ${optionsHtml}
          </select>
          ${otherHtml}
        </td>
      `;
    });
    html += '</tr>';
  });

  html += '</tbody>';
  table.innerHTML = html;

  const summary = document.getElementById('trainerSummaryBox');
  const entries = Object.entries(activeSlots);
  summary.innerHTML = entries.length
    ? entries.map(([slot, fId]) => `• <strong>${slot.replace('_', ' ')}</strong> → ${getFormationName(fId)}`).join('<br>')
    : 'Aucun créneau configuré pour ce formateur.';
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
    const offeredFormation = data.slots[slotKey];
    if (offeredFormation && state.member.formations.includes(offeredFormation)) {
      matches.push({ trainer: trainerName, formationId: offeredFormation });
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

      let cellClass = 'member-slot-cell';
      let label = '+';

      if (isMemberDispo && matches.length > 0) {
        cellClass += ' slot-match';
        label = `⚡ MATCH<span class="cell-tags">${getFormationName(matches[0].formationId)}<br>(${matches[0].trainer})</span>`;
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
    container.innerHTML = `<p class="subtext">Aucun créneau commun détecté pour l'instant entre vos disponibilités et les formations choisies par les formateurs.</p>`;
  }
}

function renderAll() {
  renderTrainerCalendar();
  renderMemberCalendar();
  runMatching();
}

renderAll();
