import Constants from 'expo-constants';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, colors, IconButton, Muted, Row, Screen, SectionTitle, Snackbar, TextButton, Title } from '@woorizip/ui';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../legal';
import { ALLERGEN_LABEL } from '../recipes';
import { DISLIKES } from '../dislikes';
import { ageText, GROUP_LABEL, ageGroup, josa } from '../logic';
import { askReminderPermission, REMINDER_HOURS, remindersSupported } from '../reminders';
import { useMeal } from '../store';
import type { Allergen, Member } from '../types';

const ALLERGENS = Object.keys(ALLERGEN_LABEL) as Allergen[];

type AgeUnit = 'adult' | 'months' | 'years';

const MAX_MONTHS = 35;
const MAX_YEARS = 19;

function unitOf(m: Member): AgeUnit {
  if (m.ageMonths === undefined) return 'adult';
  return m.ageMonths < 36 ? 'months' : 'years';
}

function MemberEditor({
  member,
  onChange,
  onRemove,
}: {
  member: Member;
  onChange: (m: Member) => void;
  onRemove: () => void;
}) {
  // 단위는 입력하는 동안 고정합니다. (나이 칸에 "12"를 치다가 "1"에서 개월로 바뀌지 않도록)
  const [unit, setUnitState] = useState<AgeUnit>(() => unitOf(member));
  const ageValue =
    member.ageMonths === undefined ? '' : String(unit === 'months' ? member.ageMonths : Math.floor(member.ageMonths / 12));
  // 입력 중에는 빈 칸도 허용하고, 숫자가 들어오면 반영합니다.
  const [ageInput, setAgeInput] = useState(ageValue);
  const [hint, setHint] = useState<string | null>(null);
  const [allergyOpen, setAllergyOpen] = useState(false);
  const [dislikeOpen, setDislikeOpen] = useState(false);
  useEffect(() => setAgeInput(ageValue), [ageValue]);

  const setUnit = (u: AgeUnit) => {
    setUnitState(u);
    setHint(null);
    if (u === 'adult') onChange({ ...member, ageMonths: undefined });
    else if (u === 'months') onChange({ ...member, ageMonths: Math.min(member.ageMonths ?? 12, MAX_MONTHS) });
    else onChange({ ...member, ageMonths: Math.max(member.ageMonths ?? 7 * 12, 36) });
  };

  const setAge = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '');
    setAgeInput(digits);
    const n = parseInt(digits, 10);
    if (Number.isNaN(n)) return setHint(null);
    if (unit === 'months') {
      setHint(n > MAX_MONTHS ? `${MAX_MONTHS}개월까지 입력돼요. 3살부터는 '아이 (나이)'를 골라 주세요.` : null);
      onChange({ ...member, ageMonths: Math.min(n, MAX_MONTHS) });
    } else {
      setHint(
        n > MAX_YEARS
          ? `${MAX_YEARS}세까지 입력돼요. 성인이면 '어른'을 골라 주세요.`
          : n < 3
            ? "3살 전이면 '아기 (개월)'로 입력하는 게 더 정확해요."
            : null,
      );
      onChange({ ...member, ageMonths: Math.min(n, MAX_YEARS) * 12 });
    }
  };

  const toggleAllergy = (a: Allergen) =>
    onChange({
      ...member,
      allergies: member.allergies.includes(a) ? member.allergies.filter((x) => x !== a) : [...member.allergies, a],
    });

  const dislikes = member.dislikes ?? [];
  const toggleDislike = (k: string) =>
    onChange({ ...member, dislikes: dislikes.includes(k) ? dislikes.filter((x) => x !== k) : [...dislikes, k] });
  const shownDislikes = dislikeOpen ? DISLIKES : DISLIKES.filter((d) => dislikes.includes(d.key));

  const unitWord = unit === 'months' ? '개월' : '세';
  const shownAllergens = allergyOpen ? ALLERGENS : ALLERGENS.filter((a) => member.allergies.includes(a));

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          value={member.name}
          onChangeText={(name) => onChange({ ...member, name })}
          placeholder="이름 또는 호칭"
          placeholderTextColor="#8A7A6D"
          accessibilityLabel="이름"
          style={{ fontSize: 18, fontWeight: '700', color: colors.text, flex: 1, minWidth: 0, paddingVertical: 6 }}
        />
        <IconButton name="trash-outline" label={`${member.name || '이 가족'} 삭제`} onPress={onRemove} />
      </View>
      <Muted style={{ marginTop: 4 }}>
        {unit === 'adult' ? '어른' : `${ageText(member)} · ${GROUP_LABEL[ageGroup(member)]}`}
      </Muted>

      <Row style={{ marginTop: 12 }}>
        <Chip label="어른" selected={unit === 'adult'} onPress={() => setUnit('adult')} />
        <Chip label="아기 (개월)" selected={unit === 'months'} onPress={() => setUnit('months')} />
        <Chip label="아이 (나이)" selected={unit === 'years'} onPress={() => setUnit('years')} />
        {unit !== 'adult' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TextInput
              value={ageInput}
              onChangeText={setAge}
              keyboardType="number-pad"
              maxLength={2}
              accessibilityLabel={`${member.name || '가족'} 나이 (${unitWord})`}
              style={{
                borderWidth: 1,
                borderColor: hint ? colors.warn : colors.line,
                borderRadius: 8,
                width: 56,
                minHeight: 40,
                paddingVertical: 6,
                paddingHorizontal: 8,
                textAlign: 'center',
                fontSize: 15,
                color: colors.text,
              }}
            />
            <Text style={{ color: colors.text }}>{unitWord}</Text>
          </View>
        ) : null}
      </Row>
      {hint ? (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.warn, fontSize: 13, lineHeight: 18, marginTop: 8 }}>
          {hint}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
        <Text style={{ fontWeight: '600', color: colors.text }}>
          알레르기{' '}
          {!allergyOpen && member.allergies.length === 0 ? <Text style={{ color: colors.muted, fontWeight: '400' }}>없음</Text> : null}
        </Text>
        <TextButton
          label={allergyOpen ? '접기' : member.allergies.length ? '고치기' : '추가'}
          icon={allergyOpen ? 'chevron-up' : 'add'}
          onPress={() => setAllergyOpen((o) => !o)}
        />
      </View>
      {shownAllergens.length ? (
        <Row style={{ marginTop: 2 }}>
          {shownAllergens.map((a) => (
            <Chip
              key={a}
              label={ALLERGEN_LABEL[a]}
              tone="warn"
              selected={member.allergies.includes(a)}
              onPress={() => toggleAllergy(a)}
            />
          ))}
        </Row>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
        <Text style={{ fontWeight: '600', color: colors.text }}>
          안 먹는 음식{' '}
          {!dislikeOpen && dislikes.length === 0 ? <Text style={{ color: colors.muted, fontWeight: '400' }}>없음</Text> : null}
        </Text>
        <TextButton
          label={dislikeOpen ? '접기' : dislikes.length ? '고치기' : '추가'}
          icon={dislikeOpen ? 'chevron-up' : 'add'}
          onPress={() => setDislikeOpen((o) => !o)}
        />
      </View>
      {dislikeOpen ? <Muted style={{ marginBottom: 6 }}>고른 음식이 들어간 메뉴는 추천하지 않아요.</Muted> : null}
      {shownDislikes.length ? (
        <Row style={{ marginTop: 2 }}>
          {shownDislikes.map((d) => (
            <Chip key={d.key} label={`${d.emoji} ${d.label}`} selected={dislikes.includes(d.key)} onPress={() => toggleDislike(d.key)} />
          ))}
        </Row>
      ) : null}
    </Card>
  );
}

const same = (a: Member[], b: Member[]) => JSON.stringify(a) === JSON.stringify(b);

export function FamilyScreen() {
  const { members, setMembers } = useMeal();
  const [draft, setDraft] = useState<Member[]>(members);
  const [justSaved, setJustSaved] = useState(false);
  const [removed, setRemoved] = useState<{ member: Member; index: number } | null>(null);

  useEffect(() => setDraft(members), [members]);

  const update = (next: Member[]) => {
    setDraft(next);
    setJustSaved(false);
  };

  const named = draft.filter((m) => m.name.trim());
  const dirty = !same(named, members);
  const canSave = dirty && named.length > 0;
  const saveLabel = named.length === 0 ? '가족을 한 명 이상 넣어 주세요' : dirty ? '저장하고 식단 다시 만들기' : justSaved ? '저장했어요' : '모두 저장됨';

  return (
    <Screen
      footer={
        <>
          {removed ? (
            <Snackbar
              message={`${josa(removed.member.name.trim() || '가족', '을', '를')} 뺐어요`}
              actionLabel="되돌리기"
              onAction={() => {
                const next = [...draft];
                next.splice(Math.min(removed.index, next.length), 0, removed.member);
                update(next);
                setRemoved(null);
              }}
              onTimeout={() => setRemoved(null)}
            />
          ) : null}
          <Button
            label={saveLabel}
            icon={!dirty && justSaved ? 'checkmark-circle' : undefined}
            disabled={!canSave}
            onPress={() => {
              setMembers(named);
              setJustSaved(true);
              setRemoved(null);
            }}
          />
        </>
      }
    >
      <Title sub="나이·알레르기·안 먹는 음식에 맞춰 추천해요">우리 가족</Title>
      {draft.map((m, i) => (
        <MemberEditor
          key={m.id}
          member={m}
          onChange={(nm) => update(draft.map((x, j) => (j === i ? nm : x)))}
          onRemove={() => {
            setRemoved({ member: m, index: i });
            update(draft.filter((_, j) => j !== i));
          }}
        />
      ))}
      <Button
        label="가족 추가"
        icon="person-add-outline"
        variant="outline"
        onPress={() =>
          update([...draft, { id: `m${Date.now()}`, name: `가족 ${draft.length + 1}`, ageMonths: 7 * 12, allergies: [], dislikes: [] }])
        }
      />
      <ReminderSettings />
      <AppInfo />
    </Screen>
  );
}

/** 저녁 메뉴 알림: 켜면 정한 시각에 그날 저녁 메뉴를 알려 줍니다. 권한은 켤 때만 물어봐요. */
function ReminderSettings() {
  const { reminder, setReminder } = useMeal();
  const [denied, setDenied] = useState(false);
  const turnOn = async () => {
    const ok = await askReminderPermission();
    setDenied(!ok);
    if (ok) setReminder({ ...reminder, on: true });
  };
  return (
    <View style={{ marginTop: 40, gap: 12 }}>
      <SectionTitle>저녁 메뉴 알림</SectionTitle>
      <Muted style={{ lineHeight: 19 }}>
        매일 정한 시각에 "오늘 저녁은 ○○ 어때요?"라고 알려 드려요. 알림을 누르면 바로 레시피가 열려요.
      </Muted>
      {!remindersSupported ? (
        <Muted>알림은 휴대폰 앱에서 쓸 수 있어요.</Muted>
      ) : (
        <>
          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <Chip label="켜기" selected={reminder.on} onPress={turnOn} />
            <Chip label="끄기" selected={!reminder.on} onPress={() => setReminder({ ...reminder, on: false })} />
          </Row>
          {reminder.on ? (
            <Row style={{ gap: 8, flexWrap: 'wrap' }}>
              {REMINDER_HOURS.map((h) => (
                <Chip key={h} label={`오후 ${h - 12}시`} selected={reminder.hour === h} onPress={() => setReminder({ ...reminder, hour: h })} />
              ))}
            </Row>
          ) : null}
          {denied ? (
            <Muted style={{ color: colors.warn, lineHeight: 19 }}>
              알림이 꺼져 있어요. 휴대폰 설정 → 알림 → 우리집 식탁에서 알림을 허용해 주세요.
            </Muted>
          ) : null}
        </>
      )}
    </View>
  );
}

/** 앱 정보: 건강 안내, 약관 링크 (스토어 심사에서 앱 안에서 찾을 수 있어야 합니다) */
function AppInfo() {
  return (
    <View style={{ marginTop: 40, gap: 12 }}>
      <SectionTitle>앱 정보</SectionTitle>
      <Muted style={{ lineHeight: 19 }}>
        영양 정보는 어른 1인분 기준의 추정치이고, 레시피와 이유식 안내는 일반적인 정보예요. 알레르기가 있거나 이유식을 처음 시작한다면
        소아청소년과 의사나 영양사와 먼저 상의해 주세요. 입력한 가족 정보는 이 기기에만 저장돼요.
      </Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginLeft: -8 }}>
        <TextButton label="개인정보처리방침" onPress={() => Linking.openURL(PRIVACY_URL)} />
        <TextButton label="이용약관" onPress={() => Linking.openURL(TERMS_URL)} />
        <TextButton label="문의하기" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
        <TextButton label="사진 출처" onPress={() => router.push('/credits' as never)} />
      </View>
      <Muted>버전 {Constants.expoConfig?.version ?? ''}</Muted>
    </View>
  );
}
