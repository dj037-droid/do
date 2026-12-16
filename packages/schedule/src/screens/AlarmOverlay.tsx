import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { Button, colors, DISPLAY, type, Wash, Text } from '../ui';
import * as Notifications from 'expo-notifications';
import { alarmsFor, listenAlarmResponses, occOf, stopRepeats, type AlarmPayload } from '../notify';
import { useKids } from '../store';
import { fromMin, occursOn, toDateKey } from '../time';

/**
 * 화면 알람. 앱이 열려 있는 동안 알람이 울리면 큰 카드로 알려요.
 * - 웹 미리보기: 알람 시각을 직접 확인해서 카드를 띄워요.
 * - 휴대폰: 기기 알림이 오면 카드를 띄우고, '확인'을 누르면 1분마다 다시 울리는 알림을 멈춰요.
 */
export function AlarmOverlay() {
  const { kids } = useKids();
  const [alarm, setAlarm] = useState<(AlarmPayload & { occ?: string }) | null>(null);
  const fired = useRef(new Set<string>());

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const stopOnTap = listenAlarmResponses();
    const sub = Notifications.addNotificationReceivedListener((n) => {
      const d = n.request.content.data as Partial<AlarmPayload> | undefined;
      if (d?.itemId && d.title) setAlarm({ ...(d as AlarmPayload), occ: occOf(n) });
    });
    return () => {
      stopOnTap();
      sub.remove();
    };
  }, []);

  const close = () => {
    if (Platform.OS !== 'web') stopRepeats(alarm?.occ).catch(() => {});
    setAlarm(null);
  };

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
          }
        }
      }
    };
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, [kids]);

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
        <Button label={Platform.OS === 'web' ? '확인' : '확인 (그만 울리기)'} icon="checkmark" variant="light" onPress={close} style={{ marginTop: 8 }} />
      </Wash>
    </View>
  );
}
