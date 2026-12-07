import { useCallback, useState } from 'react';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';

/**
 * 말로 입력받기 (한국어).
 * - 휴대폰: 기기 음성 인식 (개발용 빌드 필요, Expo Go에서는 안 됨)
 * - 웹: 브라우저 음성 인식 (크롬·엣지·안드로이드 크롬). 마이크를 막은 곳에서는 글자로 입력하도록 안내합니다.
 */
export function useVoiceInput(onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const [error, setError] = useState<string | null>(null);

  useSpeechRecognitionEvent('start', () => {
    setListening(true);
    setError(null);
  });
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('result', (e) => {
    const text = e.results[0]?.transcript ?? '';
    setPartial(text);
    if (e.isFinal && text.trim()) onFinal(text.trim());
  });
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    setError(
      e.error === 'not-allowed' || e.error === 'service-not-allowed'
        ? '마이크를 쓸 수 없어요. 설정에서 마이크를 허용하거나 아래에 글자로 적어 주세요.'
        : e.error === 'no-speech' || e.error === 'speech-timeout'
          ? '잘 안 들렸어요. 버튼을 누르고 다시 말해 주세요.'
          : '음성 인식이 잠깐 안 돼요. 아래에 글자로 적어 주세요.',
    );
  });

  const supported = (() => {
    try {
      return ExpoSpeechRecognitionModule.isRecognitionAvailable();
    } catch {
      return false;
    }
  })();

  const start = useCallback(async () => {
    setPartial('');
    setError(null);
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setError('마이크를 쓸 수 없어요. 설정에서 마이크를 허용하거나 아래에 글자로 적어 주세요.');
        return;
      }
      ExpoSpeechRecognitionModule.start({ lang: 'ko-KR', interimResults: true, continuous: false });
    } catch {
      setError('이 기기에서는 음성 인식을 쓸 수 없어요. 아래에 글자로 적어 주세요.');
    }
  }, []);

  const stop = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      setListening(false);
    }
  }, []);

  return { supported, listening, partial, error, start, stop };
}

/** 한국어로 읽어 주기 */
export function say(text: string, enabled = true) {
  if (!enabled) return;
  try {
    Speech.stop();
    Speech.speak(text, { language: 'ko-KR', rate: 1.0 });
  } catch {
    // 읽어 주기를 지원하지 않는 곳에서는 조용히 넘어갑니다.
  }
}
