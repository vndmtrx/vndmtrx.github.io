// Copyright (c) 2014 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Based on the original Chromium T-Rex Runner (extracted by @liuwayong).
// Modified and extended version (c) 2026 vndmtrx — all modifications
// (combat system, HUD, power-ups, Web Audio SFX, localStorage) by vndmtrx.

/** Chaves de persistência no localStorage para recorde e inventário. */
export const STORAGE_KEYS = {
    HIGH_SCORE: 'dino404_high_score',
    INVENTORY: 'dino404_inventory'
};

/** Itens exibidos no HUD do canto superior esquerdo (ordem fixa). */
export const HUD_ITEMS = [
    { id: 'shield', label: 'Q', name: 'Escudo', type: 'defense' },
    { id: 'ghost', label: 'W', name: 'Fantasma', type: 'defense' },
    { id: 'sword', label: 'E', name: 'Espada', type: 'attack' },
    { id: 'magic', label: 'R', name: 'Magia', type: 'attack' }
];

/** Pool de recompensas e alturas possíveis para power-ups coletáveis no ar. */
export const GIFT_POOL = ['shield', 'ghost', 'sword', 'magic'];
export const GIFT_HEIGHTS = [68, 86, 102];

/** Durações e cooldowns (ms) dos itens de defesa e ataque. */
export const COMBAT_TIMINGS = {
    SHIELD_DURATION: 2000,
    SHIELD_COOLDOWN: 3000,
    GHOST_DURATION: 1000,
    GHOST_COOLDOWN: 2000,
    SWORD_DURATION: 180,
    SWORD_COOLDOWN: 400,
    MAGIC_COOLDOWN: 800
};
