// Copyright (c) 2014 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Based on the original Chromium T-Rex Runner (extracted by @liuwayong).
// Modified and extended version (c) 2026 vndmtrx — all modifications
// (combat system, HUD, power-ups, Web Audio SFX, localStorage) by vndmtrx.

import { COMBAT_TIMINGS } from '../constants.js';

/**
 * Ativa o ataque equipado (Espada melee ou Magia ranged) se houver estoque e não estiver em cooldown.
 */
export function activateAttack(runner) {
    if (!runner || !runner.playing || runner.crashed) return false;
    const key = runner.equippedWeapon.key;
    if ((runner.inventory[key] || 0) <= 0) return false;

    if (runner.equippedWeapon.type === 'melee') {
        if (runner.meleeCooldown <= 0 && runner.meleeTimer <= 0) {
            runner.meleeTimer = COMBAT_TIMINGS.SWORD_DURATION;
            runner.inventory[key]--;
            runner.saveInventory();
            runner.updateArmoryUI();
            runner.playSfx('sword');
            return true;
        }
    } else if (runner.rangedCooldown <= 0) {
        runner.projectiles.push({
            x: runner.tRex.xPos + runner.tRex.config.WIDTH,
            y: runner.tRex.yPos + (runner.tRex.ducking ? 18 : 22),
            width: 14,
            height: 4,
            speed: 9
        });
        runner.rangedCooldown = COMBAT_TIMINGS.MAGIC_COOLDOWN;
        runner.inventory[key]--;
        runner.saveInventory();
        runner.updateArmoryUI();
        runner.playSfx('magic');
        return true;
    }
    return false;
}

/**
 * Atualiza cooldowns, colisão melee (Espada) e projéteis mágicos (Magia).
 */
export function updateAttack(runner, deltaTime) {
    if (runner.meleeTimer > 0) {
        runner.meleeTimer = Math.max(0, runner.meleeTimer - deltaTime);
        if (runner.meleeTimer === 0) runner.meleeCooldown = COMBAT_TIMINGS.SWORD_COOLDOWN;
    } else if (runner.meleeCooldown > 0) {
        runner.meleeCooldown = Math.max(0, runner.meleeCooldown - deltaTime);
    }

    if (runner.rangedCooldown > 0) {
        runner.rangedCooldown = Math.max(0, runner.rangedCooldown - deltaTime);
    }

    const obstacles = runner.horizon.obstacles;

    // Colisão do ataque melee (Espada)
    if (runner.meleeTimer > 0 && obstacles.length > 0) {
        const meleeX = runner.tRex.xPos + runner.tRex.config.WIDTH - 4;
        const meleeY = runner.tRex.yPos;
        const meleeW = 34;
        const meleeH = runner.tRex.config.HEIGHT;
        for (let i = obstacles.length - 1; i >= 0; i--) {
            const obs = obstacles[i];
            const obsW = obs.typeConfig.width * obs.size;
            if (meleeX < obs.xPos + obsW &&
                meleeX + meleeW > obs.xPos &&
                meleeY < obs.yPos + obs.typeConfig.height &&
                meleeY + meleeH > obs.yPos) {
                runner.spawnParticles(obs.xPos + obsW / 2, obs.yPos + obs.typeConfig.height / 2);
                obstacles.splice(i, 1);
            }
        }
    }

    // Atualização e colisão de projéteis mágicos (Ranged)
    for (let p = runner.projectiles.length - 1; p >= 0; p--) {
        const proj = runner.projectiles[p];
        proj.x += proj.speed * (deltaTime / runner.msPerFrame);
        if (proj.x > runner.dimensions.WIDTH) {
            runner.projectiles.splice(p, 1);
            continue;
        }
        for (let j = obstacles.length - 1; j >= 0; j--) {
            const o = obstacles[j];
            const oW = o.typeConfig.width * o.size;
            if (proj.x < o.xPos + oW &&
                proj.x + proj.width > o.xPos &&
                proj.y < o.yPos + o.typeConfig.height &&
                proj.y + proj.height > o.yPos) {
                runner.spawnParticles(o.xPos + oW / 2, o.yPos + o.typeConfig.height / 2);
                obstacles.splice(j, 1);
                runner.projectiles.splice(p, 1);
                break;
            }
        }
    }
}

/**
 * Desenha a espada (com rastro de corte) e os projéteis mágicos.
 */
export function drawAttack(runner, ctx) {
    if (runner.meleeTimer > 0) {
        ctx.save();
        const sx = runner.tRex.xPos + runner.tRex.config.WIDTH - 4;
        const ty = runner.tRex.yPos + (runner.tRex.ducking ? 30 : 22);
        const alpha = Math.min(1, runner.meleeTimer / COMBAT_TIMINGS.SWORD_DURATION);

        ctx.strokeStyle = '#535353';

        // Rastro de corte (fade out)
        ctx.save();
        ctx.globalAlpha = alpha * 0.45;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx + 6, ty, 22, -Math.PI * 0.35, 0.05);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.22;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx + 4, ty, 17, -Math.PI * 0.42, 0.05);
        ctx.stroke();
        ctx.restore();

        // Cabo
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, ty);
        ctx.lineTo(sx + 6, ty);
        ctx.stroke();

        // Guarda
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx + 6, ty - 5);
        ctx.lineTo(sx + 6, ty + 5);
        ctx.stroke();

        // Lâmina
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx + 6, ty);
        ctx.lineTo(sx + 28, ty);
        ctx.stroke();

        ctx.restore();
    }

    if (runner.projectiles.length > 0) {
        ctx.save();
        ctx.font = 'bold 16px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < runner.projectiles.length; i++) {
            const p = runner.projectiles[i];
            const progress = p.x / runner.dimensions.WIDTH;
            const glyph = progress < 0.18 ? '\u{1F797}' : (progress < 0.35 ? '\u{1F798}' : '\u{1F799}');
            ctx.fillText(glyph, p.x, p.y + p.height / 2);
        }
        ctx.restore();
    }
}
