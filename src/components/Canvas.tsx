import type React from 'react';
import { useRef, useState } from 'react';
import { usePedigreeStore } from '../store/usePedigreeStore';
import type { Person, TwinInfo } from '../types/pedigree';

interface PersonNodeProps {
  person: Person;
  selected: boolean;
  onSelect: (event: React.MouseEvent<SVGGElement, MouseEvent>) => void;
  onMouseDownNode: (event: React.MouseEvent<SVGGElement, MouseEvent>) => void;
}

const PersonNode: React.FC<PersonNodeProps> = ({
  person,
  selected,
  onSelect,
  onMouseDownNode,
}) => {
  const isMale = person.sex === 'male';
  const isFemale = person.sex === 'female';
  const isAborted = person.sex === 'aborted';
  const isUnknown = person.sex === 'unknown' || person.sex === 'other';
  const affected = person.status === 'affected';
  const isCarrier = person.status === 'carrier';
  const isDeceased = person.lifeStatus === 'deceased';
  const isProband = !!person.isProband;
  const charsPerLine = person.genotypeDisplayLineChars ?? 12;
  const genotypeLines: string[] = [];
  if (person.genotype) {
    for (let i = 0; i < person.genotype.length; i += charsPerLine) {
      genotypeLines.push(person.genotype.slice(i, i + charsPerLine));
    }
  }
  const notesLines: string[] = [];
  if (person.notes) {
    for (let i = 0; i < person.notes.length; i += 6) {
      notesLines.push(person.notes.slice(i, i + 6));
    }
  }

  return (
    <g
      transform={`translate(${person.position.x}, ${person.position.y})`}
      onMouseDown={(event) => {
        event.stopPropagation();
        onMouseDownNode(event);
      }}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(event);
      }}
      style={{ cursor: 'pointer' }}
    >
      {isMale && (
        <rect
          x={-20}
          y={-20}
          width={40}
          height={40}
          fill={affected ? '#000000' : '#fff'}
          stroke={selected ? '#ff7043' : '#333'}
          strokeWidth={selected ? 3 : 2}
          rx={2}
        />
      )}
      {isFemale && (
        <circle
          cx={0}
          cy={0}
          r={20}
          fill={affected ? '#000000' : '#fff'}
          stroke={selected ? '#ff7043' : '#333'}
          strokeWidth={selected ? 3 : 2}
        />
      )}
      {isAborted && (
        <polygon
          points="0,-24 -20,18 20,18"
          fill={affected ? '#000000' : '#fff'}
          stroke={selected ? '#ff7043' : '#333'}
          strokeWidth={selected ? 3 : 2}
        />
      )}
      {isUnknown && (
        <polygon
          points="0,-20 20,0 0,20 -20,0"
          fill={affected ? '#000000' : '#fff'}
          stroke={selected ? '#ff7043' : '#333'}
          strokeWidth={selected ? 3 : 2}
        />
      )}

      {isCarrier && (
        <circle cx={0} cy={0} r={5} fill="#000000" />
      )}

      {isDeceased && (
        <line
          x1={-24}
          y1={24}
          x2={24}
          y2={-24}
          stroke="#000"
          strokeWidth={2}
        />
      )}

      {isProband && (
        <g>
          <polygon
            points="-36,28 -28,36 -44,52 -52,44"
            fill="#000000"
          />
          <polygon
            points="-24,24 -24,40 -40,24"
            fill="#000000"
          />
        </g>
      )}

      {/* 标注/编号：图标右上方，大小与生成逻辑不变 */}
      <text x={22} y={-22} textAnchor="start" fontSize={12} fill="#333">
        {person.label}
      </text>

      {/* 基因型/检测结果：图标正下方；先证者时右移避免与先证者箭头重叠 */}
      {genotypeLines.length > 0 && (
        <text
          x={isProband ? 36 : 0}
          y={32}
          textAnchor="middle"
          fontSize={11}
          fill="#555"
        >
          {genotypeLines.map((line, idx) => (
            // eslint-disable-next-line react/no-array-index-key
            <tspan key={idx} x={isProband ? 36 : 0} dy={idx === 0 ? 0 : 14}>
              {line}
            </tspan>
          ))}
        </text>
      )}

      {person.showNotes && notesLines.length > 0 && (
        <text
          x={isProband ? 36 : 0}
          y={32 + genotypeLines.length * 14}
          textAnchor="middle"
          fontSize={11}
          fill="#555"
        >
          {notesLines.map((line, idx) => (
            // eslint-disable-next-line react/no-array-index-key
            <tspan key={idx} x={isProband ? 36 : 0} dy={idx === 0 ? 0 : 14}>
              {line}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
};

type DragItem = {
  id: string;
  offsetX: number;
  offsetY: number;
};

type DragState = {
  items: DragItem[];
};

export const Canvas: React.FC = () => {
  const persons = usePedigreeStore((s) => s.currentCase.persons);
  const relationships = usePedigreeStore((s) => s.currentCase.relationships);
  const selectedPersonId = usePedigreeStore((s) => s.selectedPersonId);
  const selectedIds = usePedigreeStore((s) => s.selectedIds);
  const selectPerson = usePedigreeStore((s) => s.selectPerson);
  const addPartnership = usePedigreeStore((s) => s.addPartnership);
  const updatePerson = usePedigreeStore((s) => s.updatePerson);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const suppressBackgroundClickRef = useRef(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [marquee, setMarquee] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const personMap = new Map<string, Person>();
  persons.forEach((p) => {
    personMap.set(p.id, p);
  });

  const clientToSvgPoint = (
    event: React.MouseEvent<SVGElement, MouseEvent>,
  ) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const viewBox = svg.viewBox.baseVal;
    const scaleX = viewBox.width / rect.width;
    const scaleY = viewBox.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX + viewBox.x;
    const y = (event.clientY - rect.top) * scaleY + viewBox.y;
    return { x, y };
  };

  const handlePersonClick =
    (person: Person) => (event: React.MouseEvent<SVGGElement, MouseEvent>) => {
      if (event.shiftKey && selectedPersonId && selectedPersonId !== person.id) {
        addPartnership(selectedPersonId, person.id);
      } else {
        selectPerson(person.id);
      }
    };

  const handlePersonMouseDown =
    (person: Person) => (event: React.MouseEvent<SVGGElement, MouseEvent>) => {
      if (event.button !== 0) return;
      const { x, y } = clientToSvgPoint(event);

      if (selectedIds.length >= 2 && selectedIds.includes(person.id)) {
        const groupIds = new Set<string>(selectedIds);
        const queue: string[] = [...selectedIds];

        while (queue.length > 0) {
          const current = queue.shift() as string;
          relationships.forEach((rel) => {
            if (
              rel.partnerIds.includes(current) ||
              rel.childrenIds.includes(current)
            ) {
              rel.partnerIds.forEach((id) => {
                if (!groupIds.has(id)) {
                  groupIds.add(id);
                  queue.push(id);
                }
              });
              rel.childrenIds.forEach((id) => {
                if (!groupIds.has(id)) {
                  groupIds.add(id);
                  queue.push(id);
                }
              });
            }
          });
        }

        const items: DragItem[] = [];
        groupIds.forEach((id) => {
          const p = personMap.get(id);
          if (!p) return;
          items.push({
            id,
            offsetX: x - p.position.x,
            offsetY: y - p.position.y,
          });
        });

        if (items.length === 0) return;
        setDragState({ items });
      } else {
        setDragState({
          items: [
            {
              id: person.id,
              offsetX: x - person.position.x,
              offsetY: y - person.position.y,
            },
          ],
        });
      }
    };
  const handleBackgroundClick = () => {
    if (suppressBackgroundClickRef.current) {
      suppressBackgroundClickRef.current = false;
      return;
    }
    usePedigreeStore.setState({
      selectedPersonId: null,
      selectedIds: [],
    });
  };

  const handleBackgroundMouseDown = (
    event: React.MouseEvent<SVGSVGElement, MouseEvent>,
  ) => {
    if (event.button !== 0) return;
    const { x, y } = clientToSvgPoint(event);
    setMarquee({ x1: x, y1: y, x2: x, y2: y });
    usePedigreeStore.setState({
      selectedPersonId: null,
      selectedIds: [],
    });
  };

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    const { x, y } = clientToSvgPoint(event);

    if (dragState) {
      dragState.items.forEach((item) => {
        const newX = x - item.offsetX;
        const newY = y - item.offsetY;
        updatePerson(item.id, {
          position: { x: newX, y: newY },
        });

        // 如果当前是单个拖动的配偶之一，则保持夫妻双方在同一水平线上（同步 y 坐标）
        if (dragState.items.length === 1) {
          relationships.forEach((rel) => {
            if (rel.partnerIds.includes(item.id)) {
              rel.partnerIds.forEach((partnerId) => {
                if (partnerId === item.id) return;
                const partner = personMap.get(partnerId);
                if (!partner) return;
                if (partner.position.y !== newY) {
                  updatePerson(partnerId, {
                    position: { x: partner.position.x, y: newY },
                  });
                }
              });
            }
          });
        }
      });
    } else if (marquee) {
      setMarquee({
        ...marquee,
        x2: x,
        y2: y,
      });
    }
  };

  const stopDragging = () => {
    if (dragState) {
      setDragState(null);
    }
  };

  const handleMouseUp = (event: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    stopDragging();
    if (marquee) {
      const { x1, y1, x2, y2 } = marquee;
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2);
      const top = Math.min(y1, y2);
      const bottom = Math.max(y1, y2);

      const selected: string[] = [];
      const halfSize = 24;
      persons.forEach((p) => {
        const px = p.position.x;
        const py = p.position.y;
        const nodeLeft = px - halfSize;
        const nodeRight = px + halfSize;
        const nodeTop = py - halfSize;
        const nodeBottom = py + halfSize;
        const intersects =
          !(nodeRight < left || nodeLeft > right || nodeBottom < top || nodeTop > bottom);
        if (intersects) {
          selected.push(p.id);
        }
      });

      usePedigreeStore.setState({
        selectedPersonId: selected[0] ?? null,
        selectedIds: selected,
      });
      suppressBackgroundClickRef.current = true;
      setMarquee(null);
    }
  };

  const handleExportSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const gridRect = clone.querySelector('rect[fill="url(#smallGrid)"]');
    if (gridRect) {
      gridRect.setAttribute('fill', '#ffffff');
    }
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(clone);
    if (!source.match(/^<svg[^>]+xmlns="http:\/\/www.w3.org\/2000\/svg"/)) {
      source = source.replace(
        /^<svg/,
        '<svg xmlns="http://www.w3.org/2000/svg"',
      );
    }
    if (!source.startsWith('<?xml')) {
      source = `<?xml version="1.0" standalone="no"?>\n${source}`;
    }
    const blob = new Blob([source], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pedigree.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const gridRect = clone.querySelector('rect[fill="url(#smallGrid)"]');
    if (gridRect) {
      gridRect.setAttribute('fill', '#ffffff');
    }
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(clone);
    const svgBlob = new Blob([source], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const bbox = svg.getBoundingClientRect();
      const width = bbox.width || 1600;
      const height = bbox.height || 800;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = 'pedigree.png';
        a.click();
        URL.revokeObjectURL(pngUrl);
      }, 'image/png');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="canvas-container">
      <div className="canvas-toolbar">
        <button type="button" onClick={handleExportSvg}>
          导出 SVG
        </button>
        <button type="button" onClick={handleExportPng}>
          导出 PNG
        </button>
      </div>
      <svg
        ref={svgRef}
        className="canvas-svg"
        viewBox="0 0 1600 800"
        onMouseDown={handleBackgroundMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={stopDragging}
        onClick={handleBackgroundClick}
      >
        <defs>
          <pattern
            id="smallGrid"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="#c8c8c8"
              strokeWidth="0.5"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#smallGrid)" />

        {marquee && (
          <rect
            x={Math.min(marquee.x1, marquee.x2)}
            y={Math.min(marquee.y1, marquee.y2)}
            width={Math.abs(marquee.x2 - marquee.x1)}
            height={Math.abs(marquee.y2 - marquee.y1)}
            fill="rgba(25, 118, 210, 0.08)"
            stroke="#1976d2"
            strokeWidth={1}
            strokeDasharray="4 2"
          />
        )}

        {relationships.map((rel) => {
          if (rel.partnerIds.length < 2) return null;
          const partners = rel.partnerIds
            .map((id) => personMap.get(id))
            .filter(Boolean) as Person[];
          if (partners.length < 2) return null;

          const [p1, p2] = partners;
          const yParents = (p1.position.y + p2.position.y) / 2;
          const x1 = p1.position.x;
          const x2 = p2.position.x;
          const midX = (x1 + x2) / 2;
          const marriageLineY =
            rel.type === 'consanguineous' ? yParents + 4 : yParents;

          const children = rel.childrenIds
            .map((id) => personMap.get(id))
            .filter(Boolean) as Person[];

          let ySiblingLine: number | null = null;
          let minChildX: number | null = null;
          let maxChildX: number | null = null;

          if (children.length > 0) {
            const minChildY = Math.min(...children.map((c) => c.position.y));
            ySiblingLine = minChildY - 40;
            minChildX = Math.min(...children.map((c) => c.position.x));
            maxChildX = Math.max(...children.map((c) => c.position.x));
          }

          const twinInfos: TwinInfo[] = rel.twinInfos ?? [];

          return (
            <g key={rel.id}>
              {/* 父母配偶连线：近亲婚配用双线 */}
              {rel.type === 'consanguineous' ? (
                <>
                  <line
                    x1={x1}
                    y1={yParents - 4}
                    x2={x2}
                    y2={yParents - 4}
                    stroke="#424242"
                    strokeWidth={2}
                  />
                  <line
                    x1={x1}
                    y1={yParents + 4}
                    x2={x2}
                    y2={yParents + 4}
                    stroke="#424242"
                    strokeWidth={2}
                  />
                </>
              ) : (
                <line
                  x1={x1}
                  y1={yParents}
                  x2={x2}
                  y2={yParents}
                  stroke="#424242"
                  strokeWidth={2}
                />
              )}

              {/* 婚后不育符号：配偶连线中点下方双横线 */}
              {rel.isInfertile && (
                <g>
                  <line
                    x1={midX}
                    y1={marriageLineY}
                    x2={midX}
                    y2={marriageLineY + 50}
                    stroke="#424242"
                    strokeWidth={2}
                  />
                  <line
                    x1={midX - 8}
                    y1={marriageLineY + 50}
                    x2={midX + 8}
                    y2={marriageLineY + 50}
                    stroke="#424242"
                    strokeWidth={2}
                  />
                  <line
                    x1={midX - 8}
                    y1={marriageLineY + 54}
                    x2={midX + 8}
                    y2={marriageLineY + 54}
                    stroke="#424242"
                    strokeWidth={2}
                  />
                </g>
              )}

              {/* 只有一个子代时：父母中心垂直到唯一子代上方，保持随子代水平移动 */}
              {children.length === 1 && (
                <line
                  x1={children[0].position.x}
                  y1={marriageLineY}
                  x2={children[0].position.x}
                  y2={children[0].position.y - 20}
                  stroke="#424242"
                  strokeWidth={2}
                />
              )}

              {/* 多个子代时：使用兄弟姐妹公共横线结构 */}
              {children.length > 1 &&
                ySiblingLine !== null &&
                minChildX !== null &&
                maxChildX !== null && (
                  <>
                    {/* 父母中心点到兄弟姐妹公共横线的垂直线 */}
                    <line
                      x1={midX}
                      y1={marriageLineY}
                      x2={midX}
                      y2={ySiblingLine}
                      stroke="#424242"
                      strokeWidth={2}
                    />
                    {/* 兄弟姐妹公共横线（从最左子代到最右子代） */}
                    <line
                      x1={minChildX}
                      y1={ySiblingLine}
                      x2={maxChildX}
                      y2={ySiblingLine}
                      stroke="#424242"
                      strokeWidth={2}
                    />
                    {/* 从公共横线到每个子代的垂直线 */}
                    {children.map((child) => (
                      <line
                        key={child.id}
                        x1={child.position.x}
                        y1={ySiblingLine}
                        x2={child.position.x}
                        y2={child.position.y - 20}
                        stroke="#424242"
                        strokeWidth={2}
                      />
                    ))}
                  </>
                )}

              {/* 双胞胎横线：根据 twinInfos 渲染（同卵/未知） */}
              {twinInfos.map((info) => {
                if (info.childIds.length !== 2) return null;
                const [idA, idB] = info.childIds;
                const childA = personMap.get(idA);
                const childB = personMap.get(idB);
                if (!childA || !childB) return null;
                const x1Twin = childA.position.x;
                const x2Twin = childB.position.x;
                const yTwin = Math.min(childA.position.y, childB.position.y) - 10;
                const midX = (x1Twin + x2Twin) / 2;

                if (info.type === 'dizygotic') {
                  // 异卵双胞胎：不额外画横线，保持与普通兄弟姐妹相同结构
                  return null;
                }

                return (
                  <g key={`${rel.id}-${idA}-${idB}-twin`}>
                    <line
                      x1={x1Twin}
                      y1={yTwin}
                      x2={x2Twin}
                      y2={yTwin}
                      stroke="#424242"
                      strokeWidth={2}
                    />
                    {info.type === 'unknown' && (
                      <text
                        x={midX}
                        y={yTwin - 4}
                        textAnchor="middle"
                        fontSize={11}
                        fill="#424242"
                      >
                        ?
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {persons.map((p) => (
          <PersonNode
            key={p.id}
            person={p}
            selected={selectedIds.includes(p.id)}
            onSelect={handlePersonClick(p)}
            onMouseDownNode={handlePersonMouseDown(p)}
          />
        ))}
      </svg>
    </div>
  );
};

