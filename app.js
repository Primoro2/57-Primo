const FORMATIONS = [
  { id: 'sapeur', name: 'SAPEUR / DÉMINAGE & FORTIFICATIONS', quota: 3, branch: 'Génie' },
  { id: 'facility', name: 'FACILITY / GESTION INFRASTRUCTURE', quota: 3, branch: 'Logistique' },
  { id: 'inf_base', name: 'INFANTERIE DE BASE & TRANCHÉES', quota: 4, branch: 'Combat' },
  { id: 'arty', name: 'ARTILLERIE (SPOTTER & SERVANT)', quota: 4, branch: 'Appui' },
  { id: 'tank', name: 'BLINDÉS (CHEF DE CHAR & TIREUR)', quota: 3, branch: 'Blindés' },
  { id: 'logi', name: 'LOGISTIQUE FRONT & BACKLINE', quota: 2, branch: 'Logistique' }
];

const DAYS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI', 'DIMANCHE'];
const HOURS = ['17h-18h', '18h-19h', '19h-20h', '20h-21h', '21h-22h', '22h-23h'];

// Données simulées existantes pour illustrer le croisement
let currentRole = 'member';
let selectedFormations = new Set(['sapeur']);
let userSlots = new Set(['JEUDI_19h-20h', 'JEUDI_20h-21h', 'SAMEDI_18h-19h']);

// Créneaux déjà posés par des formateurs + autres inscrits
const trainerOffers = {
  'LUNDI_18h-19h': { trainer: 'Firetech', formation: 'sapeur', learners: ['Kael', 'Nox'] },
  'JEUDI_20h-21h': { trainer: 'Firetech', formation: 'sapeur', learners: ['Maverick', 'Valkyrie'] },
  'SAMEDI_18h-19h': { trainer: 'Catalan', formation: 'facility', learners: ['Rook'] }
};

function renderFormations(filter = '') {
  const container = document.getElementById('formationList');
  container.innerHTML = '';

  FORMATIONS.filter(f => f.name.toLowerCase().includes(filter.toLowerCase())).forEach(f => {
    const checked = selectedFormations.has(f.id) ? 'checked' : '';
    container.innerHTML += `
      <label class="check-item">
        <span>
          <input type="checkbox" ${checked} onchange="toggleFormation('${f.id}')" />
          ${f.name}
        </span>
        <span class="badge-quota">Quota min: ${f.quota} joueurs</span>
      </label>
    `;
  });
}

function toggleFormation(id) {
  if (selectedFormations.has(id)) selectedFormations.delete(id);
  else selectedFormations.add(id);
  renderCalendar();
}

function filterFormations() {
  renderFormations(document.getElementById('searchFormation').value);
}

function setRole(role) {
  currentRole = role;
  document.getElementById('btnRoleMember').classList.toggle('active', role === 'member');
  document.getElementById('btnRoleTrainer').classList.toggle('active', role === 'trainer');
  document.getElementById('formationLabel').innerText =
    role === 'member'
      ? 'FORMATIONS SOUHAITÉES (MULTI-SÉLECTION) :'
      : 'FORMATIONS QUE VOUS PROPOSEZ D’ANIMER :';
  document.getElementById('submitBtnText').innerText =
    role === 'member'
      ? 'ENREGISTRER & CROISER LES DISPOS'
      : 'PUBLIER MES CRÉNEAUX FORMATEUR';
}

function toggleSlot(key) {
  if (userSlots.has(key)) userSlots.delete(key);
  else userSlots.add(key);
  renderCalendar();
  runMatching();
}

function renderCalendar() {
  const table = document.getElementById('calendarGrid');
  let html = '<thead><tr><th>HORAIRE</th>' + DAYS.map(d => `<th>${d}</th>`).join('') + '</tr></thead><tbody>';

  HOURS.forEach(hour => {
    html += `<tr><td class="hour-col">${hour}</td>`;
    DAYS.forEach(day => {
      const key = `${day}_${hour}`;
      const isUser = userSlots.has(key);
      const offer = trainerOffers[key];

      let cellClass = 'slot-cell';
      let label = '+';

      if (offer && isUser && selectedFormations.has(offer.formation)) {
        const total = offer.learners.length + 1;
        cellClass += ' slot-match';
        label = `⚡ MATCH (${total}/3)<br><small>${offer.formation.toUpperCase()}</small>`;
      } else if (isUser) {
        cellClass += ' slot-user';
        label = currentRole === 'member' ? '✓ Dispo' : '🎓 Formateur';
      } else if (offer) {
        cellClass += ' slot-trainer';
        label = `🎓 ${offer.trainer}<br><small>${offer.formation} (${offer.learners.length}/3)</small>`;
      }

      html += `<td class="${cellClass}" onclick="toggleSlot('${key}')">${label}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody>';
  table.innerHTML = html;

  const summary = document.getElementById('selectedSlotsSummary');
  summary.innerHTML = userSlots.size
    ? Array.from(userSlots).map(s => `• ${s.replace('_', ' ')}`).join('<br>')
    : 'Aucun créneau sélectionné sur le calendrier.';
}

function runMatching() {
  const container = document.getElementById('matchedSessionsContainer');
  container.innerHTML = '';
  let matchesFound = 0;

  Object.entries(trainerOffers).forEach(([key, offer]) => {
    const isUserIn = userSlots.has(key) && selectedFormations.has(offer.formation);
    const totalLearners = offer.learners.length + (isUserIn ? 1 : 0);
    const fObj = FORMATIONS.find(f => f.id === offer.formation);

    if (totalLearners >= fObj.quota) {
      matchesFound++;
      const [day, hour] = key.split('_');
      const participants = isUserIn ? [...offer.learners, 'Primor090 (Vous)'] : offer.learners;

      container.innerHTML += `
        <div class="match-card">
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <strong style="color:var(--amber); font-family:'Oswald',sans-serif;">✅ SESSION CONFIRMÉE — ${fObj.name}</strong>
            <span style="font-family:'JetBrains Mono',monospace; font-size:11px;">${day} ${hour}</span>
          </div>
          <div style="font-size:12px; color:#9ba3af;">
            Formateur : <strong>${offer.trainer}</strong> • Inscrits (${totalLearners}/${fObj.quota}) : ${participants.join(', ')}
          </div>
          <div class="discord-embed">
            <strong>🤖 [BOT 57E] ANNONCE AUTOMATIQUE DISCORD :</strong><br>
            📢 Une formation <strong>${fObj.name}</strong> est confirmée ce <strong>${day} à ${hour}</strong> avec <strong>${offer.trainer}</strong> !<br>
            👥 Inscrits : ${participants.join(', ')} — <em>Places libres restantes : 3. Réagissez avec ✅ pour rejoindre !</em>
          </div>
        </div>
      `;
    }
  });

  if (!matchesFound) {
    container.innerHTML = `<p class="subtext">Aucun créneau n'atteint encore le quota minimum de 3 joueurs avec vos sélections actuelles (essayez d'activer <strong>JEUDI 20h-21h</strong> avec <strong>Sapeur</strong> coché).</p>`;
  }
}

// Init
renderFormations();
renderCalendar();
runMatching();
