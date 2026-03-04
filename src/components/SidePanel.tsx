import { usePedigreeStore } from '../store/usePedigreeStore';
import type { LifeStatus, PhenotypeStatus, Sex } from '../types/pedigree';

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
  const updatePerson = usePedigreeStore((s) => s.updatePerson);
  const selectPerson = usePedigreeStore((s) => s.selectPerson);

  const person = currentCase.persons.find((p) => p.id === selectedPersonId);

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

      <div className="field">
        <label htmlFor="label">标注/编号</label>
        <input
          id="label"
          type="text"
          value={person.label}
          onChange={(e) => updatePerson(person.id, { label: e.target.value })}
        />
      </div>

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

