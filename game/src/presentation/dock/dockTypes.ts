import type {Component} from 'vue';
import type {ActiveToolType, CatapultAmmoType} from '@/domain/game/types';
import type {AmmoPreviewId} from '@/infrastructure/three/figurinePreviewRenderer';

export type DockGroupId =
  | 'units'
  | 'siege'
  | 'economy'
  | 'defense'
  | 'extra'
  | 'demolish';

export interface StatChip {
  key: string;
  title: string;
  icon: Component;
  value: string;
  tone?: 'default' | 'emerald' | 'rose' | 'gold';
}

export interface ToolBadgeMeta {
  title: string;
  shortTitle: string;
  costLabel: string;
  priceTone: 'gold' | 'emerald';
  affordable: boolean;
  description: string;
  stats: StatChip[];
}

export interface ToolVariantOption {
  tool: Exclude<ActiveToolType, null>;
  shortTitle: string;
  costLabel: string;
  affordable: boolean;
  isActive: boolean;
}

export interface GroupButtonView {
  id: DockGroupId;
  groupLabel: string;
  shortcutHint: string;
  currentTool: Exclude<ActiveToolType, null>;
  index: number;
  total: number;
  isActive: boolean;
  meta: ToolBadgeMeta;
  variants: ToolVariantOption[];
}

export interface AmmoOptionView {
  type: CatapultAmmoType;
  previewTool: AmmoPreviewId;
  label: string;
  shortLabel: string;
  cost: number;
  affordable: boolean;
  active: boolean;
  maxRange: number;
  blastRadius: number;
  durationTurns: number;
  damage: number;
  boosted: boolean;
}
