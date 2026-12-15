<script setup lang="ts">
import {
  CAPITAL_REBUILD_COST,
  CATAPULT_AMMO_META,
  CATAPULT_REGENERATOR_DAMAGE_BONUS,
  DEMOLISH_REFUND_RATE,
  ENTITY_META,
  FARM_INCOME,
  FLARE_COST,
  FLARE_DURATION_TURNS,
  FLARE_RADIUS,
  HEAVY_CATAPULT_RANGE,
  REGENERATOR_COST,
  REGENERATOR_DURATION_TURNS,
  REGENERATOR_FARM_BONUS,
  REGENERATOR_RADIUS,
  REGENERATOR_STRENGTH_BONUS,
  REGENERATOR_UPKEEP,
  TRADING_POST_BASE_INCOME,
  TRADING_POST_FARM_SYNERGY,
  TREE_CHOP_BONUS,
} from '@/domain/game/rules';
import {CatapultAmmoType, EntityType} from '@/domain/game/types';
import {useGameStore} from '@/application/stores/useGameStore';
import ModalDialog from '@/components/ui/dialog/ModalDialog.vue';
import {Button} from '@/components/ui/button';

const store = useGameStore();

const stoneMeta = CATAPULT_AMMO_META[CatapultAmmoType.STONE];
const arrowsMeta = CATAPULT_AMMO_META[CatapultAmmoType.ARROWS];
const fireMeta = CATAPULT_AMMO_META[CatapultAmmoType.FIRE];
const demolishPercent = Math.round(DEMOLISH_REFUND_RATE * 100);

const UNIT_ROWS: readonly EntityType[] = [
  EntityType.PEASANT,
  EntityType.SPEARMAN,
  EntityType.BARON,
  EntityType.KNIGHT,
  EntityType.CATAPULT,
  EntityType.HEAVY_CATAPULT,
];

const BUILDING_ROWS: readonly EntityType[] = [
  EntityType.FARM,
  EntityType.TRADING_POST,
  EntityType.TOWER,
  EntityType.STRONG_TOWER,
  EntityType.BEACON,
];
</script>

<template>
  <ModalDialog
    :open="store.showRulesDialog"
    title="Правила Fisle"
    description="Бой, экономика, осада, разведка и дипломатия."
    content-class="w-[min(94vw,660px)] max-h-[86vh] overflow-y-auto"
    @update:open="(val) => (store.showRulesDialog = val)"
  >
    <div class="space-y-4 text-sm text-muted-foreground">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
        <div class="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
          <div class="font-semibold text-foreground">Бой и территории</div>
          <p>
            Для захвата вражеского гекса сила юнита должна быть
            <span class="text-foreground font-medium">строго больше</span>
            защиты клетки (равных пробивает только Рыцарь). Каждая единица
            прикрывает себя и 6 соседей. Разделение провинции отрезает часть
            земель от казны — без денег войска гибнут.
          </p>
        </div>

        <div class="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
          <div class="font-semibold text-foreground">
            Экономика и снос ({{ demolishPercent }}%)
          </div>
          <p>
            Пустой гекс даёт +1, лес блокирует доход (вырубка +{{ TREE_CHOP_BONUS }}).
            Ферма приносит +{{ FARM_INCOME }}, Торговый посад (3 гекса поверх фермы) —
            +{{ TRADING_POST_BASE_INCOME }} и +{{ TRADING_POST_FARM_SYNERGY }} за каждую
            соседнюю ферму. Лишние постройки и орудия можно снести (X) с возвратом
            {{ demolishPercent }}%.
          </p>
        </div>

        <div class="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
          <div class="font-semibold text-foreground">Осада: Катапульта и Требушет</div>
          <p>
            Без лимита выстрелов за ход (оплата золотом за каждый залп): Камень
            ({{ stoneMeta.cost }} з., до {{ HEAVY_CATAPULT_RANGE }} г., пробивает
            постройки, цитадели и разрушает вражескую столицу со списанием до
            {{ CAPITAL_REBUILD_COST }} з. на перенос новой столицы), Стрелы
            ({{ arrowsMeta.cost }} з., радиус {{ arrowsMeta.blastRadius }}, бьют
            только по юнитам — включая свои) и Огонь требушета ({{ fireMeta.cost }}
            з., радиус {{ fireMeta.blastRadius }}, {{ fireMeta.durationTurns }}
            хода — жжёт все юниты, катапульты и незащищённые фермы/маяки, не
            трогая столицу, посад, башни и защищённые здания).
          </p>
        </div>

        <div class="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
          <div class="font-semibold text-foreground">Разведка, Регенератор и дипломатия</div>
          <p>
            Маяк (B) даёт постоянный обзор 5 гексов, «Свет» (F, {{ FLARE_COST }} з.) —
            вспышку радиусом {{ FLARE_RADIUS }} на {{ FLARE_DURATION_TURNS }} хода.
            Регенератор (R, {{ REGENERATOR_COST }} з., −{{ REGENERATOR_UPKEEP }}/ход на
            {{ REGENERATOR_DURATION_TURNS }} хода, радиус {{ REGENERATOR_RADIUS }})
            усиливает фермы (+{{ REGENERATOR_FARM_BONUS }}), пехоту
            (+{{ REGENERATOR_STRENGTH_BONUS }}) и осаду
            (+{{ CATAPULT_REGENERATOR_DAMAGE_BONUS }}). Для атак в дипломатии объявите войну.
          </p>
        </div>
      </div>

      <div class="space-y-2.5">
        <div class="overflow-hidden rounded-lg border border-border">
          <table class="w-full text-left text-xs">
            <thead class="bg-secondary/60 text-muted-foreground">
              <tr>
                <th class="px-3 py-2 font-medium">Войска и осада</th>
                <th class="px-3 py-2 font-medium text-right">Сила</th>
                <th class="px-3 py-2 font-medium text-right">Защита</th>
                <th class="px-3 py-2 font-medium text-right">Цена</th>
                <th class="px-3 py-2 font-medium text-right">Содержание</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border font-mono tabular-nums">
              <tr v-for="u in UNIT_ROWS" :key="u" class="text-foreground">
                <td class="px-3 py-1.5 font-sans font-medium">
                  {{ ENTITY_META[u].label }}
                </td>
                <td class="px-3 py-1.5 text-right">{{ ENTITY_META[u].strength }}</td>
                <td class="px-3 py-1.5 text-right">{{ ENTITY_META[u].defense }}</td>
                <td class="px-3 py-1.5 text-right text-amber-300">
                  {{ ENTITY_META[u].cost }}
                  <span v-if="ENTITY_META[u].costStep > 0" class="text-muted-foreground">
                    (+{{ ENTITY_META[u].costStep }})
                  </span>
                </td>
                <td class="px-3 py-1.5 text-right text-rose-400">
                  −{{ ENTITY_META[u].upkeep }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="overflow-hidden rounded-lg border border-border">
          <table class="w-full text-left text-xs">
            <thead class="bg-secondary/60 text-muted-foreground">
              <tr>
                <th class="px-3 py-2 font-medium">Постройки</th>
                <th class="px-3 py-2 font-medium text-right">Эффект</th>
                <th class="px-3 py-2 font-medium text-right">Цена</th>
                <th class="px-3 py-2 font-medium text-right">Содержание</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border font-mono tabular-nums">
              <tr v-for="b in BUILDING_ROWS" :key="b" class="text-foreground">
                <td class="px-3 py-1.5 font-sans font-medium">
                  {{ ENTITY_META[b].label }}
                </td>
                <td class="px-3 py-1.5 text-right font-sans text-muted-foreground">
                  <template v-if="b === EntityType.FARM">
                    +{{ FARM_INCOME }} золота/ход
                  </template>
                  <template v-else-if="b === EntityType.TRADING_POST">
                    +{{ TRADING_POST_BASE_INCOME }} (+{{ TRADING_POST_FARM_SYNERGY }}/ферма)
                  </template>
                  <template v-else-if="b === EntityType.BEACON">
                    Обзор {{ ENTITY_META[b].visionRadius }} гексов
                  </template>
                  <template v-else>
                    Защита {{ ENTITY_META[b].defense }}
                  </template>
                </td>
                <td class="px-3 py-1.5 text-right text-amber-300">
                  {{ ENTITY_META[b].cost }}
                  <span v-if="ENTITY_META[b].costStep > 0" class="text-muted-foreground">
                    (+{{ ENTITY_META[b].costStep }})
                  </span>
                </td>
                <td
                  class="px-3 py-1.5 text-right"
                  :class="ENTITY_META[b].upkeep > 0 ? 'text-rose-400' : 'text-muted-foreground'"
                >
                  {{ ENTITY_META[b].upkeep > 0 ? `−${ENTITY_META[b].upkeep}` : '0' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="flex justify-end pt-1">
        <Button class="cursor-pointer" @click="store.showRulesDialog = false">
          Понятно
        </Button>
      </div>
    </div>
  </ModalDialog>
</template>
