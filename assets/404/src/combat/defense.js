// Copyright (c) 2014 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Based on the original Chromium T-Rex Runner (extracted by @liuwayong).
// Modified and extended version (c) 2026 vndmtrx — all modifications
// (combat system, HUD, power-ups, Web Audio SFX, localStorage) by vndmtrx.

import { COMBAT_TIMINGS } from '../constants.js';

/**
 * Ativa a defesa equipada (Escudo ou Fantasma) se houver estoque e não estiver em cooldown.
 */
export function activateDefense(runner) {
    if (!runner || !runner.playing || runner.crashed) return false;
    const def = runner.equippedDefense || 'shield';
    if ((runner.inventory[def] || 0) <= 0) return false;

    if (def === 'shield') {
        if (runner.shieldCooldown <= 0 && runner.shieldTimer <= 0) {
            runner.shieldTimer = COMBAT_TIMINGS.SHIELD_DURATION;
            runner.inventory.shield--;
            runner.saveInventory();
            runner.updateArmoryUI();
            runner.playSfx('shield');
            return true;
        }
    } else if (runner.ghostCooldown <= 0 && runner.ghostTimer <= 0) {
        runner.ghostTimer = COMBAT_TIMINGS.GHOST_DURATION;
        runner.inventory.ghost--;
        runner.saveInventory();
        runner.updateArmoryUI();
        runner.playSfx('ghost');
        return true;
    }
    return false;
}

/**
 * Atualiza temporizadores e cooldowns pós-efeito de Escudo e Fantasma.
 */
export function updateDefense(runner, deltaTime) {
    if (runner.shieldTimer > 0) {
        runner.shieldTimer = Math.max(0, runner.shieldTimer - deltaTime);
        if (runner.shieldTimer === 0) runner.shieldCooldown = COMBAT_TIMINGS.SHIELD_COOLDOWN;
    } else if (runner.shieldCooldown > 0) {
        runner.shieldCooldown = Math.max(0, runner.shieldCooldown - deltaTime);
    }

    if (runner.ghostTimer > 0) {
        runner.ghostTimer = Math.max(0, runner.ghostTimer - deltaTime);
        if (runner.ghostTimer === 0) runner.ghostCooldown = COMBAT_TIMINGS.GHOST_COOLDOWN;
    } else if (runner.ghostCooldown > 0) {
        runner.ghostCooldown = Math.max(0, runner.ghostCooldown - deltaTime);
    }
}

/**
 * Desenha o arco de escudo à frente do dinossauro quando ativo.
 */
export function drawDefense(runner, ctx) {
    if (runner.shieldTimer > 0) {
        ctx.save();
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(
            runner.tRex.xPos + runner.tRex.config.WIDTH + 4,
            runner.tRex.yPos + 22,
            18,
            -Math.PI / 3,
            Math.PI / 3
        );
        ctx.stroke();
        ctx.restore();
    }
}
