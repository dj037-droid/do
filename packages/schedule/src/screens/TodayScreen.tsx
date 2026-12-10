import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dayText } from '../share';
import { Avatar, Button, Card, colors, DISPLAY, Divider, Glow, Icon, Muted, Pill, PressableScale, Screen, SectionTitle, Snackbar, type } from '../ui';
import { useKids } from '../store';
import { FEATURES } from '../features';
import { dateLabel, entriesOn, leftLabel, nextShuttle, toDateKey, WEEKDAY } from '../time';
import { dayComplete, itemsToCheck, monthBadges, monthKey, weekDays, weekKey } from '../rewards';
import { describe } from '../parse';
import { achievements, coinsEarned } from '../achievements';
import type { Item } from '../types';
import { EntryRow, SharePreview, VoicePanel, KidSwitcher } from './parts';

/** 30초마다 화면 시계를 갱신 (다음 셔틀 남은 시간) */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function TodayScreen() {
  const { child, items, done, toggleDone, removeItem, isSample, settings, caregivers, kids, bank } = useKids();
  const now = useNow();
  const today = toDateKey(now);
  const entries = entriesOn(items, today);
  const next = nextShuttle(items, now);
  const checked = done[today] ?? [];
  const complete = dayComplete(items, done, today);
  const left = itemsToCheck(items, today).filter((i) => !checked.includes(i.id)).length;
  const weekStars = weekDays(weekKey(today)).filter((k) => dayComplete(items, done, k)).length;
  const badges = monthBadges(items, done, monthKey(today), settings.goals);
  const [saved, setSaved] = useState<Item | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const ach = achievements(items, done, today);
  const waiting = Math.max(0, coinsEarned(ach.list, ach.stats) - bank.put);
  const status = complete ? '오늘 다 했어! 🎉 +1코인' : left ? `할 일 ${left}개 남았어` : '오늘은 쉬는 날';

  return (
    <Screen
      footer={
        saved ? (
          <Snackbar
            message={`저장했어요 · ${describe(saved)}`}
            actionLabel="되돌리기"
            onAction={() => {
              removeItem(saved.id);
              setSaved(null);
            }}
            onTimeout={() => setSaved(null)}
          />
        ) : null
      }
    >
      <KidSwitcher style={{ marginTop: 4 }} />
      {/* 프로필: 아바타 + 말풍선 상태 */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8 }}>
        <Avatar emoji={child.avatar ?? '🐰'} size={84} />
        <View style={{ backgroundColor: colors.card, borderRadius: 16, borderTopLeftRadius: 4, paddingHorizontal: 12, paddingVertical: 8, marginTop: 10, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{status}</Text>
        </View>
      </View>
      <Text style={[type.display, { marginTop: 12 }]} accessibilityRole="header">
        {child.name}의 오늘
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
        <Text style={[type.body, { color: colors.muted }]}>
          만 {child.ageYears}세 · {Number(today.slice(5, 7))}월 {Number(today.slice(8))}일 {WEEKDAY[now.getDay()]}요일
        </Text>
        {FEATURES.rewards ? (
          <>
            <Pill>⭐ {weekStars}</Pill>
            <Pill>🏅 {badges}</Pill>
          </>
        ) : null}
      </View>
      {isSample ? (
        <Pressable
          onPress={() => router.push('/welcome?step=1' as never)}
          accessibilityRole="button"
          style={({ pressed }) => [{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line }, pressed && { opacity: 0.8 }]}
        >
          <Text style={{ fontSize: 22 }}>✏️</Text>
          <View style={{ flex: 1 }}>
            <Text style={type.label}>지금은 샘플 일정이에요</Text>
            <Muted>눌러서 우리 아이로 시작하기</Muted>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ) : null}

      {/* 도전·코인 줄 */}
      <Pressable
        onPress={() => router.push('/challenge' as never)}
        accessibilityRole="link"
        accessibilityLabel={`코인 ${bank.save + bank.spend + bank.share}개${waiting ? `, 나눌 코인 ${waiting}개` : ''}. 도전 보기`}
        style={({ pressed }) => [{ marginTop: 18 }, pressed && { opacity: 0.8 }]}
      >
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 0 }}>
          <View style={{ flex: 1 }}>
            <Text style={type.label}>{waiting ? `🪙 ${waiting}코인을 통에 넣어 주세요` : '내 도전'}</Text>
            {ach.next ? (
              <Muted numberOfLines={1}>
                다음 {ach.next.emoji} {ach.next.title} · {ach.next.now}/{ach.next.goal}
              </Muted>
            ) : null}
          </View>
          <Pill tone="gold">🐷 {bank.save}</Pill>
          <Icon name="chevron-forward" size={16} color={colors.muted} />
        </Card>
      </Pressable>

      {/* 별 잔액 줄 */}
      {FEATURES.rewards ? (
      <Pressable
        onPress={() => router.push('/stickers' as never)}
        accessibilityRole="link"
        accessibilityLabel={`이번 주 별 ${weekStars}개, 칭찬 스티커 보기`}
        style={({ pressed }) => [{ marginTop: 18 }, pressed && { opacity: 0.8 }]}
      >
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 0 }}>
          <Text style={[type.label, { flex: 1 }]}>이번 주 칭찬 별</Text>
          <Pill tone="gold">
            ⭐ {weekStars} / {settings.goals.weekGoal}
          </Pill>
          <Icon name="chevron-forward" size={16} color={colors.muted} />
        </Card>
      </Pressable>
      ) : null}

      {/* 다음 셔틀: 가장 놓치기 쉬운 것 */}
      {next ? (
        <Glow tone="blue" style={{ marginTop: 12, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="bus" size={16} color="#fff" />
            <Text style={[type.label, { color: '#fff' }]}>
              다음 셔틀 · {next.dateKey === today ? leftLabel(next.minutesLeft) : dateLabel(next.dateKey)}
            </Text>
          </View>
          <Text style={{ fontFamily: DISPLAY, fontSize: 48, lineHeight: 58, color: '#fff' }}>{next.entry.time}</Text>
          <Text style={{ fontFamily: DISPLAY, fontSize: 21, lineHeight: 28, color: '#fff' }}>
            {next.entry.item.title} {next.entry.role === 'pickup' ? '타러 가기' : '내리는 곳 마중'}
          </Text>
          <Text style={[type.body, { color: '#fff' }]}>
            {(next.entry.role === 'pickup' ? next.entry.item.shuttle?.pickupPlace : next.entry.item.shuttle?.dropPlace) ?? '장소 미정'}
            {next.entry.item.shuttle?.bus ? ` · ${next.entry.item.shuttle.bus}` : ''}
            {next.entry.item.shuttle?.phone ? ` · ${next.entry.item.shuttle.phone}` : ''}
          </Text>
        </Glow>
      ) : null}

      {/* 엄마 아빠가 없는 날: 아이 혼자 보는 화면 */}
      <PressableScale
        onPress={() => router.push('/solo' as never)}
        accessibilityRole="link"
        accessibilityLabel="혼자서도 척척 모드 열기"
        scaleTo={0.98}
        style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 16 }}
      >
        <Text style={{ fontSize: 34 }}>🦸</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.label}>혼자서도 척척</Text>
          <Text style={type.caption}>엄마 아빠가 없는 날에도 지금 할 일과 챙길 것을 크게 보고 혼자 하나씩 해요</Text>
        </View>
        <Icon name="chevron-forward" size={18} color={colors.muted} />
      </PressableScale>

      <SectionTitle>말로 등록하기</SectionTitle>
      <VoicePanel onSaved={setSaved} />

      <SectionTitle right={complete ? <Pill tone="gold">⭐ 완료</Pill> : null}>오늘 할 일</SectionTitle>
      {entries.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {entries.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow entry={e} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(today, e.item.id)} dateKey={today} />
            </React.Fragment>
          ))}
        </Card>
      ) : (
        <Muted>오늘은 정해진 일정이 없어요. 위에서 말로 추가해 보세요.</Muted>
      )}
      <Muted style={{ marginTop: 4 }}>동그라미를 누르면 완료 체크. 노란 이름표를 누르면 배웅·마중 담당을 바꿀 수 있어요.</Muted>
      {entries.length ? (
        <Button label="오늘 일정 가족에게 보내기" icon="share-social" variant="outline" onPress={() => setShareMsg(dayText(kids, caregivers, today))} style={{ marginTop: 12 }} />
      ) : null}
      <SharePreview text={shareMsg} title="오늘 일정 보내기" onClose={() => setShareMsg(null)} />
    </Screen>
  );
}
