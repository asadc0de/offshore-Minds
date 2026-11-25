import React, { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight, ListChecks, Upload } from 'lucide-react';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { POPULAR_ICONS } from './blockIcons';

const IconAssetEditor = ({ item, updateField }) => {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/\.(svg|png)$/i.test(file.name) && !file.type.includes('svg')) {
      event.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      updateField('iconUrl', url);
      updateField('iconSize', item.iconSize || 24);
    } catch (error) {
      console.error('Icon upload failed:', error);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-2 pt-1">
      <label className="block text-[10px] font-semibold text-slate-500 dark:text-gray-400 mb-0.5">
        Icon Source
      </label>
      <select
        value={item.iconUrl ? 'upload' : 'library'}
        onChange={(event) => {
          if (event.target.value === 'library') updateField('iconUrl', '');
        }}
        className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px]"
      >
        <option value="library">Lucide Icon</option>
        <option value="upload">Uploaded SVG / PNG</option>
      </select>

      {item.iconUrl ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <img src={item.iconUrl} alt="Current icon" className="w-10 h-10 object-contain rounded-lg border border-slate-200 dark:border-white/10 bg-white p-1" />
            <label className="flex-1 px-2 py-1.5 rounded-lg border border-dashed border-bloom-primary/40 text-bloom-primary text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer hover:bg-bloom-primary/5">
              <Upload size={12} />
              {uploading ? 'Uploading...' : 'Replace SVG / PNG'}
              <input type="file" accept=".svg,.png,image/svg+xml,image/png" onChange={handleUpload} className="hidden" />
            </label>
          </div>
          <button type="button" onClick={() => updateField('iconUrl', '')} className="text-[10px] text-rose-500 font-semibold">
            Remove uploaded icon
          </button>
        </div>
      ) : (
        <select
          value={item.icon || 'Sparkles'}
          onChange={(event) => updateField('icon', event.target.value)}
          className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px]"
        >
          {POPULAR_ICONS.map((iconName) => (
            <option key={iconName} value={iconName}>{iconName}</option>
          ))}
        </select>
      )}

      <div className="grid grid-cols-[1fr_68px] gap-2 items-end">
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-gray-400 mb-0.5">
            Icon Size
          </label>
          <input
            type="range"
            min="12"
            max="64"
            step="2"
            value={item.iconSize || 24}
            onChange={(event) => updateField('iconSize', Number(event.target.value))}
            className="w-full accent-bloom-primary"
          />
        </div>
        <div className="text-[10px] font-mono text-bloom-primary text-right pb-1">
          {item.iconSize || 24}px
        </div>
      </div>

      {!item.iconUrl && (
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-gray-400 mb-0.5">
            Icon Color
          </label>
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(item.iconColor || '') ? item.iconColor : '#7c3aed'}
            onChange={(event) => updateField('iconColor', event.target.value)}
            className="w-10 h-8 p-0.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30"
          />
        </div>
      )}

      {item.iconUrl?.toLowerCase().includes('.svg') && (
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-gray-400 mb-0.5">
            SVG Icon Color
          </label>
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(item.iconColor || '') ? item.iconColor : '#7c3aed'}
            onChange={(event) => updateField('iconColor', event.target.value)}
            className="w-10 h-8 p-0.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30"
          />
        </div>
      )}
    </div>
  );
};

const StringListEditor = ({ label, items = [], onChange, placeholder = 'Enter item text...' }) => {
  const handleUpdate = (idx, val) => {
    const next = [...items];
    next[idx] = val;
    onChange(next);
  };

  const handleRemove = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const handleAdd = () => {
    onChange([...items, 'New item']);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="font-semibold text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
          <ListChecks size={13} className="text-bloom-primary" />
          <span>{label} ({items.length})</span>
        </label>
        <button
          type="button"
          onClick={handleAdd}
          className="px-2 py-1 rounded-lg bg-bloom-primary/10 text-bloom-primary hover:bg-bloom-primary hover:text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
        >
          <Plus size={11} />
          Add
        </button>
      </div>

      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-start gap-1.5">
            <input
              type="text"
              value={item || ''}
              onChange={(e) => handleUpdate(idx, e.target.value)}
              placeholder={placeholder}
              className="flex-1 min-w-0 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-800 dark:text-gray-200 focus:outline-none focus:border-bloom-primary"
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              title="Remove item"
              className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 shrink-0 transition-colors"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-[11px] text-slate-400 italic">No items yet. Click Add to create one.</p>
        )}
      </div>
    </div>
  );
};

const ObjectListEditor = ({ label, items = [], fields, newItemTemplate, getItemTitle, onChange, renderExtra }) => {
  const [expandedIdx, setExpandedIdx] = useState(0);

  const handleUpdateField = (idx, key, val) => {
    const next = items.map((item, i) => (i === idx ? { ...item, [key]: val } : item));
    onChange(next);
  };

  const handleRemove = (idx) => {
    const next = items.filter((_, i) => i !== idx);
    onChange(next);
    if (expandedIdx >= next.length) {
      setExpandedIdx(Math.max(0, next.length - 1));
    }
  };

  const handleAdd = () => {
    const created = typeof newItemTemplate === 'function' ? newItemTemplate(items.length) : { ...newItemTemplate };
    const next = [...items, created];
    onChange(next);
    setExpandedIdx(next.length - 1);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="font-semibold text-slate-700 dark:text-gray-300">
          {label} ({items.length})
        </label>
        <button
          type="button"
          onClick={handleAdd}
          className="px-2 py-1 rounded-lg bg-bloom-primary/10 text-bloom-primary hover:bg-bloom-primary hover:text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
        >
          <Plus size={11} />
          Add {label.replace(/s$/, '')}
        </button>
      </div>

      <div className="space-y-2">
        {items.map((item, idx) => {
          const isOpen = expandedIdx === idx;
          const summary = getItemTitle ? getItemTitle(item, idx) : `Item ${idx + 1}`;
          return (
            <div
              key={item.id || idx}
              className="border border-slate-200 dark:border-white/10 rounded-xl bg-slate-50/70 dark:bg-white/[0.03] overflow-hidden"
            >
              <div
                onClick={() => setExpandedIdx(isOpen ? -1 : idx)}
                className="px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {isOpen ? <ChevronDown size={13} className="text-bloom-primary shrink-0" /> : <ChevronRight size={13} className="text-slate-400 shrink-0" />}
                  <span className="text-[11px] font-bold text-slate-800 dark:text-gray-200 truncate">
                    {summary}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(idx);
                  }}
                  title="Delete"
                  className="p-1 text-slate-400 hover:text-rose-500 rounded hover:bg-rose-500/10 shrink-0"
                >
                  <Trash2 size={12} />
                </button>
              </div>

              {isOpen && (
                <div className="p-2.5 pt-1.5 space-y-2 border-t border-slate-200/70 dark:border-white/10">
                  {fields.map((f) => (
                    <div key={f.key}>
                      <label className="block text-[10px] font-semibold text-slate-500 dark:text-gray-400 mb-0.5">
                        {f.label}
                      </label>
                      {f.multiline ? (
                        <textarea
                          rows={2}
                          value={item[f.key] || ''}
                          onChange={(e) => handleUpdateField(idx, f.key, e.target.value)}
                          className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px] text-slate-800 dark:text-gray-200 focus:outline-none focus:border-bloom-primary"
                        />
                      ) : (
                        <input
                          type="text"
                          value={item[f.key] || ''}
                          onChange={(e) => handleUpdateField(idx, f.key, e.target.value)}
                          className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px] text-slate-800 dark:text-gray-200 focus:outline-none focus:border-bloom-primary"
                        />
                      )}
                    </div>
                  ))}
                  {renderExtra && renderExtra(item, idx, (key, val) => handleUpdateField(idx, key, val))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const BlockItemsEditor = ({ block, onUpdateField }) => {
  const { type, data = {} } = block;

  if (type === 'bulletList') {
    return (
      <StringListEditor
        label="Bullet Points"
        items={data.items || []}
        onChange={(next) => onUpdateField('items', next)}
        placeholder="Bullet point text..."
      />
    );
  }

  if (type === 'contentMedia') {
    return (
      <StringListEditor
        label="Checklist Bullets"
        items={data.bullets || []}
        onChange={(next) => onUpdateField('bullets', next)}
        placeholder="Checklist bullet..."
      />
    );
  }

  if (type === 'comparison') {
    return (
      <div className="space-y-4">
        <StringListEditor
          label="Left Column Items"
          items={data.leftItems || []}
          onChange={(next) => onUpdateField('leftItems', next)}
        />
        <StringListEditor
          label="Right Column Items"
          items={data.rightItems || []}
          onChange={(next) => onUpdateField('rightItems', next)}
        />
      </div>
    );
  }

  if (type === 'hero' && Array.isArray(data.stats)) {
    return (
      <ObjectListEditor
        label="Hero Stats"
        items={data.stats}
        fields={[
          { key: 'value', label: 'Stat Value (e.g. $15B+)' },
          { key: 'label', label: 'Stat Label' }
        ]}
        newItemTemplate={{ value: '100%', label: 'New Metric' }}
        getItemTitle={(item) => `${item.value || ''} — ${item.label || 'Stat'}`}
        onChange={(next) => onUpdateField('stats', next)}
      />
    );
  }

  if (type === 'featureGrid') {
    return (
      <ObjectListEditor
        label="Cards"
        items={data.items || []}
        fields={[
          { key: 'badge', label: 'Badge' },
          { key: 'title', label: 'Card Title' },
          { key: 'description', label: 'Description', multiline: true },
          { key: 'icon', label: 'Icon Name (e.g. TrendingUp, Cpu, Shield)' },
          { key: 'linkText', label: 'Link Text' },
          { key: 'linkUrl', label: 'Link URL' }
        ]}
        newItemTemplate={(len) => ({
          id: `feat-${Date.now()}-${len}`,
          icon: 'Sparkles',
          badge: 'New',
          title: 'New Capability Card',
          description: 'Describe this capability or service tier.',
          linkText: 'Learn More',
          linkUrl: '/contact'
        })}
        getItemTitle={(item, idx) => item.title || `Card ${idx + 1}`}
        onChange={(next) => onUpdateField('items', next)}
        renderExtra={(item, _idx, updateField) => (
          <IconAssetEditor item={item} updateField={updateField} />
        )}
      />
    );
  }

  if (type === 'stats') {
    return (
      <ObjectListEditor
        label="Stat Cards"
        items={data.items || []}
        fields={[
          { key: 'value', label: 'Value (e.g. 99.8%)' },
          { key: 'label', label: 'Label' },
          { key: 'subtext', label: 'Subtext' },
          { key: 'icon', label: 'Icon Name (e.g. BarChart2, Clock, Award)' }
        ]}
        newItemTemplate={(len) => ({
          id: `stat-${Date.now()}-${len}`,
          value: '100+',
          label: 'New Metric',
          subtext: 'Supporting detail',
          icon: 'BarChart2'
        })}
        getItemTitle={(item) => `${item.value || ''} — ${item.label || 'Stat'}`}
        onChange={(next) => onUpdateField('items', next)}
        renderExtra={(item, _idx, updateField) => (
          <IconAssetEditor item={item} updateField={updateField} />
        )}
      />
    );
  }

  if (type === 'benefits') {
    return (
      <ObjectListEditor
        label="Benefit Cards"
        items={data.items || []}
        fields={[
          { key: 'title', label: 'Card Title' },
          { key: 'description', label: 'Description', multiline: true },
          { key: 'icon', label: 'Icon Name (e.g. CheckCircle, Zap, Users)' }
        ]}
        newItemTemplate={(len) => ({
          id: `ben-${Date.now()}-${len}`,
          icon: 'CheckCircle',
          title: 'New Benefit',
          description: 'Describe why this matters for clients.',
          points: ['Key advantage point']
        })}
        getItemTitle={(item, idx) => item.title || `Benefit ${idx + 1}`}
        onChange={(next) => onUpdateField('items', next)}
        renderExtra={(item, _idx, updateField) => (
          <>
            <IconAssetEditor item={item} updateField={updateField} />
            <div className="pt-1">
              <StringListEditor
                label="Card Bullet Points"
                items={item.points || []}
                onChange={(nextPoints) => updateField('points', nextPoints)}
                placeholder="Benefit bullet..."
              />
            </div>
          </>
        )}
      />
    );
  }

  if (type === 'faq') {
    return (
      <ObjectListEditor
        label="FAQ Items"
        items={data.items || []}
        fields={[
          { key: 'question', label: 'Question' },
          { key: 'answer', label: 'Answer', multiline: true }
        ]}
        newItemTemplate={(len) => ({
          id: `faq-${Date.now()}-${len}`,
          question: 'New frequently asked question?',
          answer: 'Detailed answer goes here.'
        })}
        getItemTitle={(item, idx) => item.question || `Question ${idx + 1}`}
        onChange={(next) => onUpdateField('items', next)}
      />
    );
  }

  if (type === 'processSteps') {
    return (
      <ObjectListEditor
        label="Process Steps"
        items={data.steps || []}
        fields={[
          { key: 'stepNumber', label: 'Step Number (e.g. 01)' },
          { key: 'duration', label: 'Duration / Tag (e.g. Day 1)' },
          { key: 'title', label: 'Step Title' },
          { key: 'description', label: 'Description', multiline: true },
          { key: 'icon', label: 'Icon Name (e.g. Search, Users, Cpu, Rocket)' }
        ]}
        newItemTemplate={(len) => ({
          stepNumber: String(len + 1).padStart(2, '0'),
          duration: `Step ${len + 1}`,
          title: 'New Process Step',
          description: 'Describe what happens in this phase.',
          icon: 'Rocket'
        })}
        getItemTitle={(item) => `${item.stepNumber || ''} — ${item.title || 'Step'}`}
        onChange={(next) => onUpdateField('steps', next)}
        renderExtra={(item, _idx, updateField) => (
          <IconAssetEditor item={item} updateField={updateField} />
        )}
      />
    );
  }

  if (type === 'photoGallery') {
    return (
      <ObjectListEditor
        label="Gallery Photos"
        items={data.images || []}
        fields={[
          { key: 'url', label: 'Image URL' },
          { key: 'caption', label: 'Caption' }
        ]}
        newItemTemplate={{
          url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=800&auto=format&fit=crop',
          caption: 'New Portfolio Image'
        }}
        getItemTitle={(item, idx) => item.caption || `Photo ${idx + 1}`}
        onChange={(next) => onUpdateField('images', next)}
      />
    );
  }

  if (type === 'partners') {
    return (
      <ObjectListEditor
        label="Partner Logos"
        items={data.logos || []}
        fields={[
          { key: 'label', label: 'Display Name' },
          { key: 'name', label: 'Identifier' }
        ]}
        newItemTemplate={{ name: 'Partner', label: 'New Partner' }}
        getItemTitle={(item, idx) => item.label || item.name || `Partner ${idx + 1}`}
        onChange={(next) => onUpdateField('logos', next)}
      />
    );
  }

  return null;
};

export default BlockItemsEditor;
