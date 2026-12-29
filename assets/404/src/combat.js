// Copyright (c) 2014 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Based on the original Chromium T-Rex Runner (extracted by @liuwayong).
// Modified and extended version (c) 2026 vndmtrx — all modifications
// (combat system, HUD, power-ups, Web Audio SFX, localStorage) by vndmtrx.

export { activateDefense, updateDefense, drawDefense } from './combat/defense.js';
export { activateAttack, updateAttack, drawAttack } from './combat/attack.js';

/**
 * Seleciona um item de defesa (shield, ghost) ou ataque (sword, magic) no HUD.
 */
export function selectCombatItem(runner, itemId) {
    if (!runner || !runner.inventory || (runner.inventory[itemId] || 0) <= 0) {
        return false;
    }
    if (itemId === 'shield' || itemId === 'ghost') {
        runner.equippedDefense = itemId;
        return true;
    }
    if (itemId === 'sword' || itemId === 'magic') {
        runner.equippedWeapon = {
            key: itemId,
            type: itemId === 'sword' ? 'melee' : 'ranged',
            name: itemId === 'sword' ? 'Espada (Melee)' : 'Magia (Arremessável)'
        };
        return true;
    }
    return false;
}
