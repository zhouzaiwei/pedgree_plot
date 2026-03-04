import { usePedigreeStore } from '../store/usePedigreeStore';
import type {
  LifeStatus,
  PhenotypeStatus,
  Sex,
  TwinType,
} from '../types/pedigree';

const sexOptions: { value: Sex; label: string }[] = [
  { value: 'male', label: '男性' },
  { value: 'female', label: '女性' },
  { value: 'unknown', label: '未知' },
  { value: 'other', label: '其他' },
  { value: 'aborted', label: '流产胎儿' },
];

const statusOptions: { value: PhenotypeStatus; label: string }[] = [
  { value: 'unaffected', label: '未受累' },
  { value: 'affected', label: '受累' },
  { value: 'carrier', label: '携带者' },
  { value: 'unknown', label: '未知' },
];

const lifeStatusOptions: { value: LifeStatus; label: string }[] = [
  { value: 'alive', label: '健在' },
  { value: 'deceased', label: '去世' },
  { value: 'unknown', label: '不详' },
];

export const SidePanel: React.FC = () => {
  const currentCase = usePedigreeStore((s) => s.currentCase);
  const selectedPersonId = usePedigreeStore((s) => s.selectedPersonId);
  const selectedIds = usePedigreeStore((s) => s.selectedIds);
  const updatePerson = usePedigreeStore((s) => s.updatePerson);
  const selectPerson = usePedigreeStore((s) => s.selectPerson);
  const setTwinForSelectedSiblings = usePedigreeStore(
    (s) => s.setTwinForSelectedSiblings,
  );
  const setInfertileForSelectedPartners = usePedigreeStore(
    (s) => s.setInfertileForSelectedPartners,
  );

  const person = currentCase.persons.find((p) => p.id === selectedPersonId);

  // 判断当前是否选中了两个兄弟姐妹
  let twinTypeForSelection: TwinType | null = null;
  let hasSelectedPartnerPair = false;
  let selectedPartnerInfertile = false;
  if (selectedIds.length === 2) {
    const [id1, id2] = selectedIds;
    const rel = currentCase.relationships.find(
      (r) => r.childrenIds.includes(id1) && r.childrenIds.includes(id2),
    );
    if (rel && rel.twinInfos && rel.twinInfos.length > 0) {
      const found = rel.twinInfos.find((info) => {
        const sorted = [...info.childIds].sort();
        const pair = [id1, id2].sort();
        return sorted.length === 2 && sorted[0] === pair[0] && sorted[1] === pair[1];
      });
      if (found) {
        twinTypeForSelection = found.type;
      }
    }

    const partnerRel = currentCase.relationships.find(
      (r) => r.partnerIds.includes(id1) && r.partnerIds.includes(id2),
    );
    if (partnerRel) {
      hasSelectedPartnerPair = true;
      selectedPartnerInfertile = Boolean(partnerRel.isInfertile);
    }
  }

  if (!person) {
    return (
      <aside className="side-panel">
        <h2>属性</h2>
        <p className="side-panel-empty">点击画布中的个体以编辑其属性。</p>
      </aside>
    );
  }

  return (
    <aside className="side-panel">
      <div className="side-panel-header">
        <h2>个体属性</h2>
        <button
          type="button"
          className="side-panel-close"
          onClick={() => selectPerson(null)}
        >
          ×
        </button>
      </div>

      {hasSelectedPartnerPair && (
        <div className="field">
          <label>婚后不育（当前选中一对配偶）</label>
          <label>
            <input
              type="checkbox"
              checked={selectedPartnerInfertile}
              onChange={(e) =>
                setInfertileForSelectedPartners(e.target.checked)
              }
            />
            {' '}
            标记为婚后不育
          </label>
        </div>
      )}

      <div className="field">
        <label htmlFor="label">标注/编号</label>
        <input
          id="label"
          type="text"
          value={person.label}
          onChange={(e) => updatePerson(person.id, { label: e.target.value })}
        />
      </div>

      {selectedIds.length === 2 && (
        <div className="field">
          <label>双胞胎类型（当前选中两名兄弟姐妹）</label>
          <div className="field-row">
            <label>
              <input
                type="radio"
                name="twinType"
                checked={twinTypeForSelection === null}
                onChange={() => setTwinForSelectedSiblings(null)}
              />
              {' '}
              无
            </label>
          </div>
          <div className="field-row">
            <label>
              <input
                type="radio"
                name="twinType"
                checked={twinTypeForSelection === 'dizygotic'}
                onChange={() => setTwinForSelectedSiblings('dizygotic')}
              />
              {' '}
              异卵双胞胎
            </label>
          </div>
          <div className="field-row">
            <label>
              <input
                type="radio"
                name="twinType"
                checked={twinTypeForSelection === 'monozygotic'}
                onChange={() => setTwinForSelectedSiblings('monozygotic')}
              />
              {' '}
              同卵双胞胎
            </label>
          </div>
          <div className="field-row">
            <label>
              <input
                type="radio"
                name="twinType"
                checked={twinTypeForSelection === 'unknown'}
                onChange={() => setTwinForSelectedSiblings('unknown')}
              />
              {' '}
              未知是否同卵
            </label>
          </div>
        </div>
      )}

      <div className="field">
        <label htmlFor="sex">性别</label>
        <select
          id="sex"
          value={person.sex}
          onChange={(e) =>
            updatePerson(person.id, { sex: e.target.value as Sex })
          }
        >
          {sexOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="status">表型状态</label>
        <select
          id="status"
          value={person.status}
          onChange={(e) =>
            updatePerson(person.id, {
              status: e.target.value as PhenotypeStatus,
            })
          }
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="lifeStatus">生存状态</label>
        <select
          id="lifeStatus"
          value={person.lifeStatus ?? 'alive'}
          onChange={(e) =>
            updatePerson(person.id, {
              lifeStatus: e.target.value as LifeStatus,
            })
          }
        >
          {lifeStatusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="genotype">基因型/检测结果</label>
        <input
          id="genotype"
          type="text"
          placeholder="例如：BRCA1+/−，HbS/HbA..."
          value={person.genotype ?? ''}
          onChange={(e) =>
            updatePerson(person.id, { genotype: e.target.value || undefined })
          }
        />
      </div>
      <div className="field">
        <label htmlFor="genotypeDisplayLineChars">
          基因型每行字符数（可拖动滑块）
        </label>
        <div className="field-row">
          <input
            id="genotypeDisplayLineChars"
            type="range"
            min={4}
            max={40}
            value={person.genotypeDisplayLineChars ?? 12}
            onChange={(e) =>
              updatePerson(person.id, {
                genotypeDisplayLineChars: Number(e.target.value),
              })
            }
          />
          <span className="field-value">
            {person.genotypeDisplayLineChars ?? 12}
          </span>
        </div>
      </div>

      <div className="field">
        <label htmlFor="isProband">
          <input
            id="isProband"
            type="checkbox"
            checked={Boolean(person.isProband)}
            onChange={(e) =>
              updatePerson(person.id, { isProband: e.target.checked })
            }
          />
          {' '}
          先证者
        </label>
      </div>

      <div className="field">
        <label htmlFor="notes">备注</label>
        <textarea
          id="notes"
          rows={4}
          value={person.notes ?? ''}
          onChange={(e) =>
            updatePerson(person.id, { notes: e.target.value || undefined })
          }
        />
      </div>

      <div className="field">
        <label htmlFor="showNotes">
          <input
            id="showNotes"
            type="checkbox"
            checked={Boolean(person.showNotes)}
            onChange={(e) =>
              updatePerson(person.id, { showNotes: e.target.checked })
            }
          />
          {' '}
          在家系图中显示备注
        </label>
      </div>
    </aside>
  );
};

