export type Sex = 'male' | 'female' | 'unknown' | 'other' | 'aborted';

export type PhenotypeStatus = 'affected' | 'carrier' | 'unaffected' | 'unknown';

export type LifeStatus = 'alive' | 'deceased' | 'unknown';

/**
 * 双胞胎类型
 */
export type TwinType = 'dizygotic' | 'monozygotic' | 'unknown';

export interface Person {
  id: string;
  label: string;
  sex: Sex;
  status: PhenotypeStatus;
  /**
   * 代数（用于自动排版，0 表示最上面一代）
   */
  generation?: number;
  lifeStatus?: LifeStatus;
  /**
   * 是否为先证者
   */
  isProband?: boolean;
  genotype?: string;
  /**
   * 基因型在图中显示时的每行字符数，用于自动换行
   */
  genotypeDisplayLineChars?: number;
  notes?: string;
  /**
   * 备注是否展示在家系图中
   */
  showNotes?: boolean;
  position: {
    x: number;
    y: number;
  };
}

export type PartnershipType = 'marriage' | 'partnership' | 'consanguineous';

export interface TwinInfo {
  /**
   * 参与同一胎次的子代个体 ID（当前实现仅支持 2 个，但结构预留为数组）
   */
  childIds: string[];
  type: TwinType;
}

export interface Partnership {
  id: string;
  partnerIds: string[];
  childrenIds: string[];
  type: PartnershipType;
  /**
   * 父母关系下的双胞胎信息（可包含多个胎次）
   */
  twinInfos?: TwinInfo[];
  /**
   * 婚后不育标记（加在配偶连线中点下方的双横线符号）
   */
  isInfertile?: boolean;
}

export interface CaseData {
  id: string;
  title: string;
  description?: string;
  persons: Person[];
  relationships: Partnership[];
  createdAt: string;
  updatedAt: string;
}
