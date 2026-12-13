(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  class UIManager {
    constructor(game) {
      this.game = game;
      this.activeSkillStaffId = null;
      this.bindStaticEvents();
    }

    bindStaticEvents() {
      const $ = (id) => document.getElementById(id);

      // Title screen
      $('btn-resume').addEventListener('click', () => {
        this.game.sound.playClick();
        this.resumeFromMenu();
      });
      $('btn-new-game').addEventListener('click', () => {
        this.game.sound.playClick();
        this.game.startNewGame();
      });
      $('btn-continue').addEventListener('click', () => {
        this.game.sound.playClick();
        this.game.loadGame();
      });

      // Top HUD controls
      $('btn-tables-dec').addEventListener('click', () => {
        this.game.setActiveTables(this.game.activeTables - 1);
      });
      $('btn-tables-inc').addEventListener('click', () => {
        this.game.setActiveTables(this.game.activeTables + 1);
      });
      $('btn-market').addEventListener('click', () => {
        this.openMarketModal();
      });
      $('market-alert-btn').addEventListener('click', () => {
        this.openMarketModal();
      });
      $('btn-close-market').addEventListener('click', () => {
        this.closeMarketModal();
      });
      $('btn-market-buy-missing').addEventListener('click', () => {
        const staffId = $('market-staff-select').value;
        const missing = this.game.getMissingIngredients();
        if (!missing.length) {
          this.toast('Nenhum ingrediente está faltando no momento!', 'info');
          return;
        }
        const items = missing.map((ing) => ({ ingredient: ing, qty: 5 }));
        if (this.game.sendStaffToMarket(staffId, items)) {
          this.closeMarketModal();
        }
      });
      $('btn-camera').addEventListener('click', () => {
        this.game.cycleCameraMode();
      });
      $('btn-speed').addEventListener('click', () => {
        this.game.cycleSpeed();
      });
      $('btn-pause').addEventListener('click', () => {
        this.game.togglePause();
      });
      $('btn-sound').addEventListener('click', () => {
        this.game.sound.enabled = !this.game.sound.enabled;
        $('btn-sound').textContent = this.game.sound.enabled ? '🔊' : '🔇';
      });
      $('btn-menu').addEventListener('click', () => {
        this.game.sound.playClick();
        this.showTitleScreen();
      });

      // Pre-shift modal tabs
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
          document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
          btn.classList.add('active');
          const panel = document.getElementById(btn.dataset.tab);
          if (panel) panel.classList.remove('hidden');
        });
      });

      $('btn-open-shop').addEventListener('click', () => {
        this.game.startShift();
      });

      $('btn-buy-recommended').addEventListener('click', () => {
        this.game.buyRecommendedStock();
      });

      // Post-shift
      $('btn-next-day').addEventListener('click', () => {
        this.game.sound.playClick();
        this.game.advanceToNextMorning();
      });

      // Skill tree
      $('btn-close-skills').addEventListener('click', () => {
        this.closeSkillModal();
      });

      // Game over
      $('btn-restart-gameover').addEventListener('click', () => {
        this.game.sound.playClick();
        this.game.startNewGame();
      });
    }

    toast(message, type) {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const el = document.createElement('div');
      el.className = 'toast ' + (type || 'info');
      el.textContent = message;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(() => el.remove(), 260);
      }, 3200);
    }

    showTitleScreen() {
      const hasActiveGame = this.game.phase !== 'title' && this.game.phase !== 'gameover';
      this.wasPausedBeforeMenu = this.game.paused;
      this.game.paused = true;

      document.getElementById('screen-title').classList.remove('hidden');

      const btnResume = document.getElementById('btn-resume');
      btnResume.classList.toggle('hidden', !hasActiveGame);

      const saved = this.game.peekSave();
      const btnCont = document.getElementById('btn-continue');
      const preview = document.getElementById('save-preview');
      if (saved) {
        btnCont.classList.remove('hidden');
        btnCont.classList.toggle('btn-primary', !hasActiveGame);
        btnCont.classList.toggle('btn-secondary', hasActiveGame);
        preview.classList.remove('hidden');
        preview.textContent = `Jogo salvo: Dia ${saved.totalDay} • ${DoceTurno.formatMoney(saved.money)} • Reputação ${Math.round(saved.reputation)} ★ • ${saved.staff.length} funcionário(s)`;
      } else {
        btnCont.classList.add('hidden');
        preview.classList.add('hidden');
      }
      this.updateTopHud();
    }

    resumeFromMenu() {
      this.hideTitleScreen();
      if (this.game.phase === 'shift') {
        this.game.paused = false;
      } else {
        this.game.paused = !!this.wasPausedBeforeMenu;
      }
      this.updateTopHud();
    }

    hideTitleScreen() {
      document.getElementById('screen-title').classList.add('hidden');
    }

    updateTopHud() {
      const g = this.game;
      const d = g.dayInfo;
      if (!d) return;

      document.getElementById('hud-phase-label').textContent =
        g.phase === 'preshift' ? 'Pré-Expediente' :
        g.phase === 'shift' ? (g.paused ? 'Pausado' : 'Loja Aberta') :
        g.phase === 'postshift' ? 'Fechamento' : 'Confeitaria';

      document.getElementById('hud-date').textContent = d.formattedDate;
      document.getElementById('hud-weekday').textContent = d.weekdayShort;
      document.getElementById('hud-weather').textContent = d.weather.label;
      document.getElementById('hud-clock').textContent = g.getFormattedClock();
      document.getElementById('hud-money').textContent = DoceTurno.formatMoney(g.money);

      const rep = Math.round(g.reputation);
      document.getElementById('hud-rep-val').textContent = `${rep} ★`;
      document.getElementById('hud-rep-bar').style.width = `${DoceTurno.clamp(rep, 0, 100)}%`;

      const badge = document.getElementById('hud-event-badge');
      badge.className = 'event-badge ' + d.eventType;
      badge.textContent = d.eventLabel;

      const camBtn = document.getElementById('btn-camera');
      if (camBtn && g.camera) {
        const camLabels = { auto: '🎥 Auto', follow: '🎥 Perto', overview: '🎥 Mapa' };
        camBtn.textContent = camLabels[g.camera.mode] || '🎥 Auto';
      }

      document.getElementById('btn-speed').textContent = g.timeScale + 'x';
      const pauseBtn = document.getElementById('btn-pause');
      pauseBtn.textContent = g.paused ? '▶' : '⏸';
      pauseBtn.classList.toggle('active', g.paused && g.phase === 'shift');

      // Controle de mesas ativas no HUD
      const tablesVal = document.getElementById('hud-tables-val');
      if (tablesVal) {
        tablesVal.textContent = `🪑 ${g.activeTables}/6`;
        document.getElementById('btn-tables-dec').disabled = g.activeTables <= 1;
        document.getElementById('btn-tables-inc').disabled = g.activeTables >= 6;
      }

      // Botão de Mercado e Alerta de Falta de Ingredientes
      const marketBtn = document.getElementById('btn-market');
      const alertBtn = document.getElementById('market-alert-btn');
      const missing = g.phase === 'shift' ? g.getMissingIngredients() : [];
      if (marketBtn) {
        marketBtn.classList.toggle('hidden', g.phase !== 'shift');
        marketBtn.classList.toggle('active', missing.length > 0);
      }
      if (alertBtn) {
        alertBtn.classList.toggle('hidden', g.phase !== 'shift' || missing.length === 0);
        if (missing.length > 0) {
          const icons = missing.slice(0, 4).map((k) => DoceTurno.CONSTANTS.INGREDIENTS[k].icon).join(' ');
          alertBtn.textContent = `⚠️ Falta ${icons}! Enviar ao Mercado 🛒`;
        }
      }

      // Control hint bar
      const hint = document.getElementById('control-hint');
      const possessed = g.getPossessedStaff();
      if (g.phase === 'shift' && possessed) {
        hint.classList.remove('hidden');
        document.getElementById('control-hint-text').innerHTML =
          `Controlando: <strong>${possessed.name}</strong> • <code>WASD/Setas</code> mover • <code>Espaço/E</code> interagir / Turbo QTE • <code>ESC</code> devolver à IA`;
      } else {
        hint.classList.add('hidden');
      }
    }

    renderStaffBar() {
      const g = this.game;
      const container = document.getElementById('staff-cards');
      if (!container) return;

      const sig = g.staff.map((s) => s.id).join('|');
      const needsRebuild = container.dataset.sig !== sig;

      if (needsRebuild) {
        container.dataset.sig = sig;
        container.innerHTML = '';

        g.staff.forEach((s, idx) => {
          const card = document.createElement('div');
          card.className = 'staff-card';
          card.dataset.staffId = s.id;
          card.innerHTML = `
            <div class="staff-card-top">
              <div class="staff-identity">
                <span class="staff-key">${idx + 1}</span>
                <span class="staff-name"></span>
              </div>
              <span class="staff-lvl"></span>
            </div>
            <div class="staff-role-row">
              <span class="role-chip"></span>
              <span class="staff-status"></span>
            </div>
            <div class="mini-bars">
              <div class="mini-bar-row">
                <span>EN</span>
                <div class="mini-track"><div class="mini-fill-energy"></div></div>
              </div>
              <div class="mini-bar-row">
                <span>XP</span>
                <div class="mini-track"><div class="mini-fill-xp"></div></div>
              </div>
            </div>
            <div class="staff-actions">
              <button class="btn-possess" data-id="${s.id}"></button>
              <button class="btn-skill" data-id="${s.id}"></button>
            </div>
          `;

          card.querySelector('.btn-possess').addEventListener('click', () => {
            g.togglePossessStaff(s.id);
          });
          card.querySelector('.btn-skill').addEventListener('click', () => {
            this.openSkillModal(s.id);
          });

          container.appendChild(card);
        });
      }

      // Atualização in-place sem recriar DOM (cliques sempre responsivos)
      g.staff.forEach((s, idx) => {
        const card = container.children[idx];
        if (!card) return;
        const isPossessed = g.possessedStaffId === s.id;
        const roleCfg = DoceTurno.CONSTANTS.ROLES[s.role] || DoceTurno.CONSTANTS.ROLES.allrounder;
        const energyPct = Math.round((s.energy / s.maxEnergy) * 100);
        const xpReq = DoceTurno.SkillTreeSystem.xpRequiredForLevel(s.level);
        const xpPct = Math.min(100, Math.round((s.xp / xpReq) * 100));
        const energyClass = energyPct < 25 ? 'low' : (energyPct < 55 ? 'mid' : '');

        card.className = 'staff-card' + (isPossessed ? ' controlled' : '');
        card.querySelector('.staff-key').textContent = String(idx + 1);
        card.querySelector('.staff-name').textContent = s.name;
        card.querySelector('.staff-lvl').textContent = `Nv.${s.level}`;

        const chip = card.querySelector('.role-chip');
        chip.className = `role-chip ${s.role}`;
        chip.textContent = roleCfg.short;
        card.querySelector('.staff-status').textContent = s.statusText;

        const enBar = card.querySelector('.mini-fill-energy');
        enBar.className = `mini-fill-energy ${energyClass}`;
        enBar.style.width = `${energyPct}%`;
        card.querySelector('.mini-fill-xp').style.width = `${xpPct}%`;

        const btnPossess = card.querySelector('.btn-possess');
        if (s.marketRun) {
          btnPossess.className = 'btn-possess';
          btnPossess.disabled = true;
          btnPossess.textContent = '🛒 No Mercado';
        } else if (s.schedulePhase === 'vacation') {
          btnPossess.className = 'btn-possess';
          btnPossess.disabled = true;
          btnPossess.textContent = `🌴 Férias (${s.vacationDaysLeft}d)`;
        } else if (s.schedulePhase === 'day_off') {
          btnPossess.className = 'btn-possess';
          btnPossess.disabled = true;
          btnPossess.textContent = '🏖️ Folga';
        } else if (s.schedulePhase === 'lunch') {
          btnPossess.className = 'btn-possess';
          btnPossess.disabled = true;
          btnPossess.textContent = '🍽️ Almoço';
        } else if (s.schedulePhase === 'before_shift') {
          btnPossess.className = 'btn-possess';
          btnPossess.disabled = true;
          btnPossess.textContent = `🕗 Entra ${s.getShiftConfig().startHour}h`;
        } else if (s.schedulePhase === 'leaving_shift' || s.schedulePhase === 'after_shift') {
          btnPossess.className = 'btn-possess';
          btnPossess.disabled = true;
          btnPossess.textContent = '✅ 8h Concluídas';
        } else {
          btnPossess.disabled = false;
          btnPossess.className = 'btn-possess' + (isPossessed ? ' active' : '');
          btnPossess.textContent = isPossessed ? 'Soltar (IA)' : 'Assumir Controle';
        }

        const btnSkill = card.querySelector('.btn-skill');
        btnSkill.className = 'btn-skill' + (s.skillPoints > 0 ? ' has-points' : '');
        btnSkill.textContent = s.skillPoints > 0 ? `🌳 +${s.skillPoints}` : '🌳 Skills';
      });
    }

    /* ==================== PRE-SHIFT MODAL ==================== */
    openPreShiftModal() {
      const g = this.game;
      const d = g.dayInfo;
      document.getElementById('preshift-title').textContent =
        `🌅 Preparação da Manhã — Dia ${d.totalDay} (${d.dayOfMonth} de ${d.monthFull}, Ano ${d.year})`;
      document.getElementById('preshift-subtitle').textContent =
        `${d.weekdayFull} • ${d.weather.label} • ${d.eventLabel}`;

      this.renderOverviewTab();
      this.renderStockTab();
      this.renderHRTab();
      this.renderScheduleTab();
      this.renderRecipesTab();

      document.getElementById('modal-preshift').classList.remove('hidden');
      document.getElementById('modal-postshift').classList.add('hidden');
      document.getElementById('modal-gameover').classList.add('hidden');
      this.updateTopHud();
      this.renderStaffBar();
    }

    closePreShiftModal() {
      document.getElementById('modal-preshift').classList.add('hidden');
    }

    renderOverviewTab() {
      const g = this.game;
      const d = g.dayInfo;

      const flowPct = Math.round((d.flowMultiplier - 1) * 100);
      const flowStr = flowPct >= 0 ? `+${flowPct}%` : `${flowPct}%`;
      const bonusPct = Math.round((d.priceBonus - 1) * 100);

      document.getElementById('overview-today').innerHTML = `
        <div class="status-row"><span>Evento do Dia</span><strong>${d.eventLabel}</strong></div>
        <div class="status-row"><span>Clima</span><strong>${d.weather.label}</strong></div>
        <div class="status-row"><span>Fluxo Esperado</span><strong>${flowStr} clientes</strong></div>
        <div class="status-row"><span>Bônus de Preço</span><strong>+${bonusPct}% por pedido</strong></div>
        <div class="status-row"><span>Demanda Doces Complexos</span><strong>${d.complexDemandWeight > 1.2 ? 'Alta (Cupcakes & Tortas)' : 'Equilibrada'}</strong></div>
      `;

      const week = g.calendar.getUpcomingWeek();
      document.getElementById('overview-week').innerHTML = week.map((w, idx) => `
        <div class="week-day ${idx === 0 ? 'today' : ''} ${w.eventType}">
          <div><strong>${w.weekdayShort}</strong></div>
          <div>${w.dayOfMonth}/${w.monthNumber}</div>
          <div style="font-size:14px;margin-top:2px;">${w.holiday ? w.holiday.icon : (w.isWeekend ? '🎉' : '☕')}</div>
        </div>
      `).join('');

      const dailyPayroll = g.staff.reduce((sum, s) => sum + s.getEffectiveSalary(), 0);
      const dailyOverhead = g.getDailyOverhead();
      const repMult = g.getReputationPriceMultiplier();
      document.getElementById('overview-status').innerHTML = `
        <div class="status-row"><span>Dinheiro em Caixa</span><strong class="pos">${DoceTurno.formatMoney(g.money)}</strong></div>
        <div class="status-row"><span>Reputação da Loja</span><strong>${Math.round(g.reputation)} / 100 ★ (x${repMult.toFixed(2)} preço)</strong></div>
        <div class="status-row"><span>Equipe Ativa</span><strong>${g.staff.length} / ${DoceTurno.CONSTANTS.MAX_STAFF}</strong></div>
        <div class="status-row">
          <span>Mesas Abertas no Salão</span>
          <span style="display:inline-flex;align-items:center;gap:6px;">
            <button id="ov-tables-dec" class="mini-step-btn" ${g.activeTables <= 1 ? 'disabled' : ''}>−</button>
            <strong>${g.activeTables} / 6</strong>
            <button id="ov-tables-inc" class="mini-step-btn" ${g.activeTables >= 6 ? 'disabled' : ''}>+</button>
          </span>
        </div>
        <div class="status-row"><span>Folha Salarial (c/ Nível)</span><strong class="neg">${DoceTurno.formatMoney(dailyPayroll)}/dia</strong></div>
        <div class="status-row"><span>Aluguel, Luz &amp; Água</span><strong class="neg">${DoceTurno.formatMoney(dailyOverhead)}/dia</strong></div>
      `;

      document.getElementById('ov-tables-dec').addEventListener('click', () => g.setActiveTables(g.activeTables - 1));
      document.getElementById('ov-tables-inc').addEventListener('click', () => g.setActiveTables(g.activeTables + 1));

      const holidays = g.calendar.getUpcomingHolidays(4);
      document.getElementById('overview-holidays').innerHTML = holidays.map((h) => `
        <div class="status-row">
          <span>${h.info.holiday.icon} ${h.info.holiday.name} (${h.info.dayOfMonth} ${h.info.monthName})</span>
          <strong>${h.daysUntil === 0 ? 'HOJE!' : `em ${h.daysUntil} dia(s)`}</strong>
        </div>
      `).join('');
    }

    renderStockTab() {
      const g = this.game;
      const grid = document.getElementById('stock-grid');
      grid.innerHTML = '';

      Object.values(DoceTurno.CONSTANTS.INGREDIENTS).forEach((ing) => {
        const depotQty = g.depotStock[ing.id] || 0;
        const benchQty = g.kitchenBench[ing.id] || 0;
        const total = depotQty + benchQty;
        const packCost5 = ing.cost * 5;
        const packCost10 = ing.cost * 10;

        const card = document.createElement('div');
        card.className = 'stock-card';
        card.innerHTML = `
          <div class="stock-head">
            <span class="stock-name">${ing.icon} ${ing.name}</span>
            <span class="muted">${DoceTurno.formatMoney(ing.cost)}/un</span>
          </div>
          <div class="stock-qty ${total < 6 ? 'low' : ''}">
            Depósito: <strong>${depotQty}</strong> • Bancada: <strong>${benchQty}/${ing.benchMax}</strong>
          </div>
          <div class="stock-buy-row">
            <button class="btn btn-secondary btn-sm buy-5" ${g.money < packCost5 ? 'disabled' : ''}>+5 (${DoceTurno.formatMoney(packCost5)})</button>
            <button class="btn btn-primary btn-sm buy-10" ${g.money < packCost10 ? 'disabled' : ''}>+10 (${DoceTurno.formatMoney(packCost10)})</button>
          </div>
        `;

        card.querySelector('.buy-5').addEventListener('click', () => g.buyIngredient(ing.id, 5));
        card.querySelector('.buy-10').addEventListener('click', () => g.buyIngredient(ing.id, 10));
        grid.appendChild(card);
      });
    }

    renderHRTab() {
      const g = this.game;
      document.getElementById('hr-team-count').textContent = g.staff.length;

      const teamEl = document.getElementById('hr-current-team');
      teamEl.innerHTML = '';

      g.staff.forEach((s) => {
        const card = document.createElement('div');
        card.className = 'hr-card';
        const roleOptions = Object.values(DoceTurno.CONSTANTS.ROLES)
          .map((r) => `<option value="${r.id}" ${s.role === r.id ? 'selected' : ''}>${r.label}</option>`)
          .join('');

        const effSalary = s.getEffectiveSalary();
        const salaryLabel = effSalary > s.salary
          ? `${DoceTurno.formatMoney(effSalary)}/dia <small>(base ${DoceTurno.formatMoney(s.salary)})</small>`
          : `${DoceTurno.formatMoney(effSalary)}/dia`;

        card.innerHTML = `
          <div class="hr-card-top">
            <strong>${s.name} <span style="color:var(--gold)">Nv.${s.level}</span></strong>
            <span class="muted">Salário: ${salaryLabel}</span>
          </div>
          <div class="hr-stats">
            <span>⚡ Vel: ${s.baseSpeed}</span>
            <span>🎯 Prec: ${s.basePrecision}</span>
            <span>💪 Res: ${s.baseStamina}</span>
            <span>🌳 Pts: ${s.skillPoints}</span>
          </div>
          <div class="hr-controls">
            <select class="hr-select" aria-label="Setor">${roleOptions}</select>
            <button class="btn btn-secondary btn-sm btn-open-tree">Habilidades</button>
            <button class="btn btn-danger btn-sm btn-fire" ${g.staff.length <= 1 ? 'disabled' : ''}>Demitir</button>
          </div>
        `;

        card.querySelector('.hr-select').addEventListener('change', (e) => {
          s.role = e.target.value;
          g.sound.playClick();
          this.renderStaffBar();
          this.renderOverviewTab();
        });
        card.querySelector('.btn-open-tree').addEventListener('click', () => this.openSkillModal(s.id));
        card.querySelector('.btn-fire').addEventListener('click', () => g.fireStaff(s.id));
        teamEl.appendChild(card);
      });

      const candEl = document.getElementById('hr-candidates');
      candEl.innerHTML = '';

      if (!g.candidates.length) {
        candEl.innerHTML = '<p class="muted">Todos os candidatos de hoje já foram contratados!</p>';
        return;
      }

      g.candidates.forEach((c) => {
        const roleCfg = DoceTurno.CONSTANTS.ROLES[c.role];
        const canHire = g.staff.length < DoceTurno.CONSTANTS.MAX_STAFF && g.money >= c.hireFee;
        const card = document.createElement('div');
        card.className = 'hr-card';
        card.innerHTML = `
          <div class="hr-card-top">
            <strong>${c.name} <span class="role-chip ${c.role}">${roleCfg.short}</span></strong>
            <span class="muted">Salário: ${DoceTurno.formatMoney(c.salary)}/dia</span>
          </div>
          <div class="hr-stats">
            <span>⚡ Vel: ${c.baseSpeed}</span>
            <span>🎯 Prec: ${c.basePrecision}</span>
            <span>💪 Res: ${c.baseStamina}</span>
          </div>
          <div class="hr-controls">
            <button class="btn btn-primary btn-sm btn-hire" ${canHire ? '' : 'disabled'}>
              Contratar (Taxa ${DoceTurno.formatMoney(c.hireFee)})
            </button>
          </div>
        `;
        card.querySelector('.btn-hire').addEventListener('click', () => g.hireCandidate(c.id));
        candEl.appendChild(card);
      });
    }

    renderScheduleTab() {
      const g = this.game;
      const coverage = g.getHourlyCoverage();
      const bar = document.getElementById('schedule-coverage-bar');
      const warn = document.getElementById('schedule-warning');
      const list = document.getElementById('schedule-staff-list');
      if (!bar || !list) return;

      const emptyHours = [];
      bar.innerHTML = coverage.map((c) => {
        if (c.working === 0) emptyHours.push(`${String(c.hour).padStart(2, '0')}h`);
        const cls = c.working === 0 ? 'empty' : (c.lunch > 0 ? 'lunch' : 'ok');
        const lunchTag = c.lunch > 0 ? `<div style="font-size:9px;color:var(--gold);">🍽️${c.lunch}</div>` : '';
        return `
          <div class="cov-cell ${cls}">
            <div style="font-weight:700;">${String(c.hour).padStart(2, '0')}h</div>
            <div style="font-size:13px;font-weight:800;">${c.working}</div>
            ${lunchTag}
          </div>
        `;
      }).join('');

      if (emptyHours.length > 0) {
        warn.classList.remove('hidden');
        warn.textContent = `⚠️ Atenção: a loja ficará SEM funcionários trabalhando às ${emptyHours.join(', ')} hoje! Ajuste os turnos, almoços ou folgas abaixo.`;
      } else {
        warn.classList.add('hidden');
      }

      const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
      list.innerHTML = '';

      g.staff.forEach((s) => {
        const shiftCfg = s.getShiftConfig();
        const offToday = s.isOffToday(g.dayInfo);
        const statusBadge =
          offToday === 'vacation' ? `<span class="role-chip stocker">🌴 Férias (${s.vacationDaysLeft}d)</span>` :
          offToday === 'day_off' ? `<span class="role-chip waiter">🏖️ Folga Hoje</span>` :
          `<span class="role-chip cashier">✅ Trabalha Hoje (${shiftCfg.short})</span>`;

        const shiftOptions = Object.values(DoceTurno.CONSTANTS.SHIFTS)
          .map((sh) => `<option value="${sh.id}" ${s.shiftId === sh.id ? 'selected' : ''}>${sh.label}</option>`)
          .join('');

        const lunchOptions = shiftCfg.lunchOptions
          .map((lh) => `<option value="${lh}" ${s.lunchHour === lh ? 'selected' : ''}>${lh}:00–${lh + 1}:00</option>`)
          .join('');

        const dayOffOptions = weekdays
          .map((wd, idx) => `<option value="${idx}" ${s.dayOffWeekday === idx ? 'selected' : ''}>${wd}</option>`)
          .join('');

        const vacStatus = s.vacationDaysLeft > 0
          ? `<span style="color:var(--sky);">🌴 Em férias remuneradas (faltam ${s.vacationDaysLeft} dia(s))</span>`
          : s.isOverdueVacation()
            ? `<span class="neg">⚠️ Férias vencidas (${s.daysWorkedSinceVacation}d trabalhados, -15% vel)!</span>`
            : s.canTakeVacation()
              ? `<span class="pos">🌴 Férias liberadas (${s.daysWorkedSinceVacation} dias trabalhados)!</span>`
              : `<span class="muted">Férias: ${s.daysWorkedSinceVacation}/30 dias trabalhados</span>`;

        const card = document.createElement('div');
        card.className = 'schedule-card';
        card.innerHTML = `
          <div class="hr-card-top">
            <strong>${s.name} <span class="muted small">(${DoceTurno.CONSTANTS.ROLES[s.role].short})</span></strong>
            ${statusBadge}
          </div>
          <div class="schedule-fields">
            <label class="schedule-field">
              <span>Turno (8h + 1h almoço)</span>
              <select class="hr-select sel-shift">${shiftOptions}</select>
            </label>
            <label class="schedule-field">
              <span>Almoço (1h)</span>
              <select class="hr-select sel-lunch">${lunchOptions}</select>
            </label>
            <label class="schedule-field">
              <span>Folga Semanal</span>
              <select class="hr-select sel-dayoff">${dayOffOptions}</select>
            </label>
          </div>
          <div class="vacation-row">
            ${vacStatus}
            ${s.canTakeVacation() ? `<button class="btn btn-primary btn-sm btn-vac">🌴 Dar Férias (3d)</button>` : ''}
          </div>
        `;

        card.querySelector('.sel-shift').addEventListener('change', (e) => {
          s.setShift(e.target.value);
          g.sound.playClick();
          this.renderScheduleTab();
          this.renderStaffBar();
        });
        card.querySelector('.sel-lunch').addEventListener('change', (e) => {
          s.lunchHour = parseInt(e.target.value, 10);
          g.sound.playClick();
          this.renderScheduleTab();
        });
        card.querySelector('.sel-dayoff').addEventListener('change', (e) => {
          s.dayOffWeekday = parseInt(e.target.value, 10);
          g.sound.playClick();
          s.resetForNewShift(g.staff.indexOf(s), g.dayInfo);
          this.renderScheduleTab();
          this.renderStaffBar();
        });
        const vacBtn = card.querySelector('.btn-vac');
        if (vacBtn) {
          vacBtn.addEventListener('click', () => g.grantStaffVacation(s.id));
        }

        list.appendChild(card);
      });
    }

    renderRecipesTab() {
      const g = this.game;
      const grid = document.getElementById('recipes-grid');
      grid.innerHTML = '';

      Object.values(DoceTurno.CONSTANTS.RECIPES).forEach((rec) => {
        const currentPrice = g.getRecipePrice(rec.id);
        const ingCost = rec.steps.reduce((sum, st) => sum + DoceTurno.CONSTANTS.INGREDIENTS[st.ingredient].cost, 0);
        const margin = currentPrice - ingCost;
        const stepsHtml = rec.steps
          .map((st, idx) => `<span class="step-pill">${idx + 1}. ${st.label} (${DoceTurno.CONSTANTS.INGREDIENTS[st.ingredient].icon})</span>`)
          .join('');

        const card = document.createElement('div');
        card.className = 'recipe-card';
        card.innerHTML = `
          <div class="hr-card-top">
            <strong>${rec.name}</strong>
            <strong class="pos">${DoceTurno.formatMoney(currentPrice)}</strong>
          </div>
          <div class="muted small">
            Insumos: ${DoceTurno.formatMoney(ingCost)} • Margem: <strong class="pos">+${DoceTurno.formatMoney(margin)}</strong> • ${'★'.repeat(rec.complexity)}
          </div>
          <div class="recipe-steps">${stepsHtml}</div>
        `;
        grid.appendChild(card);
      });
    }

    /* ==================== POST-SHIFT MODAL ==================== */
    openPostShiftModal(summary) {
      document.getElementById('postshift-title').textContent =
        `🌙 Fechamento — Dia ${summary.dayInfo.totalDay} (${summary.dayInfo.formattedDate})`;
      document.getElementById('postshift-subtitle').textContent =
        `${summary.dayInfo.weekdayFull} • ${summary.dayInfo.eventLabel}`;

      const netClass = summary.netProfit >= 0 ? 'pos' : 'neg';
      const repSign = summary.repDelta >= 0 ? '+' : '';
      const repClass = summary.repDelta >= 0 ? 'pos' : 'neg';

      const staffRows = summary.staffReport.map((sr) => {
        const deltaStr = sr.xpDelta >= 0 ? `+${sr.xpDelta} XP` : `${sr.xpDelta} XP`;
        const cls = sr.xpDelta >= 0 ? 'pos' : 'neg';
        const bonusStr = sr.perfBonus > 0 ? ` + ${DoceTurno.formatMoney(sr.perfBonus)} bônus` : '';
        const note = sr.note ? ` <span class="muted small">(${sr.note})</span>` : '';
        return `
          <div class="summary-line">
            <span>${sr.name} (Nv.${sr.level}) — ${sr.tasks} tarefas${note}</span>
            <span>
              <span class="muted small" style="margin-right:8px;">Pago: ${DoceTurno.formatMoney(sr.basePay)}${bonusStr}</span>
              <strong class="${cls}">${deltaStr}</strong>
            </span>
          </div>
        `;
      }).join('');

      document.getElementById('postshift-body').innerHTML = `
        <div class="summary-grid">
          <div class="summary-box">
            <h3>💰 Balanço Financeiro</h3>
            <div class="summary-line"><span>Vendas (${summary.servedCount} pedidos)</span><span class="pos">+${DoceTurno.formatMoney(summary.salesRevenue)}</span></div>
            <div class="summary-line"><span>Gorjetas</span><span class="pos">+${DoceTurno.formatMoney(summary.tipsRevenue)}</span></div>
            <div class="summary-line"><span>Insumos Comprados</span><span class="neg">-${DoceTurno.formatMoney(summary.stockSpent)}</span></div>
            <div class="summary-line"><span>Salários (Nível + Skills)</span><span class="neg">-${DoceTurno.formatMoney(summary.salariesPaid)}</span></div>
            <div class="summary-line"><span>Bônus de Desempenho</span><span class="neg">-${DoceTurno.formatMoney(summary.performanceBonusesPaid || 0)}</span></div>
            <div class="summary-line"><span>Aluguel, Luz &amp; Água</span><span class="neg">-${DoceTurno.formatMoney(summary.overheadPaid || 0)}</span></div>
            <div class="summary-line total"><span>Resultado do Dia</span><span class="${netClass}">${DoceTurno.formatMoney(summary.netProfit)}</span></div>
          </div>

          <div class="summary-box">
            <h3>⭐ Atendimento &amp; Reputação</h3>
            <div class="summary-line"><span>Clientes Atendidos</span><strong class="pos">${summary.servedCount}</strong></div>
            <div class="summary-line"><span>Reclamações</span><strong class="${summary.complaintsCount > 0 ? 'neg' : 'pos'}">${summary.complaintsCount}</strong></div>
            <div class="summary-line"><span>Variação de Reputação</span><strong class="${repClass}">${repSign}${summary.repDelta.toFixed(1)} ★</strong></div>
            <div class="summary-line total"><span>Reputação Atual</span><strong>${Math.round(this.game.reputation)} / 100 ★</strong></div>
          </div>
        </div>

        <div class="summary-box">
          <h3>👥 Evolução da Equipe</h3>
          ${staffRows}
        </div>
      `;

      document.getElementById('modal-postshift').classList.remove('hidden');
      this.updateTopHud();
      this.renderStaffBar();
    }

    closePostShiftModal() {
      document.getElementById('modal-postshift').classList.add('hidden');
    }

    /* ==================== SKILL TREE MODAL ==================== */
    openSkillModal(staffId) {
      const staff = this.game.staff.find((s) => s.id === staffId);
      if (!staff) return;
      this.activeSkillStaffId = staffId;
      if (this.game.phase === 'shift') {
        this.game.paused = true;
      }
      this.renderSkillModal();
      document.getElementById('modal-skills').classList.remove('hidden');
      this.updateTopHud();
    }

    closeSkillModal() {
      document.getElementById('modal-skills').classList.add('hidden');
      this.activeSkillStaffId = null;
      if (this.game.phase === 'shift') {
        this.game.paused = false;
      }
      this.updateTopHud();
    }

    renderSkillModal() {
      const staff = this.game.staff.find((s) => s.id === this.activeSkillStaffId);
      if (!staff) return;

      const roleCfg = DoceTurno.CONSTANTS.ROLES[staff.role];
      const xpReq = DoceTurno.SkillTreeSystem.xpRequiredForLevel(staff.level);

      document.getElementById('skills-title').textContent = `🌳 Árvore de Habilidades — ${staff.name}`;
      document.getElementById('skills-staff-header').innerHTML = `
        <div>
          <strong>${staff.name}</strong> • <span class="role-chip ${staff.role}">${roleCfg.label}</span> • Nível <strong>${staff.level}</strong> (${staff.xp}/${xpReq} XP)
        </div>
        <div>
          Pontos Disponíveis: <strong style="color:var(--mint);font-size:16px;">${staff.skillPoints}</strong>
        </div>
      `;

      const branchesEl = document.getElementById('skills-branches');
      branchesEl.innerHTML = '';

      const branches = DoceTurno.SkillTreeSystem.getBranches();
      Object.values(branches).forEach((branch) => {
        const col = document.createElement('div');
        col.className = 'skill-branch';
        col.innerHTML = `<h3>${branch.name}</h3>`;

        branch.nodes.forEach((node) => {
          const unlocked = staff.unlockedSkills.includes(node.id);
          const available = DoceTurno.SkillTreeSystem.canUnlock(staff, node.id);
          const stateClass = unlocked ? 'unlocked' : (available ? 'available' : 'locked');

          const nodeEl = document.createElement('div');
          nodeEl.className = `skill-node ${stateClass}`;
          nodeEl.innerHTML = `
            <div class="skill-node-title">
              <span>${node.name}</span>
              <span class="small">${unlocked ? '✅ Ativa' : `Nível ${node.tier}`}</span>
            </div>
            <div class="skill-node-desc">${node.desc}</div>
            ${!unlocked ? `<button class="btn btn-sm ${available ? 'btn-primary' : 'btn-secondary'}" ${available ? '' : 'disabled'}>Desbloquear (1 pt)</button>` : ''}
          `;

          const btn = nodeEl.querySelector('button');
          if (btn && available) {
            btn.addEventListener('click', () => {
              if (DoceTurno.SkillTreeSystem.unlock(staff, node.id)) {
                this.game.sound.playLevelUp();
                this.toast(`✨ ${staff.name} desbloqueou "${node.name}"!`, 'success');
                this.renderSkillModal();
                this.renderStaffBar();
                if (this.game.phase === 'preshift') {
                  this.renderHRTab();
                  this.renderOverviewTab();
                }
              }
            });
          }

          col.appendChild(nodeEl);
        });

        branchesEl.appendChild(col);
      });
    }

    /* ==================== MARKET MODAL (DURING SHIFT) ==================== */
    openMarketModal() {
      if (this.game.phase !== 'shift') return;
      this.game.paused = true;
      this.renderMarketModal();
      document.getElementById('modal-market').classList.remove('hidden');
      this.updateTopHud();
    }

    closeMarketModal() {
      document.getElementById('modal-market').classList.add('hidden');
      if (this.game.phase === 'shift') {
        this.game.paused = false;
      }
      this.updateTopHud();
    }

    renderMarketModal() {
      const g = this.game;
      const select = document.getElementById('market-staff-select');
      const available = g.staff.filter((s) => s.isAvailableForControl());

      // Ordena colocando Estoquistas primeiro
      available.sort((a, b) => (a.role === 'stocker' ? -1 : b.role === 'stocker' ? 1 : 0));

      select.innerHTML = '';
      if (!available.length) {
        select.innerHTML = '<option value="">Todos os funcionários já estão no mercado!</option>';
      } else {
        available.forEach((s) => {
          const time = s.role === 'stocker'
            ? Math.round(DoceTurno.CONSTANTS.MARKET_BASE_DURATION_SEC * 0.6)
            : DoceTurno.CONSTANTS.MARKET_BASE_DURATION_SEC;
          const roleLabel = DoceTurno.CONSTANTS.ROLES[s.role].short;
          const opt = document.createElement('option');
          opt.value = s.id;
          opt.textContent = `${s.name} (${roleLabel}) — ~${time}s fora`;
          select.appendChild(opt);
        });
      }

      const grid = document.getElementById('market-grid');
      grid.innerHTML = '';
      const markup = DoceTurno.CONSTANTS.MARKET_URGENT_MARKUP;

      Object.values(DoceTurno.CONSTANTS.INGREDIENTS).forEach((ing) => {
        const depotQty = g.depotStock[ing.id] || 0;
        const benchQty = g.kitchenBench[ing.id] || 0;
        const total = depotQty + benchQty;
        const cost5 = Math.round(ing.cost * 5 * markup);
        const canSend = available.length > 0 && g.money >= cost5;

        const card = document.createElement('div');
        card.className = 'stock-card';
        card.innerHTML = `
          <div class="stock-head">
            <span class="stock-name">${ing.icon} ${ing.name}</span>
          </div>
          <div class="stock-qty ${total <= 2 ? 'low' : ''}">
            Depósito: <strong>${depotQty}</strong> • Bancada: <strong>${benchQty}</strong>
          </div>
          <button class="btn btn-primary btn-sm btn-send-ing" ${canSend ? '' : 'disabled'}>
            🛒 Enviar (+5 por ${DoceTurno.formatMoney(cost5)})
          </button>
        `;

        card.querySelector('.btn-send-ing').addEventListener('click', () => {
          const staffId = select.value;
          if (g.sendStaffToMarket(staffId, [{ ingredient: ing.id, qty: 5 }])) {
            this.closeMarketModal();
          }
        });

        grid.appendChild(card);
      });
    }

    openGameOverModal(reason) {
      document.getElementById('gameover-body').innerHTML = `
        <p style="margin-bottom:12px;">${reason}</p>
        <div class="summary-box">
          <div class="summary-line"><span>Dias Sobrevividos</span><strong>${this.game.calendar.totalDay}</strong></div>
          <div class="summary-line"><span>Saldo Final</span><strong>${DoceTurno.formatMoney(this.game.money)}</strong></div>
          <div class="summary-line"><span>Reputação Final</span><strong>${Math.round(this.game.reputation)} ★</strong></div>
        </div>
      `;
      document.getElementById('modal-gameover').classList.remove('hidden');
    }
  }

  DoceTurno.UIManager = UIManager;
})(window);
