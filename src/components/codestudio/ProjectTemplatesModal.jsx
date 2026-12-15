import { useMemo, useState } from 'react';
import { FolderPlus, Layers, X } from 'lucide-react';
import { getTemplateCategories, PROJECT_TEMPLATES } from '../../codestudio/projectTemplates.js';

export function ProjectTemplatesModal({ isOpen, onClose, onCreateFromTemplate }) {
  const categories = useMemo(() => ['All', ...getTemplateCategories()], []);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedId, setSelectedId] = useState(PROJECT_TEMPLATES[0]?.id || null);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return PROJECT_TEMPLATES;
    return PROJECT_TEMPLATES.filter((t) => t.category === selectedCategory);
  }, [selectedCategory]);

  if (!isOpen) return null;

  const selected = filtered.find((t) => t.id === selectedId) || filtered[0] || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Project Templates Gallery"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white shadow-2xl overflow-hidden text-xs">
        <div className="px-4 py-3 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between bg-[#0D1117] light:bg-slate-50">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
              Project Templates Gallery
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Templates Gallery"
            className="p-1 rounded text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2 border-b border-[#30363D] light:border-slate-200 flex items-center gap-1.5 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium ${
                selectedCategory === cat
                  ? 'bg-sky-600 text-white'
                  : 'bg-[#0D1117] light:bg-slate-100 text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 border-r border-[#30363D] light:border-slate-200 overflow-y-auto p-2 space-y-1.5">
            {filtered.map((tpl) => {
              const active = selected?.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedId(tpl.id)}
                  className={`w-full text-left p-2.5 rounded border transition-colors ${
                    active
                      ? 'bg-[#212830] light:bg-sky-50 border-sky-500/60'
                      : 'bg-[#0D1117] light:bg-slate-50 border-[#30363D] light:border-slate-200 hover:border-[#3D444D]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#E6EDF3] light:text-slate-900">{tpl.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 font-mono text-cyan-400 light:text-cyan-700">
                      {tpl.language}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#8B949E]">{tpl.description}</p>
                  <div className="mt-1 text-[10px] text-[#8B949E]">
                    {tpl.files.length} file{tpl.files.length === 1 ? '' : 's'} • {tpl.category}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-7 flex flex-col min-h-0 bg-[#0D1117] light:bg-slate-50">
            {selected ? (
              <>
                <div className="px-4 py-2.5 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#E6EDF3] light:text-slate-900">{selected.name}</div>
                    <div className="text-[11px] text-[#8B949E]">
                      Creates a new standalone project without overwriting existing projects.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onCreateFromTemplate(selected);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded bg-emerald-600 text-white hover:bg-emerald-500 font-medium flex items-center gap-1.5 shrink-0"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Create Project</span>
                  </button>
                </div>
                <div className="flex-1 overflow-auto p-3 space-y-3">
                  {selected.files.map((f) => (
                    <div
                      key={f.name}
                      className="rounded border border-[#30363D] light:border-slate-200 overflow-hidden"
                    >
                      <div className="px-2.5 py-1 bg-[#161B22] light:bg-slate-100 border-b border-[#30363D] light:border-slate-200 font-mono text-[11px] text-[#E6EDF3] light:text-slate-900">
                        {f.name}
                      </div>
                      <pre className="p-2.5 font-mono text-[11px] text-[#E6EDF3] light:text-slate-800 whitespace-pre overflow-x-auto">
                        {f.content}
                      </pre>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="p-4 text-[#8B949E]">No templates match this category.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
