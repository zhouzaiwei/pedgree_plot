import { usePedigreeStore } from '../store/usePedigreeStore';

function downloadJson(filename: string, data: unknown) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const TopBar: React.FC = () => {
  const currentCase = usePedigreeStore((s) => s.currentCase);
  const addPerson = usePedigreeStore((s) => s.addPerson);
  const selectedPersonId = usePedigreeStore((s) => s.selectedPersonId);
  const addChildForSelected = usePedigreeStore((s) => s.addChildForSelected);
  const addParentsForSelected = usePedigreeStore((s) => s.addParentsForSelected);
  const deleteSelectedWithDescendants = usePedigreeStore(
    (s) => s.deleteSelectedWithDescendants,
  );
  const undo = usePedigreeStore((s) => s.undo);
  const canUndo = usePedigreeStore((s) => s.history.length > 0);

  const handleExportJson = () => {
    downloadJson(`${currentCase.title || 'pedigree'}.json`, currentCase);
  };

  const handleImportJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (!text || typeof text !== 'string') return;
        const parsed = JSON.parse(text);
        // 简单地直接替换当前 case
        // 这里为了简化，没有做严格校验
        usePedigreeStore.setState({
          currentCase: parsed,
          selectedPersonId: null,
        });
      } catch (error) {
        // eslint-disable-next-line no-alert
        alert('导入失败：JSON 格式不正确');
        console.error(error);
      }
    };
    reader.readAsText(file);
    // 清理 input 的值，方便再次选择同一个文件
    event.target.value = '';
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="logo">遗传家系图编辑器</span>
        <span className="case-title">{currentCase.title}</span>
      </div>
      <div className="topbar-actions">
        <button type="button" onClick={() => addPerson({ sex: 'male' })}>
          添加男性
        </button>
        <button type="button" onClick={() => addPerson({ sex: 'female' })}>
          添加女性
        </button>
        <button
          type="button"
          onClick={() => addChildForSelected('male')}
          disabled={!selectedPersonId}
          title="先选中一个父母个体，然后点击此按钮创建男性子代"
        >
          为选中个体添加男性子代
        </button>
        <button
          type="button"
          onClick={() => addChildForSelected('female')}
          disabled={!selectedPersonId}
          title="先选中一个父母个体，然后点击此按钮创建女性子代"
        >
          为选中个体添加女性子代
        </button>
        <button
          type="button"
          onClick={addParentsForSelected}
          disabled={!selectedPersonId}
          title="为选中个体创建一对父母并自动连线（若已存在父母则不会重复创建）"
        >
          为选中个体添加父母
        </button>
        <button
          type="button"
          onClick={() => {
            if (!selectedPersonId) return;
            // eslint-disable-next-line no-alert
            const ok = window.confirm(
              '确定删除选中个体及其所有子代吗？此操作不可撤销！',
            );
            if (ok) {
              deleteSelectedWithDescendants();
            }
          }}
          disabled={!selectedPersonId}
          title="删除选中个体及其所有后代，并移除相关连接线"
        >
          删除选中个体及子代
        </button>
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          title="撤销上一步操作"
        >
          撤销
        </button>
        <button type="button" onClick={handleExportJson}>
          导出 JSON
        </button>
        <label className="import-button">
          导入 JSON
          <input type="file" accept="application/json" onChange={handleImportJson} hidden />
        </label>
      </div>
    </header>
  );
};

