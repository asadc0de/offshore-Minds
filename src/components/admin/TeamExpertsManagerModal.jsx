import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import {
  X,
  Plus,
  Trash2,
  Edit2,
  Save,
  Loader2,
  Users,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { uploadToCloudinary } from '../../utils/cloudinary';
import {
  DEFAULT_TEAM_EXPERTS,
  getTeamExperts,
  saveTeamExperts,
} from '../../utils/siteContentStorage';
import defaultCover from '../../assets/cover.webp';

const TeamExpertsManagerModal = ({ isOpen, onClose }) => {
  const [items, setItems] = useState(DEFAULT_TEAM_EXPERTS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [image, setImage] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    resetForm();
    getTeamExperts()
      .then((list) => setItems(list))
      .catch(() => setItems(DEFAULT_TEAM_EXPERTS))
      .finally(() => setLoading(false));
  }, [isOpen]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRole('');
    setImage('');
    setLinkedin('');
    setBio('');
  };

  if (!isOpen) return null;

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadToCloudinary(file);
      setImage(url);
      toast.success('Photo uploaded!');
    } catch (err) {
      toast.error('Upload failed: ' + err.message);
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleAddOrUpdate = (e) => {
    e.preventDefault();
    if (!name.trim() || !role.trim()) {
      toast.error('Member name and role are required');
      return;
    }

    const finalImage = image.trim() || defaultCover;

    if (editingId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                name: name.trim(),
                role: role.trim(),
                image: finalImage,
                linkedin: linkedin.trim() || '#',
                bio: bio.trim(),
              }
            : item
        )
      );
      toast.success('Team member updated (click Save Changes to publish)');
    } else {
      const newItem = {
        id: `exp-${Date.now()}`,
        name: name.trim(),
        role: role.trim(),
        image: finalImage,
        linkedin: linkedin.trim() || '#',
        bio: bio.trim(),
      };
      setItems((prev) => [...prev, newItem]);
      toast.success('Team member added (click Save Changes to publish)');
    }
    resetForm();
  };

  const handleEditClick = (item) => {
    setEditingId(item.id);
    setName(item.name || '');
    setRole(item.role || '');
    setImage(item.image || '');
    setLinkedin(item.linkedin || '');
    setBio(item.bio || '');
  };

  const handleDelete = (id) => {
    if (!window.confirm('Remove this team expert?')) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (editingId === id) resetForm();
  };

  const handleMove = (index, dir) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    setItems(copy);
  };

  const handleReset = () => {
    if (!window.confirm('Reset team experts back to default list?')) return;
    setItems(DEFAULT_TEAM_EXPERTS);
    resetForm();
    toast.success('Reset to defaults (click Save Changes to publish)');
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await saveTeamExperts(items);
      toast.success('Meet the Experts updated & live on website!');
      onClose();
    } catch (err) {
      toast.error('Failed to save: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
              <Users size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold">Manage Meet Our Team</h2>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Add, edit, reorder, or remove experts shown in “Meet the Experts”
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-studio-scrollbar">
          {/* Add / Edit Form */}
          <form
            onSubmit={handleAddOrUpdate}
            className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-bloom-primary">
                {editingId ? 'Edit Team Expert' : 'Add New Team Expert'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Kathuria"
                  className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-bloom-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                  Role / Title *
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Co-founder, CEO"
                  className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-bloom-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                  LinkedIn URL
                </label>
                <input
                  type="text"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-bloom-primary"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-8">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                  Photo URL (or Upload)
                </label>
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://... or click Upload Photo"
                  className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-bloom-primary"
                />
              </div>
              <div className="sm:col-span-4 flex items-end gap-2 pt-4">
                <label className="flex-1 cursor-pointer py-2 px-3 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 hover:border-bloom-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors">
                  {uploadingImg ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  <span>{uploadingImg ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                    disabled={uploadingImg}
                  />
                </label>
                {image && (
                  <img
                    src={image}
                    alt="Preview"
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-white/20 shrink-0"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                Short Bio
              </label>
              <textarea
                rows="3"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write a brief bio shown when clicking the team member..."
                className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-bloom-primary resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-bloom-primary text-white text-xs font-bold hover:opacity-90 transition-all inline-flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>{editingId ? 'Update Member' : 'Add Member'}</span>
              </button>
            </div>
          </form>

          {/* List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Team Experts ({items.length})
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-slate-500 hover:text-bloom-primary inline-flex items-center gap-1 font-semibold"
              >
                <RotateCcw size={12} />
                <span>Reset Defaults</span>
              </button>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading team experts...</div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <img
                        src={item.image || defaultCover}
                        alt={item.name}
                        className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold truncate">{item.name}</span>
                          <span className="text-[11px] text-bloom-primary font-medium truncate">
                            {item.role}
                          </span>
                        </div>
                        {item.bio && (
                          <p className="text-xs text-slate-500 dark:text-gray-400 line-clamp-1">
                            {item.bio}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-bloom-primary disabled:opacity-25"
                        title="Move Up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === items.length - 1}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-bloom-primary disabled:opacity-25"
                        title="Move Down"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-bloom-primary"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/40 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-semibold hover:bg-slate-300 dark:hover:bg-white/20 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white text-xs font-bold hover:opacity-95 transition-all flex items-center gap-1.5 shadow-lg shadow-bloom-primary/20 disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TeamExpertsManagerModal;
