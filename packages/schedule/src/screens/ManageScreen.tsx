import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  colors,
  Divider,
  Icon,
  IconButton,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Title,
  type,
} from "../ui";
import { notificationPermission } from "../notify";
import { CARE_EMOJIS, honor } from "../care";
import { caregiverWeekText } from "../share";
import { KidSwitcher, SharePreview } from "./parts";
import { RuleLadder } from "./StickerScreen";
import { FEATURES } from "../features";
import { useKids } from "../store";
import { daysLabel, KIND_LABEL, toMin } from "../time";
import type { Caregiver, Item, PayRule } from "../types";
import { uid } from "../store";

const AVATARS = ["🐰", "🐯", "🦊", "🐼", "🦄", "🐶", "🐱", "🦖"];

/** 부모님 확인: 아이가 설정을 바꾸지 않도록 간단한 덧셈을 물어봅니다. */
export function ParentGate({ onPass }: { onPass: () => void }) {
  const [a, b] = useMemo(
    () => [
      6 + Math.floor(Math.random() * 7),
      5 + Math.floor(Math.random() * 8),
    ],
    [],
  );
  const [v, setV] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <Card style={{ gap: 12 }}>
      <Text style={type.title}>부모님 확인</Text>
      <Text style={type.body}>
        {a} + {b} = ?
      </Text>
      <TextInput
        value={v}
        onChangeText={(t) => (setV(t.replace(/[^0-9]/g, "")), setWrong(false))}
        keyboardType="number-pad"
        accessibilityLabel="덧셈 답"
        style={{
          minHeight: 48,
          borderWidth: 1,
          borderColor: wrong ? colors.warn : colors.ink,
          borderRadius: 8,
          paddingHorizontal: 14,
          fontSize: 18,
          color: colors.ink,
        }}
      />
      {wrong ? (
        <Text style={{ color: colors.warn, fontSize: 13 }}>
          다시 계산해 주세요.
        </Text>
      ) : null}
      <Button
        label="확인"
        onPress={() => (Number(v) === a + b ? onPass() : setWrong(true))}
      />
    </Card>
  );
}

function ItemRow({ item }: { item: Item }) {
  const s = item.shuttle;
  return (
    <Pressable
      onPress={() => router.push(`/item/${item.id}` as never)}
      accessibilityRole="link"
      accessibilityLabel={`${item.title} 고치기`}
      style={({ pressed }) => [
        { paddingVertical: 12, gap: 3 },
        pressed && { opacity: 0.6 },
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={[type.title, { fontSize: 19, flex: 1 }]}>
          {item.title}
        </Text>
        <Icon name="chevron-forward" size={16} color={colors.muted} />
      </View>
      <Text style={type.body}>
        {item.days.length ? daysLabel(item.days) : item.date} · {item.start}
        {item.end ? `~${item.end}` : ""}
        {item.place ? ` · ${item.place}` : ""}
      </Text>
      {item.memo ? <Muted>{item.memo}</Muted> : null}
      {s && (s.pickupTime || s.dropTime) ? (
        <Muted>
          🚌 {s.pickupTime ? `승차 ${s.pickupTime} ${s.pickupPlace ?? ""}` : ""}
          {s.dropTime ? ` · 하차 ${s.dropTime} ${s.dropPlace ?? ""}` : ""}
          {s.bus ? ` · ${s.bus}` : ""}
          {s.phone ? ` · ${s.phone}` : ""}
        </Muted>
      ) : null}
    </Pressable>
  );
}

function ListCard({ items }: { items: Item[] }) {
  if (!items.length) return <Muted>아직 없어요.</Muted>;
  return (
    <Card style={{ paddingVertical: 4 }}>
      {items.map((it, i) => (
        <React.Fragment key={it.id}>
          {i > 0 ? <Divider /> : null}
          <ItemRow item={it} />
        </React.Fragment>
      ))}
    </Card>
  );
}

/** 함께 돌보는 사람 한 줄: 이름·그림·전화, 이번 주 맡은 일 보내기 */
function CaregiverRow({
  c,
  onChange,
  onRemove,
  onShare,
}: {
  c: Caregiver;
  onChange: (c: Caregiver) => void;
  onRemove: () => void;
  onShare: () => void;
}) {
  const [pick, setPick] = useState(false);
  return (
    <View style={{ gap: 8, paddingVertical: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Pressable
          onPress={() => setPick((x) => !x)}
          accessibilityRole="button"
          accessibilityLabel={`${c.name} 그림 바꾸기`}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
          }}
        >
          <Text style={{ fontSize: 28 }}>{c.emoji}</Text>
        </Pressable>
        <TextInput
          value={c.name}
          onChangeText={(name) => onChange({ ...c, name })}
          accessibilityLabel="이름"
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 18,
            fontWeight: "700",
            color: colors.ink,
            paddingVertical: 4,
          }}
        />
        <IconButton
          name="share-social-outline"
          label={`${honor(c.name)}께 이번 주 맡은 일 보내기`}
          onPress={onShare}
          color={colors.primary}
        />
        <IconButton name="close" label={`${c.name} 빼기`} onPress={onRemove} />
      </View>
      <TextInput
        value={c.phone ?? ""}
        onChangeText={(phone) => onChange({ ...c, phone: phone || undefined })}
        placeholder="전화번호 (아이가 눌러서 걸 수 있어요)"
        placeholderTextColor={colors.muted}
        keyboardType="phone-pad"
        accessibilityLabel={`${c.name} 전화번호`}
        style={{
          minHeight: 44,
          minWidth: 0,
          borderWidth: 1,
          borderColor: colors.line,
          borderRadius: 8,
          paddingHorizontal: 12,
          fontSize: 15,
          color: colors.ink,
          backgroundColor: colors.card,
        }}
      />
      {pick ? (
        <Row>
          {CARE_EMOJIS.map((e) => (
            <Pressable
              key={e}
              onPress={() => (onChange({ ...c, emoji: e }), setPick(false))}
              accessibilityRole="radio"
              accessibilityState={{ selected: c.emoji === e }}
              accessibilityLabel={`그림 ${e}`}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface,
                borderWidth: 2,
                borderColor: c.emoji === e ? colors.primary : "transparent",
              }}
            >
              <Text style={{ fontSize: 20 }}>{e}</Text>
            </Pressable>
          ))}
        </Row>
      ) : null}
    </View>
  );
}

function MoneyChips({
  label,
  value,
  options,
  onPick,
  unit = "원",
}: {
  label: string;
  value: number;
  options: number[];
  onPick: (n: number) => void;
  unit?: string;
}) {
  return (
    <>
      <Text style={type.label}>{label}</Text>
      <Row>
        {options.map((n) => (
          <Chip
            key={n}
            label={`${n.toLocaleString("ko-KR")}${unit}`}
            selected={value === n}
            onPress={() => onPick(n)}
          />
        ))}
      </Row>
    </>
  );
}

function WishEditor({
  label,
  list,
  onChange,
}: {
  label: string;
  list: string[];
  onChange: (l: string[]) => void;
}) {
  const [v, setV] = useState("");
  return (
    <View style={{ gap: 8 }}>
      <Text style={type.label}>{label}</Text>
      {list.map((w, i) => (
        <View
          key={`${w}${i}`}
          style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
        >
          <Text style={[type.body, { flex: 1 }]}>{w}</Text>
          <IconButton
            name="close"
            label={`${w} 지우기`}
            onPress={() => onChange(list.filter((_, j) => j !== i))}
          />
        </View>
      ))}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={v}
          onChangeText={setV}
          placeholder="소원 추가"
          placeholderTextColor={colors.muted}
          accessibilityLabel={`${label} 추가`}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 44,
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: 8,
            paddingHorizontal: 12,
            fontSize: 15,
            color: colors.ink,
            backgroundColor: colors.card,
          }}
        />
        <Button
          label="추가"
          variant="outline"
          onPress={() => v.trim() && (onChange([...list, v.trim()]), setV(""))}
          style={{ minHeight: 44, paddingHorizontal: 16 }}
        />
      </View>
    </View>
  );
}

export function ManageScreen() {
  const {
    child,
    setChild,
    items,
    wishes,
    setWishes,
    settings,
    setSettings,
    caregivers,
    setCaregivers,
    duty,
    parentOk,
    passParent,
    kids,
    activeId,
    removeKid,
  } = useKids();
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<{
    title: string;
    text: string;
  } | null>(null);
  const setPay = (p: Partial<PayRule>) =>
    setSettings({ ...settings, pay: { ...settings.pay, ...p } });
  const [perm, setPerm] = useState<string | null>(null);
  const byStart = (a: Item, b: Item) => toMin(a.start) - toMin(b.start);
  const academies = items.filter((i) => i.kind === "academy").sort(byStart);
  const studyAm = items
    .filter((i) => i.kind === "study" && toMin(i.start) < 720)
    .sort(byStart);
  const studyPm = items
    .filter((i) => i.kind === "study" && toMin(i.start) >= 720)
    .sort(byStart);
  const others = items
    .filter((i) => i.kind === "kinder" || i.kind === "other")
    .sort(byStart);

  if (!parentOk) {
    return (
      <Screen>
        <Title sub="학원·셔틀·학습 일정과 함께 돌보는 사람을 정하는 곳이에요">
          관리
        </Title>
        <ParentGate onPass={passParent} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Title sub="눌러서 고치고, 아래 버튼으로 새 일정을 넣어요">관리</Title>
      <Button
        label="일정 추가"
        icon="add"
        onPress={() => router.push("/item/new" as never)}
      />


      <SectionTitle
        right={
          <Button
            label="아이 추가"
            icon="add"
            variant="outline"
            onPress={() => router.push("/welcome?step=1&add=1" as never)}
            style={{ minHeight: 40, paddingHorizontal: 14 }}
          />
        }
      >
        {kids.length > 1 ? `아이 ${kids.length}명` : "아이"}
      </SectionTitle>
      <KidSwitcher />
      <Card style={{ gap: 10 }}>
        <TextInput
          value={child.name}
          onChangeText={(name) => setChild({ ...child, name })}
          accessibilityLabel="아이 이름"
          style={{
            fontSize: 20,
            fontWeight: "700",
            color: colors.ink,
            paddingVertical: 4,
          }}
        />
        <Row>
          {AVATARS.map((e) => (
            <Pressable
              key={e}
              onPress={() => setChild({ ...child, avatar: e })}
              accessibilityRole="radio"
              accessibilityState={{ selected: (child.avatar ?? "🐰") === e }}
              accessibilityLabel={`프로필 그림 ${e}`}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface,
                borderWidth: 2,
                borderColor:
                  (child.avatar ?? "🐰") === e ? colors.primary : "transparent",
              }}
            >
              <Text style={{ fontSize: 26 }}>{e}</Text>
            </Pressable>
          ))}
        </Row>
        <Row>
          {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((y) => (
            <Chip
              key={y}
              label={`${y}세`}
              selected={child.ageYears === y}
              onPress={() => setChild({ ...child, ageYears: y })}
            />
          ))}
        </Row>
        {kids.length > 1 ? (
          <Button
            label={confirmRemove === activeId ? `정말 ${child.name}의 일정을 모두 지울까요? 한 번 더 누르세요` : `${child.name} 지우기`}
            variant="outline"
            onPress={() => {
              if (confirmRemove === activeId) {
                removeKid(activeId);
                setConfirmRemove(null);
              } else setConfirmRemove(activeId);
            }}
            style={{ minHeight: 44 }}
          />
        ) : null}
      </Card>

      <SectionTitle>함께 돌보는 사람</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {caregivers.map((c, i) => (
          <React.Fragment key={c.id}>
            {i > 0 ? <Divider /> : null}
            <CaregiverRow
              c={c}
              onChange={(n) =>
                setCaregivers(caregivers.map((x) => (x.id === c.id ? n : x)))
              }
              onRemove={() =>
                setCaregivers(caregivers.filter((x) => x.id !== c.id))
              }
              onShare={() =>
                setShareMsg({
                  title: `${honor(c.name)}께 이번 주 부탁 보내기`,
                  text: caregiverWeekText(kids, caregivers, c),
                })
              }
            />
          </React.Fragment>
        ))}
        <View style={{ paddingVertical: 10 }}>
          <Button
            label="돌봐 주는 사람 추가"
            icon="person-add"
            variant="outline"
            onPress={() =>
              setCaregivers([
                ...caregivers,
                { id: uid(), name: "도우미님", emoji: "🧑" },
              ])
            }
          />
        </View>
      </Card>
      <SharePreview
        text={shareMsg?.text ?? null}
        title={shareMsg?.title ?? ""}
        onClose={() => setShareMsg(null)}
      />
      <Muted>
        ‘오늘’·‘일주일’ 화면의 노란 이름표를 눌러 누가 셔틀 배웅·마중을 맡을지
        정해요. 공유 버튼으로 그분이 맡은 이번 주 일정을 카톡·문자로 보내요.
      </Muted>

      <SectionTitle>유치원 · 기타</SectionTitle>
      <ListCard items={others} />
      <SectionTitle>학원 · 셔틀</SectionTitle>
      <ListCard items={academies} />
      <SectionTitle>오전 학습</SectionTitle>
      <ListCard items={studyAm} />
      <SectionTitle>오후 학습</SectionTitle>
      <ListCard items={studyPm} />

      {FEATURES.rewards ? (
        <>
      <SectionTitle>칭찬 규칙</SectionTitle>
      <Muted style={{ marginBottom: 10 }}>아이 화면에는 아래처럼 그림 순서로 보여요. ‘읽어 주기’를 누르면 소리로도 들려줘요.</Muted>
      <RuleLadder weekGoal={settings.goals.weekGoal} monthGoal={settings.goals.monthGoal} perStar={settings.pay.perStar} />
      <Card style={{ gap: 10 }}>
        <Text style={type.label}>⭐ 별 몇 개 모으면 🏅 메달?</Text>
        <Row>
          {[3, 4, 5, 6, 7].map((n) => (
            <Chip
              key={n}
              label={`${n}개`}
              selected={settings.goals.weekGoal === n}
              onPress={() =>
                setSettings({
                  ...settings,
                  goals: { ...settings.goals, weekGoal: n },
                })
              }
            />
          ))}
        </Row>
        <Text style={type.label}>🏅 메달 몇 개 모으면 🏆 트로피?</Text>
        <Row>
          {[2, 3, 4].map((n) => (
            <Chip
              key={n}
              label={`${n}개`}
              selected={settings.goals.monthGoal === n}
              onPress={() =>
                setSettings({
                  ...settings,
                  goals: { ...settings.goals, monthGoal: n },
                })
              }
            />
          ))}
        </Row>
      </Card>

      <SectionTitle>칭찬 월급</SectionTitle>
      <Card style={{ gap: 10 }}>
        <MoneyChips
          label="⭐ 별 하나에"
          value={settings.pay.perStar}
          options={[300, 500, 1000]}
          onPick={(perStar) => setPay({ perStar })}
        />
        <MoneyChips
          label="🏅 메달 하나에"
          value={settings.pay.perMedal}
          options={[1000, 2000, 3000]}
          onPick={(perMedal) => setPay({ perMedal })}
        />
        <MoneyChips
          label="🏆 트로피 하나에"
          value={settings.pay.monthBonus}
          options={[5000, 10000, 20000, 30000]}
          onPick={(monthBonus) => setPay({ monthBonus })}
        />
        <MoneyChips
          label="🐷 월급 중 모으기 (저금통)"
          value={settings.pay.savePct}
          options={[30, 40, 50, 60]}
          unit="%"
          onPick={(savePct) => setPay({ savePct, investPct: Math.min(settings.pay.investPct, 100 - savePct) })}
        />
        <MoneyChips
          label="🌱 월급 중 투자해 보기 (회사 공부)"
          value={settings.pay.investPct}
          options={[0, 10, 20, 30].filter((n) => n <= 100 - settings.pay.savePct)}
          unit="%"
          onPick={(investPct) => setPay({ investPct })}
        />
        <Muted>
          나머지 {100 - settings.pay.savePct - settings.pay.investPct}%는 🍭 쓰기예요. 매달 1일이 월급날이고, 실제 돈은 부모님이 주세요.
          ‘투자해 보기’는 좋아하는 회사를 골라 이유를 적는 연습이에요. 실제로 주식을 사는 것은 선택이고, 원금보다 줄어들 수 있어요.
        </Muted>
      </Card>

      <SectionTitle>소원 목록</SectionTitle>
      <Card style={{ gap: 16 }}>
        <WishEditor
          label="🏅 작은 소원 (주간)"
          list={wishes.small}
          onChange={(small) => setWishes({ ...wishes, small })}
        />
        <Divider />
        <WishEditor
          label="🏆 큰 소원 (한 달)"
          list={wishes.big}
          onChange={(big) => setWishes({ ...wishes, big })}
        />
      </Card>

        </>
      ) : null}

      <SectionTitle>알림 · 소리</SectionTitle>
      <Card style={{ gap: 10 }}>
        <Row>
          <Chip
            label="음성으로 읽어 주기"
            selected={settings.speak}
            onPress={() => setSettings({ ...settings, speak: !settings.speak })}
          />
        </Row>
        {Platform.OS === "web" ? (
          <Muted>
            웹 미리보기에서는 앱이 열려 있을 때만 화면으로 알려 드려요. 휴대폰
            앱에서는 꺼져 있어도 알람이 울려요.
          </Muted>
        ) : (
          <>
            <Button
              label="알림 허용하기"
              variant="outline"
              onPress={async () => setPerm(await notificationPermission(true))}
            />
            {perm ? (
              <Muted>
                {perm === "granted"
                  ? "알림이 켜졌어요. 셔틀·학습 전에 알려 드려요."
                  : "알림이 꺼져 있어요. 휴대폰 설정에서 켜 주세요."}
              </Muted>
            ) : null}
          </>
        )}
      </Card>
      <Muted style={{ marginTop: 12 }}>
        {KIND_LABEL.academy}·학습 일정은 모두 이 기기에 저장돼요.
      </Muted>
    </Screen>
  );
}
