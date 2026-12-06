import type { SubmitFunction } from '$app/forms';

export const closeOnSuccess: SubmitFunction =
	({ formElement }) =>
	async ({ result, update }) => {
		await update({ reset: false });
		const sheet = formElement.closest<HTMLElement>('[popover]');
		if (result.type === 'success' && sheet?.isConnected && sheet.matches(':popover-open'))
			sheet.hidePopover();
	};
