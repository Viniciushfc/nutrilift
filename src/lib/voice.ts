type Recognition = {
	lang: string;
	interimResults: boolean;
	continuous: boolean;
	onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
	onerror: (e: { error: string }) => void;
	onend: () => void;
	start: () => void;
	stop: () => void;
};
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
	const w = window as unknown as Record<string, RecognitionClass | undefined>;
	return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const canDictate = () => !!recognitionClass();
export const canSpeak = () => 'speechSynthesis' in window;

const DICTATION_ERRORS: Record<string, string> = {
	'not-allowed': 'Permita o microfone para falar com o coach (e use o app em https ou localhost).',
	'service-not-allowed': 'Este navegador não liberou o ditado. Tente no Chrome ou no Safari.',
	'no-speech': 'Não ouvi nada. Toque no microfone e fale.',
	'audio-capture': 'Nenhum microfone encontrado.',
	network: 'O ditado precisa de internet.'
};

export function dictate(
	onText: (text: string) => void,
	onEnd: (r: { text: string; error?: string }) => void
): () => void {
	const Rec = recognitionClass();
	if (!Rec) {
		onEnd({ text: '', error: 'Este navegador não tem ditado. Tente no Chrome ou no Safari.' });
		return () => {};
	}
	const rec = new Rec();
	rec.lang = 'pt-BR';
	rec.interimResults = true;
	rec.continuous = false;
	let text = '';
	let error: string | undefined;
	rec.onresult = (e) => {
		text = Array.from(e.results, (r) => r[0].transcript).join('');
		onText(text);
	};
	rec.onerror = (e) => {
		if (e.error !== 'aborted')
			error = DICTATION_ERRORS[e.error] ?? 'O ditado falhou. Tente de novo.';
	};
	rec.onend = () => onEnd({ text: text.trim(), error });
	rec.start();
	return () => rec.stop();
}

export function speak(text: string, onEnd: () => void) {
	speechSynthesis.cancel();
	const u = new SpeechSynthesisUtterance(text);
	u.lang = 'pt-BR';
	u.voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-') === 'pt-BR') ?? null;
	u.onend = u.onerror = onEnd;
	speechSynthesis.speak(u);
}

export const stopSpeaking = () => speechSynthesis.cancel();
