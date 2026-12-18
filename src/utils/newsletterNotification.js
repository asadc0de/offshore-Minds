/**
 * Sends a newsletter subscription notification email to the site owner via Web3Forms.
 */
export const sendNewsletterNotification = async ({
    email,
    firstName = '',
    lastName = '',
    sourceBlog = 'Website',
}) => {
    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
    if (!accessKey) {
        console.warn('VITE_WEB3FORMS_ACCESS_KEY is not set; skipping email notification.');
        return;
    }

    const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
    const formData = new FormData();
    formData.append('access_key', accessKey);
    formData.append('subject', `New Newsletter Subscriber: ${email}`);
    formData.append('from_name', 'Offshore Minds Insights');
    formData.append('email', email);
    if (fullName) {
        formData.append('name', fullName);
    }
    formData.append('source', sourceBlog);
    formData.append(
        'message',
        `New Weekly CRE Briefing subscriber:\n\nEmail: ${email}${fullName ? `\nName: ${fullName}` : ''}\nSource: ${sourceBlog}`
    );

    const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
    });
    const data = await response.json();
    if (!data?.success) {
        console.warn('Web3Forms newsletter notification failed:', data?.message);
    }
};
