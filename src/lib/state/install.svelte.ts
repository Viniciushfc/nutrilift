type InstallEvent = Event & {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: string }>;
};

export const install = $state<{ event: InstallEvent | null }>({ event: null });

export function listenForInstall() {
	const onPrompt = (e: Event) => {
		e.preventDefault();
		install.event = e as InstallEvent;
	};
	const onInstalled = () => (install.event = null);
	window.addEventListener('beforeinstallprompt', onPrompt);
	window.addEventListener('appinstalled', onInstalled);
	return () => {
		window.removeEventListener('beforeinstallprompt', onPrompt);
		window.removeEventListener('appinstalled', onInstalled);
	};
}

export async function promptInstall() {
	const e = install.event;
	if (!e) return;
	await e.prompt();
	await e.userChoice;
	install.event = null;
}

export const isInstalled = () =>
	matchMedia('(display-mode: standalone)').matches ||
	(navigator as Navigator & { standalone?: boolean }).standalone === true;

export function installHint() {
	const ua = navigator.userAgent;
	if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1))
		return 'No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".';
	if (!isSecureContext)
		return 'Neste endereço (http) o navegador não deixa instalar o app. Abra pelo endereço com https.';
	return 'No menu do navegador (⋮), toque em "Instalar app" ou "Adicionar à tela inicial".';
}
