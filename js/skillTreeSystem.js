(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  const SKILL_BRANCHES = {
    agility: {
      id: 'agility',
      name: '⚡ Agilidade',
      nodes: [
        {
          id: 'agil_1',
          tier: 1,
          name: 'Passos Firmes',
          desc: '+6% velocidade de movimento natural pelo estabelecimento.',
          req: null,
          effects: { moveSpeedMult: 0.06 }
        },
        {
          id: 'agil_2',
          tier: 2,
          name: 'Gestos Precisos',
          desc: '+8% rapidez no preparo de doces, caixa e atendimento.',
          req: 'agil_1',
          effects: { workSpeedMult: 0.08 }
        },
        {
          id: 'agil_3',
          tier: 3,
          name: 'Fluxo Profissional',
          desc: '+6% velocidade de movimento e +7% rapidez adicional.',
          req: 'agil_2',
          effects: { moveSpeedMult: 0.06, workSpeedMult: 0.07 }
        }
      ]
    },
    technique: {
      id: 'technique',
      name: '🎯 Técnica & Qualidade',
      nodes: [
        {
          id: 'tech_1',
          tier: 1,
          name: 'Olho Clínico',
          desc: 'Reduz em 50% a chance de errar pedidos ou queimar receitas.',
          req: null,
          effects: { errorReduction: 0.50 }
        },
        {
          id: 'tech_2',
          tier: 2,
          name: 'Toque de Chef',
          desc: '+25% de gorjeta nos pedidos atendidos ou preparados.',
          req: 'tech_1',
          effects: { tipBonus: 0.25 }
        },
        {
          id: 'tech_3',
          tier: 3,
          name: 'Mestre Artesão',
          desc: 'Zero chance de erro/queima e +20% de gorjeta adicional.',
          req: 'tech_2',
          effects: { errorReduction: 0.50, tipBonus: 0.20 }
        }
      ]
    },
    focus: {
      id: 'focus',
      name: '🧠 Multifunção & Foco',
      nodes: [
        {
          id: 'focus_1',
          tier: 1,
          name: 'Bandeja Dupla',
          desc: 'Permite carregar até 2 itens simultaneamente.',
          req: null,
          effects: { carryCapacityBonus: 1 }
        },
        {
          id: 'focus_2',
          tier: 2,
          name: 'Sangue Frio',
          desc: '-40% perda de energia/estresse em dias festivos e picos.',
          req: 'focus_1',
          effects: { stressReduction: 0.40 }
        },
        {
          id: 'focus_3',
          tier: 3,
          name: 'Polivalente',
          desc: '+20% eficiência fora do setor principal e +25% energia máxima.',
          req: 'focus_2',
          effects: { offRoleBonus: 0.20, maxEnergyBonus: 25 }
        }
      ]
    }
  };

  class SkillTreeSystem {
    static getBranches() {
      return SKILL_BRANCHES;
    }

    static getAllNodes() {
      const list = [];
      Object.values(SKILL_BRANCHES).forEach((b) => {
        b.nodes.forEach((n) => list.push(n));
      });
      return list;
    }

    static findNode(nodeId) {
      return this.getAllNodes().find((n) => n.id === nodeId) || null;
    }

    static canUnlock(staff, nodeId) {
      if (!staff || staff.skillPoints <= 0) return false;
      if (staff.unlockedSkills.includes(nodeId)) return false;
      const node = this.findNode(nodeId);
      if (!node) return false;
      if (node.req && !staff.unlockedSkills.includes(node.req)) return false;
      return true;
    }

    static unlock(staff, nodeId) {
      if (!this.canUnlock(staff, nodeId)) return false;
      staff.skillPoints -= 1;
      staff.unlockedSkills.push(nodeId);
      const mods = this.computeModifiers(staff);
      staff.maxEnergy = 100 + mods.maxEnergyBonus;
      staff.energy = Math.min(staff.maxEnergy, staff.energy + 15);
      return true;
    }

    static computeModifiers(staff) {
      const mods = {
        moveSpeedMult: 1.0,
        workSpeedMult: 1.0,
        errorReduction: 0,
        tipBonus: 0,
        carryCapacity: 1,
        stressReduction: 0,
        offRoleBonus: 0,
        maxEnergyBonus: 0
      };

      const unlocked = (staff && staff.unlockedSkills) || [];
      unlocked.forEach((id) => {
        const node = this.findNode(id);
        if (!node || !node.effects) return;
        const e = node.effects;
        if (e.moveSpeedMult) mods.moveSpeedMult += e.moveSpeedMult;
        if (e.workSpeedMult) mods.workSpeedMult += e.workSpeedMult;
        if (e.errorReduction) mods.errorReduction += e.errorReduction;
        if (e.tipBonus) mods.tipBonus += e.tipBonus;
        if (e.carryCapacityBonus) mods.carryCapacity += e.carryCapacityBonus;
        if (e.stressReduction) mods.stressReduction += e.stressReduction;
        if (e.offRoleBonus) mods.offRoleBonus += e.offRoleBonus;
        if (e.maxEnergyBonus) mods.maxEnergyBonus += e.maxEnergyBonus;
      });

      // Bônus sutil e realista por nível (sem velocidade artificial)
      const lvl = Math.max(1, staff ? staff.level : 1);
      mods.moveSpeedMult = Math.min(1.28, mods.moveSpeedMult + (lvl - 1) * 0.015);
      mods.workSpeedMult = Math.min(1.42, mods.workSpeedMult + (lvl - 1) * 0.025);
      mods.errorReduction = Math.min(1.0, mods.errorReduction + (lvl - 1) * 0.04);

      return mods;
    }

    static xpRequiredForLevel(level) {
      return Math.round(70 + (level - 1) * 45);
    }

    static grantXp(staff, amount) {
      if (!staff || amount <= 0) return { leveledUp: false };
      staff.xp += amount;
      let leveledUp = false;
      while (staff.xp >= this.xpRequiredForLevel(staff.level)) {
        staff.xp -= this.xpRequiredForLevel(staff.level);
        staff.level += 1;
        staff.skillPoints += 1;
        leveledUp = true;
      }
      return { leveledUp };
    }

    static applyRegression(staff, amount, reason) {
      if (!staff || amount <= 0) return { regressedLevel: false, reason };
      staff.xp -= amount;
      let regressedLevel = false;
      if (staff.xp < 0) {
        if (staff.level > 1) {
          staff.level -= 1;
          staff.xp = Math.max(0, Math.round(this.xpRequiredForLevel(staff.level) * 0.55));
          regressedLevel = true;
        } else {
          staff.xp = 0;
        }
      }
      return { regressedLevel, reason };
    }
  }

  DoceTurno.SkillTreeSystem = SkillTreeSystem;
})(window);
