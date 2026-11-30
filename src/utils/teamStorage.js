import { db } from '../firebase';
import { collection, doc, getDocs, setDoc, deleteDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';

export const ROLES = {
    ADMIN: { id: 'admin', label: 'Master Admin', desc: 'Full access to everything in dashboard', defaultPath: '/admin/dashboard' },
    CMS_EDITOR: { id: 'cms_editor', label: 'CMS Page Builder', desc: 'Can only create & edit CMS pages', defaultPath: '/admin/pages' },
    BLOG_WRITER: { id: 'blog_writer', label: 'Blog Writer', desc: 'Can only write, edit & manage blogs', defaultPath: '/admin/blogs' },
    JOB_RECRUITER: { id: 'job_recruiter', label: 'Job Recruiter', desc: 'Can only post & manage job listings', defaultPath: '/admin/jobs' },
    CASE_STUDIES: { id: 'case_studies', label: 'Case Studies Editor', desc: 'Can only manage case studies', defaultPath: '/admin/case-studies' },
};

export const getRoleAllowedTabs = (roleId) => {
    switch (roleId) {
        case 'cms_editor':
            return ['pages'];
        case 'blog_writer':
            return ['blogs'];
        case 'job_recruiter':
            return ['jobs'];
        case 'case_studies':
            return ['case-studies'];
        case 'admin':
        default:
            return ['pages', 'blogs', 'jobs', 'case-studies'];
    }
};

export const getTeamMembers = async () => {
    try {
        const q = query(collection(db, 'teamMembers'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
        console.warn('Could not fetch team members from Firestore:', e);
        // Fallback to local storage cache if offline
        const local = localStorage.getItem('offshore_team_members');
        return local ? JSON.parse(local) : [];
    }
};

export const saveTeamMember = async ({ email, name, role, notes, defaultPassword }) => {
    const cleanEmail = email.trim().toLowerCase();
    const docId = cleanEmail.replace(/[^a-zA-Z0-9]/g, '_');
    const memberData = {
        email: cleanEmail,
        name: name ? name.trim() : cleanEmail.split('@')[0],
        role: role || 'job_recruiter',
        notes: notes ? notes.trim() : '',
        defaultPassword: defaultPassword || '',
        updatedAt: serverTimestamp(),
    };

    try {
        const memberRef = doc(db, 'teamMembers', docId);
        await setDoc(memberRef, { ...memberData, createdAt: serverTimestamp() }, { merge: true });
    } catch (e) {
        console.error('Failed to save team member in Firestore:', e);
    }

    // Update local cache
    try {
        const cached = await getTeamMembers();
        const existingIdx = cached.findIndex(m => m.email === cleanEmail);
        let updated;
        if (existingIdx >= 0) {
            updated = [...cached];
            updated[existingIdx] = { ...updated[existingIdx], ...memberData };
        } else {
            updated = [{ id: docId, ...memberData, createdAt: new Date().toISOString() }, ...cached];
        }
        localStorage.setItem('offshore_team_members', JSON.stringify(updated));
    } catch (_) {}

    return { id: docId, ...memberData };
};

export const removeTeamMember = async (memberId) => {
    try {
        await deleteDoc(doc(db, 'teamMembers', memberId));
    } catch (e) {
        console.error('Failed to delete team member from Firestore:', e);
    }

    try {
        const local = localStorage.getItem('offshore_team_members');
        if (local) {
            const list = JSON.parse(local).filter(m => m.id !== memberId && m.email !== memberId);
            localStorage.setItem('offshore_team_members', JSON.stringify(list));
        }
    } catch (_) {}
};

export const getUserRole = async (userEmail) => {
    if (!userEmail) return null;
    const cleanEmail = userEmail.trim().toLowerCase();

    try {
        const members = await getTeamMembers();
        const found = members.find(m => m.email?.toLowerCase() === cleanEmail);
        if (found) return found.role;
    } catch (e) {
        console.warn('Error reading user role:', e);
    }

    // Default to admin if not found (main owner)
    return 'admin';
};
