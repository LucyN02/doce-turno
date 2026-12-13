(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  const SHIRT_COLORS = ['#5b8fb9', '#c86d51', '#7d9d6c', '#9c7ca5', '#d99b52', '#528f8c', '#b85d79'];

  class GameLoop {
    constructor(canvas) {
      this.canvas = canvas;
      this.sound = new DoceTurno.SoundManager();
      this.map = new DoceTurno.MapSystem();
      this.renderer = new DoceTurno.Renderer(canvas);
      this.calendar = new DoceTurno.CalendarSystem(1);

      this.phase = 'title'; // title | preshift | shift | postshift | gameover
      this.paused = true;
      this.timeScale = 1;

      this.money = DoceTurno.CONSTANTS.STARTING_MONEY;
      this.reputation = DoceTurno.CONSTANTS.STARTING_REPUTATION;
      this.activeTables = 4; // 1 a 6 mesas ativas
      this.map.setActiveTableCount(this.activeTables);
      this.dayInfo = this.calendar.getDayInfo();

      this.depotStock = {};
      this.kitchenBench = {};
      this.staff = [];
      this.candidates = [];
      this.customers = [];
      this.entryQueue = [];
      this.cashierQueue = [];
      this.orderQueue = [];
      this.floatingTexts = [];
      this.particles = [];

      this.possessedStaffId = null;
      this.shiftElapsed = 0;
      this.spawnTimer = 0;

      // Câmera suave (overview panorâmico ou follow imersivo no personagem controlado)
      this.camera = {
        mode: 'auto', // 'auto' (segue quando controla, panorâmico quando solta) | 'overview' | 'follow'
        x: this.map.width / 2,
        y: this.map.height / 2,
        zoom: 0.66
      };

      // Métricas do dia
      this.todayMetrics = this.createEmptyMetrics();

      // Input state
      this.input = { up: false, down: false, left: false, right: false };

      this.ui = new DoceTurno.UIManager(this);
      this.lastFrameTime = performance.now();
      this.hudSyncAccum = 0;

      this.ui.showTitleScreen();
      requestAnimationFrame((t) => this.tick(t));
    }

    createEmptyMetrics() {
      return {
        salesRevenue: 0,
        tipsRevenue: 0,
        stockSpent: 0,
        servedCount: 0,
        complaintsCount: 0,
        repStart: this.reputation
      };
    }

    /* ==================== NEW GAME / SAVE / LOAD ==================== */
    startNewGame() {
      this.calendar = new DoceTurno.CalendarSystem(1);
      this.dayInfo = this.calendar.getDayInfo();
      this.money = DoceTurno.CONSTANTS.STARTING_MONEY;
      this.reputation = DoceTurno.CONSTANTS.STARTING_REPUTATION;
      this.activeTables = 4;
      this.map.setActiveTableCount(this.activeTables);

      // Estoque inicial equilibrado (10 ingredientes)
      this.depotStock = {
        coffee: 7, flour: 7, sugar: 6, egg: 7, butter: 6,
        cream: 6, chocolate: 6, strawberry: 5, vanilla: 5, pistachio: 5
      };
      this.kitchenBench = {
        coffee: 4, flour: 4, sugar: 4, egg: 4, butter: 4,
        cream: 4, chocolate: 4, strawberry: 3, vanilla: 3, pistachio: 3
      };

      // Começa com 2 personagens multifuncionais em turnos escalonados (cobrindo 07:00 às 20:00!)
      this.staff = [
        new DoceTurno.StaffEntity({
          name: 'Clara',
          role: 'allrounder',
          shiftId: 'morning',
          lunchHour: 11,
          dayOffWeekday: 2, // Quarta-feira
          salary: 36,
          baseSpeed: 6,
          basePrecision: 6,
          baseStamina: 6,
          level: 1,
          skillPoints: 1,
          hairColor: '#5c3a21',
          skinColor: '#f6d5b8'
        }),
        new DoceTurno.StaffEntity({
          name: 'Lucas',
          role: 'allrounder',
          shiftId: 'evening',
          lunchHour: 15,
          dayOffWeekday: 3, // Quinta-feira
          salary: 36,
          baseSpeed: 5,
          basePrecision: 6,
          baseStamina: 6,
          level: 1,
          skillPoints: 1,
          hairColor: '#2c1b18',
          skinColor: '#e5b896'
        })
      ];

      this.possessedStaffId = this.staff[0].id;
      this.todayMetrics = this.createEmptyMetrics();
      this.generateDailyCandidates();
      this.map.resetForNewShift();
      this.staff.forEach((s, i) => s.resetForNewShift(i, this.dayInfo));

      this.phase = 'preshift';
      this.paused = true;
      this.ui.hideTitleScreen();
      this.ui.openPreShiftModal();
      this.ui.toast('Bem-vindo ao Doce Turno! Prepare o estoque e abra a confeitaria.', 'info');
    }

    saveGame() {
      try {
        const payload = {
          version: 2,
          totalDay: this.calendar.totalDay,
          money: this.money,
          reputation: this.reputation,
          activeTables: this.activeTables,
          depotStock: this.depotStock,
          kitchenBench: this.kitchenBench,
          staff: this.staff.map((s) => s.serialize())
        };
        localStorage.setItem(DoceTurno.CONSTANTS.SAVE_KEY, JSON.stringify(payload));
      } catch (e) {
        // Ignora erro de quota/storage privado
      }
    }

    peekSave() {
      try {
        const raw = localStorage.getItem(DoceTurno.CONSTANTS.SAVE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    }

    loadGame() {
      const data = this.peekSave();
      if (!data) {
        this.startNewGame();
        return;
      }
      this.calendar = new DoceTurno.CalendarSystem(data.totalDay || 1);
      this.dayInfo = this.calendar.getDayInfo();
      this.money = typeof data.money === 'number' ? data.money : DoceTurno.CONSTANTS.STARTING_MONEY;
      this.reputation = typeof data.reputation === 'number' ? data.reputation : DoceTurno.CONSTANTS.STARTING_REPUTATION;
      this.activeTables = typeof data.activeTables === 'number' ? DoceTurno.clamp(data.activeTables, 1, 6) : 4;
      this.map.setActiveTableCount(this.activeTables);
      this.depotStock = Object.assign(
        { coffee: 6, flour: 6, sugar: 6, egg: 6, butter: 6, cream: 5, chocolate: 6, strawberry: 5, vanilla: 5, pistachio: 5 },
        data.depotStock || {}
      );
      this.kitchenBench = Object.assign(
        { coffee: 4, flour: 4, sugar: 4, egg: 4, butter: 4, cream: 4, chocolate: 4, strawberry: 3, vanilla: 3, pistachio: 3 },
        data.kitchenBench || {}
      );
      const isLegacyEconomy = !data.version || data.version < 2;
      const seenIds = new Set();
      const defaultShiftCycle = ['morning', 'evening', 'mid'];
      this.staff = (data.staff || []).map((s, i) => {
        const clone = { ...s };
        if (!clone.id || seenIds.has(clone.id)) {
          clone.id = 'staff_fixed_' + Date.now().toString(36) + '_' + (i + 1);
        }
        if (isLegacyEconomy && clone.salary > 42) {
          clone.salary = Math.max(32, Math.round(clone.salary * 0.62));
        }
        if (!clone.shiftId) {
          clone.shiftId = defaultShiftCycle[i % defaultShiftCycle.length];
        }
        if (clone.dayOffWeekday == null) {
          clone.dayOffWeekday = (i + 2) % 7;
        }
        seenIds.add(clone.id);
        return new DoceTurno.StaffEntity(clone);
      });
      if (!this.staff.length) {
        this.startNewGame();
        return;
      }

      this.possessedStaffId = this.staff[0].id;
      this.todayMetrics = this.createEmptyMetrics();
      this.generateDailyCandidates();
      this.map.resetForNewShift();
      this.staff.forEach((s, i) => s.resetForNewShift(i, this.dayInfo));

      this.phase = 'preshift';
      this.paused = true;
      this.ui.hideTitleScreen();
      this.ui.openPreShiftModal();
      this.ui.toast(`Jogo carregado! Dia ${this.dayInfo.totalDay} pronto para começar.`, 'success');
    }

    /* ==================== PRE-SHIFT ACTIONS ==================== */
    generateDailyCandidates() {
      const usedNames = new Set(this.staff.map((s) => s.name));
      const pool = DoceTurno.CONSTANTS.STAFF_FIRST_NAMES.filter((n) => !usedNames.has(n));
      const roles = ['waiter', 'baker', 'cashier', 'stocker', 'allrounder'];
      this.candidates = [];

      for (let i = 0; i < 4; i++) {
        const name = pool.length ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0] : `Chef ${i + 1}`;
        const role = roles[(this.calendar.totalDay + i) % roles.length];
        const baseSpeed = 4 + Math.floor(Math.random() * 5);
        const basePrecision = 4 + Math.floor(Math.random() * 5);
        const baseStamina = 4 + Math.floor(Math.random() * 5);
        const score = baseSpeed + basePrecision + baseStamina;
        const salary = 28 + Math.round(score * 1.4);
        const hireFee = 55 + score * 3;

        this.candidates.push({
          id: 'cand_' + this.calendar.totalDay + '_' + i,
          name,
          role,
          baseSpeed,
          basePrecision,
          baseStamina,
          salary,
          hireFee,
          hairColor: DoceTurno.CONSTANTS.HAIR_COLORS[Math.floor(Math.random() * DoceTurno.CONSTANTS.HAIR_COLORS.length)],
          skinColor: DoceTurno.CONSTANTS.SKIN_COLORS[Math.floor(Math.random() * DoceTurno.CONSTANTS.SKIN_COLORS.length)]
        });
      }
    }

    buyIngredient(ingredientId, qty) {
      const ing = DoceTurno.CONSTANTS.INGREDIENTS[ingredientId];
      if (!ing) return;
      const cost = ing.cost * qty;
      if (this.money < cost) {
        this.sound.playError();
        this.ui.toast('Dinheiro insuficiente!', 'danger');
        return;
      }
      this.money -= cost;
      this.depotStock[ingredientId] = (this.depotStock[ingredientId] || 0) + qty;
      this.todayMetrics.stockSpent += cost;
      this.sound.playCash();
      this.ui.renderStockTab();
      this.ui.renderOverviewTab();
      this.ui.updateTopHud();
    }

    buyRecommendedStock() {
      const target = this.dayInfo.holiday ? 18 : (this.dayInfo.isWeekend ? 14 : 10);
      let boughtAny = false;
      Object.values(DoceTurno.CONSTANTS.INGREDIENTS).forEach((ing) => {
        const have = (this.depotStock[ing.id] || 0) + (this.kitchenBench[ing.id] || 0);
        const need = Math.max(0, target - have);
        if (need > 0) {
          const affordable = Math.min(need, Math.floor(this.money / ing.cost));
          if (affordable > 0) {
            this.money -= affordable * ing.cost;
            this.depotStock[ing.id] = (this.depotStock[ing.id] || 0) + affordable;
            this.todayMetrics.stockSpent += affordable * ing.cost;
            boughtAny = true;
          }
        }
      });

      if (boughtAny) {
        this.sound.playCash();
        this.ui.toast('📦 Pacote recomendado adquirido!', 'success');
        this.ui.renderStockTab();
        this.ui.renderOverviewTab();
        this.ui.updateTopHud();
      } else {
        this.ui.toast('Seu estoque já está bem abastecido para hoje!', 'info');
      }
    }

    hireCandidate(candId) {
      if (this.staff.length >= DoceTurno.CONSTANTS.MAX_STAFF) return;
      const idx = this.candidates.findIndex((c) => c.id === candId);
      if (idx === -1) return;
      const c = this.candidates[idx];
      if (this.money < c.hireFee) {
        this.sound.playError();
        return;
      }
      this.money -= c.hireFee;
      this.candidates.splice(idx, 1);

      // Escolhe o turno menos coberto para o novo contratado
      const shiftOrder = ['morning', 'evening', 'mid'];
      const counts = { morning: 0, mid: 0, evening: 0 };
      this.staff.forEach((s) => { counts[s.shiftId] = (counts[s.shiftId] || 0) + 1; });
      shiftOrder.sort((a, b) => counts[a] - counts[b]);
      const chosenShift = shiftOrder[0];

      const newStaff = new DoceTurno.StaffEntity({
        name: c.name,
        role: c.role,
        shiftId: chosenShift,
        dayOffWeekday: (this.staff.length + 2) % 7,
        salary: c.salary,
        baseSpeed: c.baseSpeed,
        basePrecision: c.basePrecision,
        baseStamina: c.baseStamina,
        level: 1,
        skillPoints: 1,
        hairColor: c.hairColor,
        skinColor: c.skinColor
      });
      newStaff.resetForNewShift(this.staff.length);
      this.staff.push(newStaff);

      this.sound.playSuccess();
      this.ui.toast(`🎉 ${c.name} entrou para a equipe!`, 'success');
      this.ui.renderHRTab();
      this.ui.renderScheduleTab();
      this.ui.renderOverviewTab();
      this.ui.renderStaffBar();
      this.ui.updateTopHud();
    }

    fireStaff(staffId) {
      if (this.staff.length <= 1) return;
      const idx = this.staff.findIndex((s) => s.id === staffId);
      if (idx === -1) return;
      const removed = this.staff.splice(idx, 1)[0];
      if (this.possessedStaffId === removed.id) {
        this.possessedStaffId = this.staff[0] ? this.staff[0].id : null;
      }
      this.sound.playClick();
      this.ui.toast(`${removed.name} foi desligado(a) da equipe.`, 'info');
      this.ui.renderHRTab();
      this.ui.renderScheduleTab();
      this.ui.renderOverviewTab();
      this.ui.renderStaffBar();
    }

    /* ==================== SHIFT LIFECYCLE ==================== */
    startShift() {
      this.phase = 'shift';
      this.paused = false;
      this.shiftElapsed = 0;
      this.spawnTimer = 1.6;
      this.customers = [];
      this.entryQueue = [];
      this.cashierQueue = [];
      this.orderQueue = [];
      this.floatingTexts = [];
      this.particles = [];
      this.todayMetrics.repStart = this.reputation;

      this.map.resetForNewShift();
      this.staff.forEach((s, i) => s.resetForNewShift(i, this.dayInfo));

      // Garante que o controle inicial comece em alguém que está no turno das 07:00
      const firstActive = this.staff.find((s) => s.isAvailableForControl());
      this.possessedStaffId = firstActive ? firstActive.id : null;

      this.ui.closePreShiftModal();
      this.sound.playBell();
      this.ui.toast(`🔔 Confeitaria aberta! Expediente 07:00–20:00.`, 'success');
      this.ui.updateTopHud();
      this.ui.renderStaffBar();
    }

    getDailyOverhead() {
      const extraStaff = Math.max(0, this.staff.length - 2);
      return DoceTurno.CONSTANTS.DAILY_FIXED_OVERHEAD + extraStaff * DoceTurno.CONSTANTS.OVERHEAD_PER_EXTRA_STAFF;
    }

    endShift() {
      this.phase = 'postshift';
      this.paused = true;
      this.sound.playBell();

      // Clientes que já receberam seu doce ou estavam na fila do caixa quitam a conta no fechamento
      this.customers.forEach((c) => {
        if (c.state === 'eating' || c.state === 'walking_to_cashier' || c.state === 'waiting_pay') {
          const price = this.getRecipePrice(c.desiredRecipeId);
          const tip = Math.round(price * 0.08);
          this.money += price + tip;
          this.todayMetrics.salesRevenue += price;
          this.todayMetrics.tipsRevenue += tip;
          this.todayMetrics.servedCount += 1;
        }
      });

      let salariesPaid = 0;
      let performanceBonusesPaid = 0;

      // Avaliação de progressão / regressão dinâmica, folgas, férias e pagamento
      const staffReport = this.staff.map((s) => {
        const offReason = s.isOffToday(this.dayInfo);
        const basePay = s.getEffectiveSalary();
        const perfBonus = offReason ? 0 : s.getPerformanceBonus();
        const totalPay = basePay + perfBonus;
        salariesPaid += basePay;
        performanceBonusesPaid += perfBonus;

        let note = '';
        if (offReason === 'vacation') {
          s.idleDays = 0;
          s.vacationDaysLeft = Math.max(0, s.vacationDaysLeft - 1);
          if (s.vacationDaysLeft === 0) {
            DoceTurno.SkillTreeSystem.grantXp(s, 15);
            s.xpDeltaToday += 15;
            note = '🌴 Retornou das férias revigorado (+15 XP)';
          } else {
            note = `🌴 Em férias (restam ${s.vacationDaysLeft}d)`;
          }
        } else if (offReason === 'day_off') {
          s.idleDays = 0;
          note = '🏖️ Folga semanal remunerada';
        } else {
          s.daysWorkedSinceVacation += 1;
          if (s.tasksCompletedToday === 0) {
            s.idleDays += 1;
            if (s.idleDays >= 2) {
              const reg = DoceTurno.SkillTreeSystem.applyRegression(s, 15, 'Ociosidade');
              s.xpDeltaToday -= 15;
              note = reg.regressedLevel ? 'Regrediu de nível por ociosidade' : 'Penalidade por ociosidade';
            } else {
              note = 'Ocioso hoje';
            }
          } else {
            s.idleDays = 0;
            if (s.exhaustedTimeToday > 22) {
              const reg = DoceTurno.SkillTreeSystem.applyRegression(s, 12, 'Exaustão');
              s.xpDeltaToday -= 12;
              note = reg.regressedLevel ? 'Regrediu por exaustão' : 'Trabalhou exausto (-12 XP)';
            } else if (s.errorsToday === 0 && s.tasksCompletedToday >= 4) {
              DoceTurno.SkillTreeSystem.grantXp(s, 12);
              s.xpDeltaToday += 12;
              note = 'Turno impecável (+12 XP)';
            }
          }
        }
        return {
          name: s.name,
          level: s.level,
          tasks: s.tasksCompletedToday,
          xpDelta: s.xpDeltaToday,
          basePay,
          perfBonus,
          totalPay,
          note
        };
      });

      const overheadPaid = this.getDailyOverhead();
      this.money -= (salariesPaid + performanceBonusesPaid + overheadPaid);

      const netProfit =
        this.todayMetrics.salesRevenue +
        this.todayMetrics.tipsRevenue -
        this.todayMetrics.stockSpent -
        salariesPaid -
        performanceBonusesPaid -
        overheadPaid;

      const summary = {
        dayInfo: this.dayInfo,
        salesRevenue: this.todayMetrics.salesRevenue,
        tipsRevenue: this.todayMetrics.tipsRevenue,
        stockSpent: this.todayMetrics.stockSpent,
        salariesPaid,
        performanceBonusesPaid,
        overheadPaid,
        netProfit,
        servedCount: this.todayMetrics.servedCount,
        complaintsCount: this.todayMetrics.complaintsCount,
        repDelta: this.reputation - this.todayMetrics.repStart,
        staffReport
      };

      // Verifica falência (reputação zerada ou dívida severa)
      if (this.reputation <= 0 || this.money < -300) {
        this.phase = 'gameover';
        const reason = this.reputation <= 0
          ? 'A reputação da confeitaria chegou a 0 ★ devido às reclamações.'
          : 'A confeitaria acumulou dívidas acima do limite de crédito (-R$ 300,00).';
        localStorage.removeItem(DoceTurno.CONSTANTS.SAVE_KEY);
        this.ui.openGameOverModal(reason);
        return;
      }

      // Avança o dia no save para que "Continuar" abra já na manhã seguinte
      this.saveGame();
      this.ui.openPostShiftModal(summary);
    }

    advanceToNextMorning() {
      this.calendar.advanceDay();
      this.dayInfo = this.calendar.getDayInfo();
      this.todayMetrics = this.createEmptyMetrics();
      this.generateDailyCandidates();
      this.saveGame();

      this.phase = 'preshift';
      this.paused = true;
      this.ui.closePostShiftModal();
      this.ui.openPreShiftModal();
    }

    /* ==================== GAMEPLAY HELPERS ==================== */
    getReputationPriceMultiplier() {
      // Balanceado: Reputação 50 = 1.02x; Reputação 100 = 1.22x; Reputação 10 = 0.86x
      return 0.82 + (this.reputation / 100) * 0.40;
    }

    setActiveTables(newCount) {
      const clamped = this.map.setActiveTableCount(newCount);
      if (clamped === this.activeTables) return;
      this.activeTables = clamped;
      this.sound.playClick();
      this.ui.toast(`🪑 Salão ajustado para ${this.activeTables} mesa(s) ativa(s).`, 'info');
      this.ui.updateTopHud();
      if (this.phase === 'preshift') {
        this.ui.renderOverviewTab();
      }
    }

    getRecipePrice(recipeId) {
      const rec = DoceTurno.CONSTANTS.RECIPES[recipeId];
      if (!rec) return 0;
      const ingCost = rec.steps.reduce((sum, st) => sum + DoceTurno.CONSTANTS.INGREDIENTS[st.ingredient].cost, 0);
      const rawPrice = Math.round(rec.basePrice * this.getReputationPriceMultiplier() * this.dayInfo.priceBonus);
      // Garante que nenhuma receita seja vendida mais barata que seus ingredientes (margem mínima segura)
      return Math.max(Math.ceil(ingCost * 1.8), rawPrice);
    }

    getCurrentGameHour() {
      const span = DoceTurno.CONSTANTS.SHIFT_END_HOUR - DoceTurno.CONSTANTS.SHIFT_START_HOUR;
      const ratio = DoceTurno.clamp(this.shiftElapsed / DoceTurno.CONSTANTS.SHIFT_DURATION_REAL_SEC, 0, 1);
      return DoceTurno.CONSTANTS.SHIFT_START_HOUR + ratio * span;
    }

    grantStaffVacation(staffId) {
      const st = this.staff.find((s) => s.id === staffId);
      if (!st || !st.canTakeVacation()) return false;
      st.vacationDaysLeft = 3; // 3 dias de férias remuneradas
      st.daysWorkedSinceVacation = 0;
      this.sound.playSuccess();
      this.ui.toast(`🌴 ${st.name} entrou em férias remuneradas por 3 dias!`, 'success');
      if (this.phase === 'preshift') {
        this.ui.renderScheduleTab();
        this.ui.renderHRTab();
        this.ui.renderStaffBar();
      }
      return true;
    }

    getHourlyCoverage() {
      const start = DoceTurno.CONSTANTS.SHIFT_START_HOUR;
      const end = DoceTurno.CONSTANTS.SHIFT_END_HOUR;
      const hours = [];
      for (let h = start; h < end; h++) {
        let working = 0;
        let lunch = 0;
        this.staff.forEach((s) => {
          if (s.isOffToday(this.dayInfo)) return;
          const cfg = s.getShiftConfig();
          if (h >= cfg.startHour && h < cfg.endHour) {
            if (h === s.lunchHour) lunch += 1;
            else working += 1;
          }
        });
        hours.push({ hour: h, working, lunch });
      }
      return hours;
    }

    getFormattedClock() {
      const totalMinutes = (DoceTurno.CONSTANTS.SHIFT_END_HOUR - DoceTurno.CONSTANTS.SHIFT_START_HOUR) * 60;
      const ratio = DoceTurno.clamp(this.shiftElapsed / DoceTurno.CONSTANTS.SHIFT_DURATION_REAL_SEC, 0, 1);
      const mins = Math.floor(ratio * totalMinutes);
      const h = DoceTurno.CONSTANTS.SHIFT_START_HOUR + Math.floor(mins / 60);
      const m = mins % 60;
      return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    }

    getPossessedStaff() {
      if (!this.possessedStaffId) return null;
      return this.staff.find((s) => s.id === this.possessedStaffId) || null;
    }

    togglePossessStaff(staffId) {
      if (this.possessedStaffId === staffId) {
        this.possessedStaffId = null;
        this.sound.playClick();
      } else {
        const st = this.staff.find((s) => s.id === staffId);
        if (!st) return;
        if (st.marketRun) {
          this.ui.toast(`🛒 ${st.name} está no mercado no momento!`, 'info');
          return;
        }
        if (st.schedulePhase === 'day_off') {
          this.ui.toast(`🏖️ ${st.name} está de folga semanal hoje!`, 'info');
          return;
        }
        if (st.schedulePhase === 'vacation') {
          this.ui.toast(`🌴 ${st.name} está de férias (faltam ${st.vacationDaysLeft} dia(s))!`, 'info');
          return;
        }
        if (st.schedulePhase === 'lunch') {
          this.ui.toast(`🍽️ ${st.name} está em horário de almoço (${st.lunchHour}h–${st.lunchHour + 1}h)!`, 'info');
          return;
        }
        if (st.schedulePhase === 'before_shift') {
          this.ui.toast(`🕗 ${st.name} só entra no turno às ${st.getShiftConfig().startHour}:00!`, 'info');
          return;
        }
        if (st.schedulePhase === 'leaving_shift' || st.schedulePhase === 'after_shift') {
          this.ui.toast(`👋 ${st.name} já completou suas 8h de trabalho hoje!`, 'info');
          return;
        }
        this.possessedStaffId = st.id;
        st.aiTask = null;
        this.sound.playClick();
      }
      this.ui.updateTopHud();
      this.ui.renderStaffBar();
    }

    getMissingIngredients() {
      return Object.keys(DoceTurno.CONSTANTS.INGREDIENTS).filter(
        (k) => (this.depotStock[k] || 0) + (this.kitchenBench[k] || 0) <= 1
      );
    }

    sendStaffToMarket(staffId, items) {
      if (this.phase !== 'shift') return false;
      const st = this.staff.find((s) => s.id === staffId);
      if (!st || st.marketRun) {
        this.ui.toast('Este funcionário não está disponível para ir ao mercado.', 'danger');
        return false;
      }
      if (!items || !items.length) return false;

      const markup = DoceTurno.CONSTANTS.MARKET_URGENT_MARKUP;
      const totalCost = items.reduce((sum, entry) => {
        const ing = DoceTurno.CONSTANTS.INGREDIENTS[entry.ingredient];
        return sum + Math.round(ing.cost * entry.qty * markup);
      }, 0);

      if (this.money < totalCost) {
        this.sound.playError();
        this.ui.toast(`Dinheiro insuficiente! Precisa de ${DoceTurno.formatMoney(totalCost)}.`, 'danger');
        return false;
      }

      this.money -= totalCost;
      this.todayMetrics.stockSpent += totalCost;
      st.sendToMarket(items, this);
      this.sound.playCash();
      this.ui.toast(`🛒 ${st.name} foi ao mercado buscar insumos (${DoceTurno.formatMoney(totalCost)})!`, 'info');
      this.ui.updateTopHud();
      this.ui.renderStaffBar();
      return true;
    }

    releasePossession() {
      if (this.possessedStaffId) {
        this.possessedStaffId = null;
        this.sound.playClick();
        this.ui.updateTopHud();
        this.ui.renderStaffBar();
      }
    }

    cycleSpeed() {
      const speeds = [1, 1.5, 2];
      const nextIdx = (speeds.indexOf(this.timeScale) + 1) % speeds.length;
      this.timeScale = speeds[nextIdx];
      this.sound.playClick();
      this.ui.updateTopHud();
    }

    togglePause() {
      if (this.phase !== 'shift') return;
      this.paused = !this.paused;
      this.sound.playClick();
      this.ui.updateTopHud();
    }

    spawnFloatingText(x, y, text, color) {
      this.floatingTexts.push({ x, y, text, color, life: 1.45, maxLife: 1.45 });
    }

    spawnParticles(x, y, color, count, kind) {
      const n = count || 6;
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.6;
        const speed = kind === 'steam' ? 14 + Math.random() * 14 : 32 + Math.random() * 48;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 6,
          vx: kind === 'steam' ? (Math.random() - 0.5) * 10 : Math.cos(angle) * speed,
          vy: kind === 'steam' ? -speed : Math.sin(angle) * speed - 22,
          color: color || '#f4c152',
          size: kind === 'steam' ? 4 + Math.random() * 4 : 3 + Math.random() * 3,
          kind: kind || 'dot',
          life: kind === 'steam' ? 0.9 + Math.random() * 0.4 : 0.65 + Math.random() * 0.35,
          maxLife: kind === 'steam' ? 1.3 : 1.0
        });
      }
    }

    getLowestBenchIngredient(allowHigh) {
      let bestKey = null;
      let lowestRatio = allowHigh ? 0.99 : 0.55;
      for (const key of Object.keys(DoceTurno.CONSTANTS.INGREDIENTS)) {
        if ((this.depotStock[key] || 0) <= 0) continue;
        const maxB = DoceTurno.CONSTANTS.INGREDIENTS[key].benchMax;
        const ratio = (this.kitchenBench[key] || 0) / maxB;
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          bestKey = key;
        }
      }
      return bestKey;
    }

    isTaskClaimed(type, targetId, excludeStaffId) {
      return this.staff.some((s) => {
        if (s.id === excludeStaffId || s.id === this.possessedStaffId || !s.aiTask) return false;
        if (s.aiTask.type !== type) return false;
        if (!targetId) return true;
        return (
          s.aiTask.customerId === targetId ||
          s.aiTask.stationId === targetId ||
          s.aiTask.orderId === targetId ||
          s.aiTask.ingredient === targetId
        );
      });
    }

    isCustomerTargetedByOther(customerId, excludeStaffId) {
      return this.staff.some(
        (s) => s.id !== excludeStaffId && s.aiTask && s.aiTask.type === 'deliver_dish' && s.aiTask.customerId === customerId
      );
    }

    spawnCustomer() {
      // Limite de clientes proporcional às mesas ativas (reduzir mesas protege contra superlotação!)
      const maxSimultaneous = this.activeTables + 5;
      if (this.entryQueue.length >= Math.min(4, Math.max(2, this.activeTables))) return;
      if (this.customers.length >= maxSimultaneous) return;

      // Escolhe entre as 9 receitas conforme dia da semana / festivo / clima
      const wComplex = this.dayInfo.complexDemandWeight;
      const weights = [
        { id: 'espresso', w: 1.1 * this.dayInfo.weather.coffeeBoost },
        { id: 'cappuccino', w: 0.9 * this.dayInfo.weather.coffeeBoost },
        { id: 'cupcake', w: 0.9 * wComplex },
        { id: 'brownie', w: 0.8 * wComplex },
        { id: 'croissant', w: 0.8 * wComplex },
        { id: 'pudding', w: 0.78 * wComplex },
        { id: 'tart', w: 0.52 * wComplex },
        { id: 'cheesecake', w: 0.50 * wComplex },
        { id: 'macaron', w: 0.48 * wComplex }
      ];
      const totalW = weights.reduce((acc, item) => acc + item.w, 0);
      let r = Math.random() * totalW;
      let recipeId = 'espresso';
      for (const item of weights) {
        r -= item.w;
        if (r <= 0) {
          recipeId = item.id;
          break;
        }
      }

      const name = DoceTurno.CONSTANTS.CUSTOMER_NAMES[
        Math.floor(Math.random() * DoceTurno.CONSTANTS.CUSTOMER_NAMES.length)
      ];
      const cust = new DoceTurno.CustomerEntity({
        name,
        desiredRecipeId: recipeId,
        x: this.map.entrance.x,
        y: this.map.entrance.y,
        shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
        maxPatience: this.dayInfo.holiday ? 108 : 120
      });

      this.customers.push(cust);
      this.entryQueue.push(cust);
      this.repositionEntryQueue();
    }

    repositionEntryQueue() {
      this.entryQueue.forEach((c, idx) => {
        const spot = this.map.entryQueueSpots[Math.min(idx, this.map.entryQueueSpots.length - 1)];
        c.targetX = spot.x;
        c.targetY = spot.y;
      });
    }

    completeCustomerPayment(cust, cashierStaff) {
      const price = this.getRecipePrice(cust.desiredRecipeId);
      const cashierTip = cashierStaff ? cashierStaff.getModifiers().tipBonus : 0;
      // Gorjetas justas (6% a 15% base + bônus de habilidade)
      const tipRate = 0.06 + cust.servedPatienceRatio * 0.09 + ((cust.servedTipBonus || 0) + cashierTip) * 0.65;
      const tip = Math.round(price * tipRate);

      this.money += price + tip;
      this.todayMetrics.salesRevenue += price;
      this.todayMetrics.tipsRevenue += tip;
      this.todayMetrics.servedCount += 1;

      const repGain = cust.servedPatienceRatio > 0.65 ? 1.5 : 0.8;
      this.reputation = DoceTurno.clamp(this.reputation + repGain, 0, 100);

      cust.state = 'leaving_happy';
      cust.targetX = this.map.exit.x;
      cust.targetY = this.map.exit.y;

      this.sound.playCash();
      this.spawnParticles(cust.x, cust.y - 20, '#f4c152', 7, 'coin');
      this.spawnFloatingText(cust.x, cust.y - 36, `+${DoceTurno.formatMoney(price + tip)}`, '#5ec28c');
      if (cashierStaff) cashierStaff.recordSuccess(this, 11);
    }

    registerComplaint(cust) {
      this.todayMetrics.complaintsCount += 1;
      this.reputation = DoceTurno.clamp(this.reputation - 4.5, 0, 100);
      this.sound.playComplaint();
      this.spawnFloatingText(cust.x, cust.y - 40, '😡 Reclamação! -4.5 ★', '#e45757');
      this.ui.toast(`😡 ${cust.name} perdeu a paciência e fez uma reclamação!`, 'danger');
    }

    cycleCameraMode() {
      const modes = ['auto', 'follow', 'overview'];
      const idx = (modes.indexOf(this.camera.mode) + 1) % modes.length;
      this.camera.mode = modes[idx];
      this.sound.playClick();
      const labels = {
        auto: '🎥 Câmera: Automática (Zoom ao controlar)',
        follow: '🎥 Câmera: Aproximada (Imersiva)',
        overview: '🎥 Câmera: Panorâmica (Mapa inteiro)'
      };
      this.ui.toast(labels[this.camera.mode], 'info');
      this.ui.updateTopHud();
    }

    updateCamera(rawDt) {
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const mw = this.map.width;
      const mh = this.map.height;
      const fitZoom = Math.min(cw / mw, ch / mh);

      const possessed = this.getPossessedStaff();
      const shouldFollow =
        (this.camera.mode === 'follow' && (possessed || this.staff[0])) ||
        (this.camera.mode === 'auto' && this.phase === 'shift' && !!possessed);

      let targetZoom = fitZoom;
      let targetX = mw / 2;
      let targetY = mh / 2;

      if (shouldFollow) {
        const focus = possessed || this.staff[0];
        targetZoom = 0.96;
        targetX = focus.x;
        targetY = focus.y;
      }

      const lerp = 1 - Math.exp(-5.5 * rawDt);
      this.camera.zoom += (targetZoom - this.camera.zoom) * lerp;
      this.camera.x += (targetX - this.camera.x) * lerp;
      this.camera.y += (targetY - this.camera.y) * lerp;

      // Mantém a câmera dentro dos limites do mundo
      const halfW = (cw / 2) / this.camera.zoom;
      const halfH = (ch / 2) / this.camera.zoom;
      if (halfW * 2 >= mw) {
        this.camera.x = mw / 2;
      } else {
        this.camera.x = DoceTurno.clamp(this.camera.x, halfW, mw - halfW);
      }
      if (halfH * 2 >= mh) {
        this.camera.y = mh / 2;
      } else {
        this.camera.y = DoceTurno.clamp(this.camera.y, halfH, mh - halfH);
      }
    }

    screenToWorld(canvasX, canvasY) {
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      return {
        x: (canvasX - cw / 2) / this.camera.zoom + this.camera.x,
        y: (canvasY - ch / 2) / this.camera.zoom + this.camera.y
      };
    }

    /* ==================== MAIN LOOP ==================== */
    tick(now) {
      const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (this.phase === 'shift' && !this.paused) {
        const dt = rawDt * this.timeScale;
        this.updateShift(dt);
      }

      this.updateCamera(rawDt);
      this.renderer.render(this, rawDt);
      requestAnimationFrame((t) => this.tick(t));
    }

    updateShift(dt) {
      this.shiftElapsed += dt;

      // Spawn dinâmico de clientes ajustado pelo fluxo do dia, reputação e mesas abertas
      const remaining = DoceTurno.CONSTANTS.SHIFT_DURATION_REAL_SEC - this.shiftElapsed;
      if (remaining > 18) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnCustomer();
          const repFactor = 0.78 + (this.reputation / 100) * 0.52;
          const tableFactor = 0.68 + this.activeTables * 0.11; // 1 mesa = 0.79x, 4 mesas = 1.12x, 6 mesas = 1.34x
          const baseInterval = 8.8 / (this.dayInfo.flowMultiplier * repFactor * tableFactor);
          this.spawnTimer = DoceTurno.clamp(baseInterval * (0.8 + Math.random() * 0.4), 2.8, 12.0);
        }
      }

      // Estações de produção avançam passivamente + emitem vapor quando ativas
      for (const s of this.map.stations) {
        if (s.activeJob && s.activeJob.progress < 1) {
          if (!s.activeJob.attended) {
            s.activeJob.progress = Math.min(1, s.activeJob.progress + (dt * 0.24) / s.activeJob.duration);
          }
          s.activeJob.attended = false;
          if ((s.type === 'espresso' || s.type === 'oven') && Math.random() < dt * 4.5) {
            this.spawnParticles(s.x, s.y - 16, 'rgba(255,250,242,0.75)', 1, 'steam');
          }
        }
      }

      // Atualiza partículas
      this.particles.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind !== 'steam') p.vy += 65 * dt;
        p.life -= dt;
      });
      this.particles = this.particles.filter((p) => p.life > 0);

      // Atualiza equipe
      this.staff.forEach((s) => {
        s.update(dt, this, this.possessedStaffId === s.id);
      });

      // Atualiza clientes e filas
      this.repositionEntryQueue();
      this.customers.forEach((c) => c.update(dt, this));
      this.customers = this.customers.filter((c) => !c.removed);

      // Textos flutuantes
      this.floatingTexts.forEach((ft) => {
        ft.y -= 26 * dt;
        ft.life -= dt;
      });
      this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);

      // Atualiza HUD periodicamente
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.2) {
        this.hudSyncAccum = 0;
        this.ui.updateTopHud();
        this.ui.renderStaffBar();
      }

      // Fim do expediente (18:00)
      if (this.shiftElapsed >= DoceTurno.CONSTANTS.SHIFT_DURATION_REAL_SEC) {
        this.endShift();
      }
    }

    handleCanvasClick(canvasX, canvasY) {
      if (this.phase !== 'shift') return;
      const world = this.screenToWorld(canvasX, canvasY);
      // Verifica se clicou em algum funcionário para assumir controle
      for (const s of this.staff) {
        if (!s.isOffSite && DoceTurno.dist(world.x, world.y, s.x, s.y) <= 34) {
          this.togglePossessStaff(s.id);
          return;
        }
      }
    }
  }

  DoceTurno.GameLoop = GameLoop;
})(window);
