import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { Button, colors, DISPLAY, type, Wash, Text } from '../ui';
import { alarmsFor, type AlarmPayload } from '../notify';
import { useKids } from '../store';
import { fromMin, occursOn, toDateKey } from '../time';
import { say } from '../voice';

/**
 * 화면 알람 (웹 미리보기용). 앱이 열려 있는 동안 알람 시각이 되면 큰 카드로 알리고 소리 내어 읽어 줍니다.
 * 휴대폰 앱에서는 기기 알림이 울리므로 이 카드는 쓰지 않습니다.
 */
export function AlarmOverlay() {
  const { kids, settings } = useKids();
  const [alarm, setAlarm] = useState<AlarmPayload | null>(null);
  const fired = useRef(new Set<string>());

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const check = () => {
      const now = new Date();
      const today = toDateKey(now);
      const hhmm = fromMin(now.getHours() * 60 + now.getMinutes());
      for (const kid of kids)
      for (const item of kid.items) {
        if (!occursOn(item, today)) continue;
        for (const a of alarmsFor(item, kid.child.name)) {
          const key = `${today}|${item.id}|${a.payload.role}`;
          if (a.at === hhmm && a.dayShift === 0 && !fired.current.has(key)) {
            fired.current.add(key);
            setAlarm(a.payload);
            say(`${a.payload.title}. ${a.payload.body}`, settings.speak);
          }
        }
      }
    };
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, [kids, settings.speak]);

  if (!alarm) return null;
  return (
    <View
      accessibilityViewIsModal
      accessibilityLiveRegion="assertive"
      style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(17,17,17,0.45)', justifyContent: 'flex-end', padding: 16 } as never}
    >
      <Wash style={{ borderRadius: 12, padding: 22, gap: 10, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
        <Text style={[type.caption, { color: colors.ink }]}>알람</Text>
        <Text style={{ fontFamily: DISPLAY, fontSize: 32, lineHeight: 38, color: colors.ink }}>{alarm.title}</Text>
        <Text style={[type.body, { color: colors.ink }]}>{alarm.body}</Text>
        <Button label="확인" icon="checkmark" variant="light" onPress={() => setAlarm(null)} style={{ marginTop: 8 }} />
      </Wash>
    </View>
  );
}
