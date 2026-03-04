import { create } from 'zustand';
import { nanoid } from '../utils/nanoid';
import type {
  CaseData,
  Partnership,
  Person,
  PhenotypeStatus,
  Sex,
  LifeStatus,
  TwinInfo,
  TwinType,
} from '../types/pedigree';

interface PedigreeState {
  currentCase: CaseData;
  selectedPersonId: string | null;
  selectedIds: string[];
  history: CaseData[];
  addPerson: (payload?: {
    label?: string;
    sex?: Sex;
    status?: PhenotypeStatus;
  }) => void;
  selectPerson: (id: string | null) => void;
  updatePerson: (id: string, updates: Partial<Person>) => void;
   /**
   * 在两个个体之间创建配偶关系（按住 Shift 点击第二个个体触发）
   */
  addPartnership: (partnerAId: string, partnerBId: string) => void;
  /**
   * 基于当前选中个体所属的配偶关系，创建一个子代；
   * 若选中个体没有配偶，则自动创建一位配偶后再添加子代。
   */
  addChildForSelected: (sex: Sex) => void;
  /**
   * 为当前选中的个体创建一对父母并自动连线（若已存在父母则不重复创建）
   */
  addParentsForSelected: () => void;
  /**
   * 删除当前选中的个体及其所有后代，同时清理相关连接线
   */
  deleteSelectedWithDescendants: () => void;
  /**
   * 撤销上一步对家系图的修改
   */
  undo: () => void;
  /**
   * 为当前选中的一对兄弟姐妹设置/取消双胞胎类型
   */
  setTwinForSelectedSiblings: (twinType: TwinType | null) => void;
  /**
   * 为当前选中的一对配偶设置/取消婚后不育标记
   */
  setInfertileForSelectedPartners: (isInfertile: boolean) => void;
}

const SPOUSE_GAP = 200;

const ROMAN: string[] = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
];

function makeLabel(persons: Person[], generation: number): string {
  const gen = generation < 0 ? 0 : generation;
  const prefix = ROMAN[gen] ?? String(gen + 1);
  const countInGen =
    persons.filter((p) => (p.generation ?? 0) === gen).length + 1;
  return `${prefix}-${countInGen}`;
}

function sameTwinPair(a: TwinInfo, childIds: string[]): boolean {
  if (a.childIds.length !== childIds.length) return false;
  const sortedA = [...a.childIds].sort();
  const sortedB = [...childIds].sort();
  return sortedA.every((id, idx) => id === sortedB[idx]);
}

export const usePedigreeStore = create<PedigreeState>((set) => ({
  currentCase: {
    id: 'demo',
    title: '测序+分析新基因找寻因：13761757010微信同号',
    description: '测序+分析新基因找寻因：13761757010微信同号',
    persons: [],
    relationships: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  selectedPersonId: null,
  selectedIds: [],
  history: [],
  addPerson: (payload) =>
    set((state) => {
      const id = nanoid();
      const now = new Date().toISOString();
      const generation = 0;

      // 当创建第一个个体时，将其放在画布中央（与 Canvas viewBox 对应）
      const isFirstPerson = state.currentCase.persons.length === 0;
      const position = isFirstPerson
        ? { x: 600, y: 400 }
        : {
            x: 80 + state.currentCase.persons.length * 40,
            y: 80,
          };

      const person: Person = {
        id,
        label:
          payload?.label ??
          makeLabel(state.currentCase.persons, generation),
        sex: payload?.sex ?? 'unknown',
        status: payload?.status ?? 'unknown',
        lifeStatus: 'alive',
        isProband: false,
        showNotes: false,
        generation,
        position,
      };

      return {
        currentCase: {
          ...state.currentCase,
          persons: [...state.currentCase.persons, person],
          updatedAt: now,
        },
        selectedPersonId: id,
        selectedIds: [id],
        history: [...state.history, state.currentCase],
      };
    }),
  selectPerson: (id) =>
    set((state) => ({
      selectedPersonId: id,
      selectedIds: id ? [id] : [],
      history: [...state.history, state.currentCase],
    })),
  updatePerson: (id, updates) =>
    set((state) => {
      const now = new Date().toISOString();
      return {
        currentCase: {
          ...state.currentCase,
          persons: state.currentCase.persons.map((p) =>
            p.id === id ? { ...p, ...updates } : p,
          ),
          updatedAt: now,
        },
        selectedPersonId: state.selectedPersonId,
        selectedIds: state.selectedIds,
        history: [...state.history, state.currentCase],
      };
    }),
  addPartnership: (partnerAId, partnerBId) =>
    set((state) => {
      if (partnerAId === partnerBId) return state;
      const now = new Date().toISOString();

      const already = state.currentCase.relationships.find(
        (r) =>
          r.partnerIds.includes(partnerAId) &&
          r.partnerIds.includes(partnerBId),
      );
      // 已存在夫妻关系时，升级为近亲婚配（双线）
      if (already) {
        if (already.type === 'consanguineous') return state;
        return {
          currentCase: {
            ...state.currentCase,
            relationships: state.currentCase.relationships.map((r) =>
              r.id === already.id ? { ...r, type: 'consanguineous' } : r,
            ),
            updatedAt: now,
          },
          selectedPersonId: state.selectedPersonId,
          selectedIds: state.selectedIds,
          history: [...state.history, state.currentCase],
        };
      }

      const persons = state.currentCase.persons;
      const partnerA = persons.find((p) => p.id === partnerAId);
      const partnerB = persons.find((p) => p.id === partnerBId);

      const partnership: Partnership = {
        id: nanoid(),
        partnerIds: [partnerAId, partnerBId],
        childrenIds: [],
        type: 'marriage',
      };

      let updatedPersons = persons;

      if (partnerA && partnerB) {
        const avgX = (partnerA.position.x + partnerB.position.x) / 2;
        const avgY = (partnerA.position.y + partnerB.position.y) / 2;
        const halfGap = SPOUSE_GAP / 2;

        updatedPersons = persons.map((p) => {
          if (p.id === partnerAId) {
            return {
              ...p,
              position: {
                x: avgX - halfGap,
                y: avgY,
              },
            };
          }
          if (p.id === partnerBId) {
            return {
              ...p,
              position: {
                x: avgX + halfGap,
                y: avgY,
              },
            };
          }
          return p;
        });
      }

      return {
        currentCase: {
          ...state.currentCase,
          persons: updatedPersons,
          relationships: [...state.currentCase.relationships, partnership],
          updatedAt: now,
        },
        selectedPersonId: state.selectedPersonId,
        selectedIds: state.selectedIds,
        history: [...state.history, state.currentCase],
      };
    }),
  addChildForSelected: (childSex: Sex) =>
    set((state) => {
      const parentId = state.selectedPersonId;
      if (!parentId) return state;
      const now = new Date().toISOString();
      let persons = state.currentCase.persons;
      let relationships = state.currentCase.relationships;

      let partnership = relationships.find((r) => r.partnerIds.includes(parentId));

      // 如果当前个体没有配偶关系，则自动创建一个配偶和一个新的婚配关系
      if (!partnership) {
        const primaryParent = persons.find((p) => p.id === parentId);
        if (!primaryParent) return state;

        const partnerId = nanoid();
        let partnerSex: Sex = 'unknown';
        if (primaryParent.sex === 'male') partnerSex = 'female';
        else if (primaryParent.sex === 'female') partnerSex = 'male';

        const partnerGeneration = primaryParent.generation ?? 0;

        const partner: Person = {
          id: partnerId,
          label: makeLabel(persons, partnerGeneration),
          sex: partnerSex,
          status: 'unknown',
          lifeStatus: 'alive',
          isProband: false,
          generation: partnerGeneration,
          position: {
            x: primaryParent.position.x + SPOUSE_GAP,
            y: primaryParent.position.y,
          },
        };

        persons = [...persons, partner];

        partnership = {
          id: nanoid(),
          partnerIds: [parentId, partnerId],
          childrenIds: [],
          type: 'marriage',
        };

        relationships = [...relationships, partnership];
      }

      const parents = partnership.partnerIds
        .map((id) => persons.find((p) => p.id === id))
        .filter((p): p is Person => Boolean(p));
      if (parents.length === 0) return state;

      const parentGenerationCandidates = partnership.partnerIds
        .map((id) => persons.find((p) => p.id === id)?.generation ?? 0)
        .filter((g) => Number.isFinite(g));
      const parentGeneration =
        parentGenerationCandidates.length > 0
          ? Math.min(...parentGenerationCandidates)
          : 0;

      const childGeneration = parentGeneration + 1;

      const avgParentX =
        parents.reduce((sum, p) => sum + p.position.x, 0) / parents.length;
      const avgParentY =
        parents.reduce((sum, p) => sum + p.position.y, 0) / parents.length;

      const existingChildrenIds = partnership.childrenIds;
      const existingChildren = existingChildrenIds
        .map((id) => persons.find((p) => p.id === id))
        .filter((p): p is Person => Boolean(p));

      const verticalOffset = 120;
      const baseChildY =
        existingChildren[0]?.position.y ?? avgParentY + verticalOffset;

      const childId = nanoid();
      const child: Person = {
        id: childId,
        label: makeLabel(persons, childGeneration),
        sex: childSex,
        status: 'unknown',
        lifeStatus: 'alive',
        isProband: false,
        generation: childGeneration,
        position: {
          x: avgParentX,
          y: baseChildY,
        },
      };

      const allChildIds = [...existingChildrenIds, childId];

      const horizontalGap = 120;
      const totalWidth = (allChildIds.length - 1) * horizontalGap;
      const leftMostX = avgParentX - totalWidth / 2;

      const personsWithNew = [...persons, child];

      const laidOutPersons = personsWithNew.map((p) => {
        const index = allChildIds.indexOf(p.id);
        if (index === -1) return p;
        const x = leftMostX + index * horizontalGap;
        return {
          ...p,
          generation: childGeneration,
          position: {
            x,
            y: baseChildY,
          },
        };
      });

      return {
        currentCase: {
          ...state.currentCase,
          persons: laidOutPersons,
          relationships: relationships.map((r) =>
            r.id === partnership.id
              ? { ...r, childrenIds: allChildIds }
              : r,
          ),
          updatedAt: now,
        },
        selectedPersonId: childId,
        selectedIds: [childId],
        history: [...state.history, state.currentCase],
      };
    }),
  addParentsForSelected: () =>
    set((state) => {
      const childId = state.selectedPersonId;
      if (!childId) return state;

      const child = state.currentCase.persons.find((p) => p.id === childId);
      if (!child) return state;

      const alreadyHasParents = state.currentCase.relationships.some((r) =>
        r.childrenIds.includes(childId),
      );
      if (alreadyHasParents) return state;

      const now = new Date().toISOString();

      const parentGeneration = Math.max((child.generation ?? 1) - 1, 0);
      const childGeneration = parentGeneration + 1;

      const childX = child.position.x;
      const childY = child.position.y;
      const verticalOffset = 120;
      const parentsY = childY - verticalOffset;
      const halfGap = SPOUSE_GAP / 2;

      const fatherId = nanoid();
      const motherId = nanoid();

      const existingParents = state.currentCase.persons.filter(
        (p) => (p.generation ?? 0) === parentGeneration,
      );

      const fatherLabel = makeLabel(existingParents, parentGeneration);
      const motherLabel = makeLabel(
        [...existingParents, { ...child, generation: parentGeneration }],
        parentGeneration,
      );

      const father: Person = {
        id: fatherId,
        label: fatherLabel,
        sex: 'male',
        status: 'unknown',
        lifeStatus: 'alive',
        isProband: false,
        generation: parentGeneration,
        position: {
          x: childX - halfGap,
          y: parentsY,
        },
      };

      const mother: Person = {
        id: motherId,
        label: motherLabel,
        sex: 'female',
        status: 'unknown',
        lifeStatus: 'alive',
        isProband: false,
        generation: parentGeneration,
        position: {
          x: childX + halfGap,
          y: parentsY,
        },
      };

      const partnership: Partnership = {
        id: nanoid(),
        partnerIds: [fatherId, motherId],
        childrenIds: [childId],
        type: 'marriage',
      };

      const persons = state.currentCase.persons.map((p) =>
        p.id === childId
          ? {
              ...p,
              generation: childGeneration,
              position: {
                x: childX,
                y: childY,
              },
            }
          : p,
      );

      return {
        currentCase: {
          ...state.currentCase,
          persons: [...persons, father, mother],
          relationships: [...state.currentCase.relationships, partnership],
          updatedAt: now,
        },
        selectedPersonId: childId,
        selectedIds: [childId],
        history: [...state.history, state.currentCase],
      };
    }),
  deleteSelectedWithDescendants: () =>
    set((state) => {
      const rootId = state.selectedPersonId;
      if (!rootId) return state;

      const toDelete = new Set<string>();
      toDelete.add(rootId);

      const { relationships } = state.currentCase;

      const queue: string[] = [rootId];
      while (queue.length > 0) {
        const current = queue.shift() as string;
        relationships.forEach((rel) => {
          if (rel.partnerIds.includes(current)) {
            rel.childrenIds.forEach((childId) => {
              if (!toDelete.has(childId)) {
                toDelete.add(childId);
                queue.push(childId);
              }
            });
          }
        });
      }

      const now = new Date().toISOString();

      const persons = state.currentCase.persons.filter(
        (p) => !toDelete.has(p.id),
      );

      const filteredRelationships = relationships.filter(
        (rel) =>
          !rel.partnerIds.some((id) => toDelete.has(id)) &&
          !rel.childrenIds.some((id) => toDelete.has(id)),
      );

      return {
        currentCase: {
          ...state.currentCase,
          persons,
          relationships: filteredRelationships,
          updatedAt: now,
        },
        selectedPersonId: null,
        selectedIds: [],
        history: [...state.history, state.currentCase],
      };
    }),
  undo: () =>
    set((state) => {
      if (state.history.length === 0) return state;
      const prev = state.history[state.history.length - 1];
      const history = state.history.slice(0, -1);
      return {
        currentCase: prev,
        selectedPersonId: null,
        selectedIds: [],
        history,
      };
    }),
  setTwinForSelectedSiblings: (twinType) =>
    set((state) => {
      const [id1, id2, ...rest] = state.selectedIds;
      if (!id1 || !id2 || rest.length > 0) return state;

      const now = new Date().toISOString();
      const relationships = state.currentCase.relationships;

      const partnership = relationships.find(
        (r) => r.childrenIds.includes(id1) && r.childrenIds.includes(id2),
      );
      if (!partnership) return state;

      const pairIds = [id1, id2];

      const existingTwinInfos = partnership.twinInfos ?? [];
      const filteredTwinInfos = existingTwinInfos.filter(
        (info) => !sameTwinPair(info, pairIds),
      );

      const nextTwinInfos =
        twinType === null
          ? filteredTwinInfos
          : [
              ...filteredTwinInfos,
              {
                childIds: pairIds,
                type: twinType,
              },
            ];

      const updatedRelationships = relationships.map((r) =>
        r.id === partnership.id
          ? {
              ...r,
              twinInfos: nextTwinInfos.length > 0 ? nextTwinInfos : undefined,
            }
          : r,
      );

      return {
        currentCase: {
          ...state.currentCase,
          relationships: updatedRelationships,
          updatedAt: now,
        },
        selectedPersonId: state.selectedPersonId,
        selectedIds: state.selectedIds,
        history: [...state.history, state.currentCase],
      };
    }),
  setInfertileForSelectedPartners: (isInfertile) =>
    set((state) => {
      const [id1, id2, ...rest] = state.selectedIds;
      if (!id1 || !id2 || rest.length > 0) return state;

      const now = new Date().toISOString();
      const relationships = state.currentCase.relationships;

      const partnership = relationships.find(
        (r) => r.partnerIds.includes(id1) && r.partnerIds.includes(id2),
      );
      if (!partnership) return state;

      const updatedRelationships = relationships.map((r) =>
        r.id === partnership.id
          ? {
              ...r,
              isInfertile: isInfertile ? true : undefined,
            }
          : r,
      );

      return {
        currentCase: {
          ...state.currentCase,
          relationships: updatedRelationships,
          updatedAt: now,
        },
        selectedPersonId: state.selectedPersonId,
        selectedIds: state.selectedIds,
        history: [...state.history, state.currentCase],
      };
    }),
}));
