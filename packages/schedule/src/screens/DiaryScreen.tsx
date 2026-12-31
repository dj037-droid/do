import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Avatar, Card, colors, Icon, Muted, Screen, SectionTitle, type, Text } from '../ui';
import { messagesOf, useKids, type DayNote } from '../store';
import { WEEKDAY } from '../time';
import { MOODS } from './KidScreen';

const hasParent = (n: DayNote) => messagesOf(n).length > 0;
const hasWords = (n?: DayNote) => !!(n && (hasParent(n) || n.kid?.trim() || n.mood !== undefined));

/** 'YYYY-MM-DD' → '12월 21일 (월)' */
function dayLabel(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 (${WEEKDAY[new Date(y, m - 1, d).getDay()]})`;
}

/**
 * 우리의 교환일기: 아이 화면에서 남긴 마음 메시지, 아이 한마디, 기분을 날짜별로 모아 봐요.
 * 새 기록이 위에 오고, 달마다 나눠요. 기록은 이 휴대폰에만 있어요.
 */
export function DiaryScreen() {
  const { child, diary, account, link } = useKids();
  const days = Object.keys(diary)
    .filter((k) => hasWords(diary[k]))
    .sort()
    .reverse();
  const both = days.filter((k) => hasParent(diary[k]) && diary[k].kid?.trim()).length;

  // 달마다 묶기
  const months: { key: string; days: string[] }[] = [];
  for (const d of days) {
    const mk = d.slice(0, 7);
    if (months[months.length - 1]?.key !== mk) months.push({ key: mk, days: [] });
    months[months.length - 1].days.push(d);
  }

  return (
    <Screen noTabs>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))}
        accessibilityRole="button"
        accessibilityLabel="돌아가기"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44, marginTop: 4 }}
      >
        <Icon name="chevron-back" size={20} color={colors.text} />
        <Text style={[type.caption, { color: colors.text, fontWeight: '700' }]}>돌아가기</Text>
      </Pressable>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
        <Avatar emoji={child.avatar ?? '🐰'} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={type.caption}>가족과 {child.name}의</Text>
          <Text style={[type.display, { marginTop: 2 }]} accessibilityRole="header">
            우리의 교환일기
          </Text>
        </View>
      </View>

      {days.length ? (
        <Card style={{ marginTop: 16, flexDirection: 'row', gap: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7E3DB' }}>
          <View style={{ flex: 1 }}>
            <Text style={[type.caption, { color: '#2F5D8C' }]}>함께 남긴 날</Text>
            <Text style={[type.display, type.num, { color: "#22252B" }]}>{days.length}일</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type.caption, { color: '#2F5D8C' }]}>서로 주고받은 날</Text>
            <Text style={[type.display, type.num, { color: "#22252B" }]}>{both}일</Text>
          </View>
        </Card>
      ) : (
        <Card style={{ marginTop: 16, gap: 8, alignItems: 'center', paddingVertical: 28 }}>
          <Icon name="mail-outline" size={36} color={colors.primary} />
          <Text style={type.label}>아직 쓴 일기가 없어요</Text>
          <Muted style={{ textAlign: 'center' }}>아이 화면에서 마음 메시지와 나의 한마디를 남기면{'\n'}여기에 날짜별로 차곡차곡 모여요.</Muted>
          <Pressable onPress={() => router.push('/kid' as never)} accessibilityRole="button" style={{ marginTop: 6, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, backgroundColor: colors.ink }}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>오늘 한마디 쓰러 가기</Text>
          </Pressable>
        </Card>
      )}

      {months.map((m) => (
        <View key={m.key}>
          <SectionTitle>
            {Number(m.key.slice(0, 4))}년 {Number(m.key.slice(5))}월
          </SectionTitle>
          <View style={{ gap: 10 }}>
            {m.days.map((d) => {
              const n = diary[d];
              const mood = n.mood !== undefined ? MOODS[n.mood] : undefined;
              return (
                <Card key={d} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={[type.label, type.num]}>{dayLabel(d)}</Text>
                    {mood ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLabel={`기분: ${mood.label}`}>
                        <Text style={{ fontSize: 20, lineHeight: 28 }}>{mood.emoji}</Text>
                        <Text style={type.caption}>{mood.label}</Text>
                      </View>
                    ) : null}
                  </View>
                  {messagesOf(n).map((m) => (
                    <View key={m.who || 'old'} style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 12, gap: 2 }}>
                      <Text style={[type.caption, { color: '#2F5D8C', fontWeight: '700' }]}>{m.who || '마음 메시지'}</Text>
                      <Text style={{ fontSize: 16, lineHeight: 24, color: colors.ink }}>{m.text}</Text>
                    </View>
                  ))}
                  {n.kid?.trim() ? (
                    <View style={{ backgroundColor: '#E9EEF4', borderRadius: 14, padding: 12, gap: 2, marginLeft: hasParent(n) ? 24 : 0 }}>
                      <Text style={[type.caption, { color: '#2850A8', fontWeight: '700' }]}>{child.name}</Text>
                      <Text style={{ fontSize: 16, lineHeight: 24, color: colors.ink }}>{n.kid}</Text>
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        </View>
      ))}

      <Muted style={{ marginTop: 16, fontSize: 12 }}>
        {link
          ? '연결된 가족 기기에서도 함께 보여요.'
          : account
          ? '계정에 함께 백업돼요. 휴대폰을 바꿔도 이어서 볼 수 있어요.'
          : '지금은 이 휴대폰에만 저장돼요. 설정 → 계정 · 백업에서 계정을 만들면 폰을 바꿔도 교환일기가 남아요.'}
      </Muted>
    </Screen>
  );
}
