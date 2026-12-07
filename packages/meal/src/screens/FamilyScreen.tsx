import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, colors, IconButton, Muted, Row, Screen, Title } from '@woorizip/ui';
import { ALLERGEN_LABEL } from '../recipes';
import { ageText, GROUP_LABEL, ageGroup } from '../logic';
import { useMeal } from '../store';
import type { Allergen, Member } from '../types';

const ALLERGENS = Object.keys(ALLERGEN_LABEL) as Allergen[];

type AgeUnit = 'adult' | 'months' | 'years';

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
  const unit = unitOf(member);
  const ageValue =
    member.ageMonths === undefined ? '' : String(unit === 'months' ? member.ageMonths : Math.floor(member.ageMonths / 12));
  // 입력 중에는 빈 칸도 허용하고, 숫자가 들어오면 반영합니다.
  const [ageInput, setAgeInput] = useState(ageValue);
  useEffect(() => setAgeInput(ageValue), [ageValue]);

  const setUnit = (u: AgeUnit) => {
    if (u === 'adult') onChange({ ...member, ageMonths: undefined });
    else if (u === 'months') onChange({ ...member, ageMonths: Math.min(member.ageMonths ?? 12, 35) });
    else onChange({ ...member, ageMonths: Math.max(member.ageMonths ?? 7 * 12, 36) });
  };

  const setAge = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '');
    setAgeInput(digits);
    const n = parseInt(digits, 10);
    if (Number.isNaN(n)) return;
    onChange({ ...member, ageMonths: unit === 'months' ? Math.min(n, 35) : Math.min(n, 19) * 12 });
  };

  const toggleAllergy = (a: Allergen) =>
    onChange({
      ...member,
      allergies: member.allergies.includes(a) ? member.allergies.filter((x) => x !== a) : [...member.allergies, a],
    });

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          value={member.name}
          onChangeText={(name) => onChange({ ...member, name })}
          placeholder="이름 또는 호칭"
          accessibilityLabel="이름"
          style={{ fontSize: 18, fontWeight: '700', color: colors.text, flex: 1, minWidth: 0, paddingVertical: 6 }}
        />
        <IconButton name="trash-outline" label={`${member.name} 삭제`} onPress={onRemove} />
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
              style={{
                borderWidth: 1,
                borderColor: colors.line,
                borderRadius: 8,
                width: 56,
                paddingVertical: 6,
                paddingHorizontal: 8,
                textAlign: 'center',
                color: colors.text,
              }}
            />
            <Text style={{ color: colors.text }}>{unit === 'months' ? '개월' : '세'}</Text>
          </View>
        ) : null}
      </Row>

      <Text style={{ marginTop: 14, marginBottom: 8, fontWeight: '600', color: colors.text }}>알레르기</Text>
      <Row>
        {ALLERGENS.map((a) => (
          <Chip
            key={a}
            label={ALLERGEN_LABEL[a]}
            tone="warn"
            selected={member.allergies.includes(a)}
            onPress={() => toggleAllergy(a)}
          />
        ))}
      </Row>
    </Card>
  );
}

export function FamilyScreen() {
  const { members, setMembers } = useMeal();
  const [draft, setDraft] = useState<Member[]>(members);
  const [saved, setSaved] = useState(false);

  useEffect(() => setDraft(members), [members]);

  const update = (next: Member[]) => {
    setDraft(next);
    setSaved(false);
  };

  return (
    <Screen>
      <Title sub="나이와 알레르기에 맞춰 메뉴를 추천해요">우리 가족</Title>
      {draft.map((m, i) => (
        <MemberEditor
          key={m.id}
          member={m}
          onChange={(nm) => update(draft.map((x, j) => (j === i ? nm : x)))}
          onRemove={() => update(draft.filter((_, j) => j !== i))}
        />
      ))}
      <Button
        label="가족 추가"
        icon="person-add-outline"
        variant="outline"
        onPress={() =>
          update([...draft, { id: `m${Date.now()}`, name: `가족 ${draft.length + 1}`, ageMonths: 7 * 12, allergies: [] }])
        }
      />
      <Button
        label={saved ? '저장했어요' : '저장하고 식단 다시 만들기'}
        icon={saved ? 'checkmark-circle' : undefined}
        onPress={() => {
          setMembers(draft.filter((m) => m.name.trim()));
          setSaved(true);
        }}
        style={{ marginTop: 12 }}
      />
    </Screen>
  );
}
