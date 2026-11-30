import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { X, UserPlus, Trash2, Shield, Mail, Check, Copy, User, Lock, ExternalLink, RefreshCw, Key } from 'lucide-react';
import { ROLES, getTeamMembers, saveTeamMember, removeTeamMember } from '../../utils/teamStorage';
import { createTeamAuthUser } from '../../firebase';

const TeamManagementModal = ({ isOpen, onClose }) => {
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [copiedId, setCopiedId] = useState(null);

    // Form state
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [role, setRole] = useState('job_recruiter');
    const [password, setPassword] = useState('');
    const [notes, setNotes] = useState('');

    const loadMembers = async () => {
        setLoading(true);
        try {
            const list = await getTeamMembers();
            setMembers(list);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            loadMembers();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleAddMember = async (e) => {
        e.preventDefault();
        const trimmedEmail = email.trim().toLowerCase();
        if (!trimmedEmail) {
            toast.error('Email is required');
            return;
        }

        if (password && password.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }

        setSubmitting(true);
        let authCreated = false;

        try {
            // 1. If password provided, create Firebase Auth user account automatically
            if (password) {
                try {
                    await createTeamAuthUser(trimmedEmail, password);
                    authCreated = true;
                } catch (authErr) {
                    if (authErr.code === 'auth/email-already-in-use') {
                        // User already exists in Firebase Auth, we simply assign/update role
                        console.log('Firebase user already exists, updating role record.');
                    } else {
                        throw authErr;
                    }
                }
            }

            // 2. Save role in Firestore database
            await saveTeamMember({
                email: trimmedEmail,
                name,
                role,
                notes,
                defaultPassword: password || undefined
            });

            if (authCreated) {
                toast.success(`Account created & ${role} access granted!`);
            } else {
                toast.success('Team member role assigned successfully!');
            }

            setEmail('');
            setName('');
            setPassword('');
            setNotes('');
            await loadMembers();
        } catch (error) {
            console.error(error);
            let msg = error.message;
            if (error.code === 'auth/invalid-email') msg = 'Invalid email format';
            if (error.code === 'auth/weak-password') msg = 'Password should be at least 6 characters';
            toast.error('Failed: ' + msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (memberId, memberEmail) => {
        if (!window.confirm(`Are you sure you want to remove access for ${memberEmail}?`)) return;
        try {
            await removeTeamMember(memberId);
            toast.success('Access removed');
            setMembers(prev => prev.filter(m => m.id !== memberId));
        } catch (e) {
            toast.error('Failed to remove: ' + e.message);
        }
    };

    const handleCopyInvite = (m) => {
        const roleConfig = Object.values(ROLES).find(r => r.id === m.role) || ROLES.JOB_RECRUITER;
        const portalUrl = `${window.location.origin}${roleConfig.defaultPath}`;
        let inviteText = `Hi ${m.name || 'there'},\n\nYou have been granted access to Offshore Minds as ${roleConfig.label}.\n\nPortal: ${portalUrl}\nEmail: ${m.email}\n`;
        if (m.defaultPassword) {
            inviteText += `Password: ${m.defaultPassword}\n`;
        }
        inviteText += `Login at: ${window.location.origin}/admin/login`;

        navigator.clipboard.writeText(inviteText);
        setCopiedId(m.id);
        toast.success('Login details & invitation copied!');
        setTimeout(() => setCopiedId(null), 2500);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fadeIn"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col text-slate-800 dark:text-white"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-white/[0.02]">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-bloom-primary/10 flex items-center justify-center text-bloom-primary">
                            <Shield size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Team & Access Management</h2>
                            <p className="text-xs text-slate-500 dark:text-gray-400">Add team members with instant login passwords & portal roles</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-studio-scrollbar">
                    {/* Add New Member Form */}
                    <div className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl p-5">
                        <div className="flex items-center gap-2 mb-4">
                            <UserPlus size={16} className="text-bloom-primary" />
                            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-white">Create Member Account & Assign Role</h3>
                        </div>

                        <form onSubmit={handleAddMember} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Email Address *</label>
                                    <div className="relative">
                                        <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="colleague@gmail.com"
                                            required
                                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-bloom-primary text-slate-800 dark:text-white"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Full Name</label>
                                    <div className="relative">
                                        <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="e.g. Maham Ali"
                                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-bloom-primary text-slate-800 dark:text-white"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Assign Password *</label>
                                    <div className="relative">
                                        <Key size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="e.g. Pass12345 (min 6 chars)"
                                            required
                                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-bloom-primary text-slate-800 dark:text-white font-mono"
                                        />
                                    </div>
                                    <span className="text-[10px] text-slate-400 dark:text-gray-400 mt-1 block">Account is created automatically in Firebase with this password.</span>
                                </div>

                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Designated Role *</label>
                                    <select
                                        value={role}
                                        onChange={(e) => setRole(e.target.value)}
                                        className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-bloom-primary text-slate-800 dark:text-white font-medium"
                                    >
                                        {Object.values(ROLES).map(r => (
                                            <option key={r.id} value={r.id}>{r.label} ({r.defaultPath})</option>
                                        ))}
                                    </select>
                                    <span className="text-[10px] text-slate-400 dark:text-gray-400 mt-1 block">Restricts the user strictly to this portal.</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-4 pt-2">
                                <p className="text-[11px] text-slate-500 dark:text-gray-400">
                                    Clicking below will create their login account immediately and save their access role.
                                </p>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white text-xs font-bold hover:shadow-lg hover:shadow-bloom-primary/25 transition-all flex items-center gap-2 shrink-0 disabled:opacity-50"
                                >
                                    {submitting ? <RefreshCw size={13} className="animate-spin" /> : <UserPlus size={13} />}
                                    <span>{submitting ? 'Creating Account...' : 'Create Account & Assign Role'}</span>
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Members List */}
                    <div>
                        <div className="flex items-center justify-between mb-3 px-1">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                                Active Team Members ({members.length})
                            </h3>
                            <button
                                type="button"
                                onClick={loadMembers}
                                className="text-xs text-bloom-primary hover:underline flex items-center gap-1 font-semibold"
                            >
                                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                                Refresh
                            </button>
                        </div>

                        {loading ? (
                            <div className="py-8 text-center text-xs text-slate-400">Loading team members...</div>
                        ) : members.length === 0 ? (
                            <div className="p-8 text-center bg-slate-50 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
                                <p className="text-xs text-slate-500 dark:text-gray-400">No team members added yet. Fill the form above to create an account!</p>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {members.map((m) => {
                                    const roleObj = Object.values(ROLES).find(r => r.id === m.role) || ROLES.JOB_RECRUITER;
                                    const isCopied = copiedId === m.id;
                                    return (
                                        <div
                                            key={m.id}
                                            className="p-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between gap-4 hover:border-slate-300 dark:hover:border-white/20 transition-all"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center font-bold text-xs shrink-0">
                                                    {(m.name || m.email || 'U').charAt(0).toUpperCase()}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                            {m.name || m.email}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-bloom-primary/15 text-bloom-primary">
                                                            {roleObj.label}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono truncate">
                                                        <span>{m.email}</span>
                                                        <span>·</span>
                                                        <span>{roleObj.defaultPath}</span>
                                                        {m.defaultPassword && (
                                                            <>
                                                                <span>·</span>
                                                                <span className="text-slate-500">Pass: {m.defaultPassword}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopyInvite(m)}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                                                        isCopied
                                                            ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30'
                                                            : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-300 hover:border-bloom-primary'
                                                    }`}
                                                    title="Copy email, password & portal link"
                                                >
                                                    {isCopied ? <Check size={13} /> : <Copy size={13} />}
                                                    <span>{isCopied ? 'Copied' : 'Copy Credentials'}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(m.id, m.email)}
                                                    className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                                                    title="Revoke Access"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Note */}
                <div className="p-4 bg-slate-100 dark:bg-black/40 border-t border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-gray-400 flex items-center justify-between">
                    <span>Admin can create and share logins directly. Users will strictly see their designated portal.</span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-white font-semibold hover:bg-slate-300 dark:hover:bg-white/20 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TeamManagementModal;
