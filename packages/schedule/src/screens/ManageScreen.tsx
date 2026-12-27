import { router } from "expo-router";
import React, { useRef, useState } from "react";
import { Animated, Linking, PanResponder, Platform, Pressable, TextInput, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  colors,
  Divider,
  Icon,
  IconButton,
  Muted,
  Text,
  Row,
  Screen,
  SectionTitle,
  Title,
  type,
} from "../ui";
import { notificationPermission, testAlarm } from "../notify";
import { KidSwitcher } from "./parts";
import { FamilyShareCard } from "./FamilyShare";
import { AccountCard } from "./Account";
import { RuleLadder } from "./StickerScreen";
import { FEATURES } from "../features";
import { useKids } from "../store";
import { AGES, ageLabel, daysLabel, KIND_LABEL, toMin, whenLabel } from "../time";
import type { Item, PayRule } from "../types";

const AVATARS = ["🐰", "🐯", "🦊", "🐼", "🦄", "🐶", "🐱", "🦖"];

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
        <Text style={[type.label, { fontSize: 16, flex: 1 }]}>
          {item.title}
        </Text>
        <Icon name="chevron-forward" size={16} color={colors.muted} />
      </View>
      <Text style={[type.body, { color: colors.muted, fontSize: 14 }]}>
        {item.days.length && !item.until && !item.from ? daysLabel(item.days) : whenLabel(item)} · {item.start || '시간 자유'}
        {item.end ? `~${item.end}` : ""}
        {item.place ? ` · ${item.place}` : ""}
      </Text>
      {item.memo ? <Muted>{item.memo}</Muted> : null}
      {s && (s.pickupTime || s.dropTime) ? (
        <Muted>
          셔틀 · {s.pickupTime ? `승차 ${s.pickupTime} ${s.pickupPlace ?? ""}` : ""}
          {s.dropTime ? ` · 하차 ${s.dropTime} ${s.dropPlace ?? ""}` : ""}
          {s.bus ? ` · ${s.bus}` : ""}
          {s.phone ? ` · ${s.phone}` : ""}
        </Muted>
      ) : null}
    </Pressable>
  );
}

/** 순서를 정하지 않은 일정: 매주(첫 요일 월→일, 시간) → 매달(첫 날짜) → 하루만(날짜) */
function defaultRank(i: Item): string {
  const t = String(toMin(i.start)).padStart(4, "0");
  if (i.days.length) return `0${Math.min(...i.days.map((d) => (d + 6) % 7))}${t}`;
  if (i.monthDays?.length) return `1${String(Math.min(...i.monthDays)).padStart(2, "0")}${t}`;
  return `2${i.date ?? ""}${t}`;
}
/** 엄마가 끌어서 정한 순서가 먼저, 새로 넣은 일정(순서 없음)은 그 아래에 요일·시간 순서로 */
export const byListOrder = (a: Item, b: Item) =>
  (a.order ?? 1e9) - (b.order ?? 1e9) || defaultRank(a).localeCompare(defaultRank(b));

/**
 * 묶음 하나의 일정 목록. 왼쪽 ≡ 손잡이를 누른 채 위아래로 끌면 순서가 바뀌어요(같은 묶음 안에서만).
 * 끄는 동안에는 화면 스크롤을 멈춰요(onDrag).
 */
function ListCard({ items, onDrag }: { items: Item[]; onDrag: (on: boolean) => void }) {
  const { reorderItems } = useKids();
  const heights = useRef<number[]>([]);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const dy = useRef(new Animated.Value(0)).current;
  const live = useRef({ from: -1, to: -1 });
  const ids = useRef<string[]>([]);
  ids.current = items.map((i) => i.id);
  // 끄는 도중 화면이 다시 그려져도 손잡이가 그대로 이어지게, 손잡이와 최신 값은 ref에 둬요
  const latest = useRef({ reorderItems, onDrag });
  latest.current = { reorderItems, onDrag };
  const pans = useRef<ReturnType<typeof PanResponder.create>[]>([]);

  const targetOf = (from: number, moved: number) => {
    let to = from;
    let rest = moved;
    if (rest > 0) {
      while (to < ids.current.length - 1 && rest > (heights.current[to + 1] ?? 60) / 2) {
        rest -= heights.current[to + 1] ?? 60;
        to++;
      }
    } else {
      while (to > 0 && -rest > (heights.current[to - 1] ?? 60) / 2) {
        rest += heights.current[to - 1] ?? 60;
        to--;
      }
    }
    return to;
  };

  const makePan = (index: number) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        live.current = { from: index, to: index };
        dy.setValue(0);
        setDrag({ from: index, to: index });
        latest.current.onDrag(true);
      },
      onPanResponderMove: (_, g) => {
        dy.setValue(g.dy);
        const to = targetOf(index, g.dy);
        if (to !== live.current.to) {
          live.current.to = to;
          setDrag({ from: index, to });
        }
      },
      onPanResponderRelease: () => finish(),
      onPanResponderTerminate: () => finish(),
    });

  const finish = () => {
    const { from, to } = live.current;
    if (from >= 0 && to >= 0 && from !== to) {
      const next = [...ids.current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      latest.current.reorderItems(next);
    }
    live.current = { from: -1, to: -1 };
    dy.setValue(0);
    setDrag(null);
    latest.current.onDrag(false);
  };
  const panFor = (i: number) => (pans.current[i] ??= makePan(i));

  if (!items.length) return <Muted>아직 없어요.</Muted>;
  const h = drag ? heights.current[drag.from] ?? 60 : 0;
  return (
    <Card style={{ paddingVertical: 4, paddingLeft: 6 }}>
      {items.map((it, i) => {
        const lifted = drag?.from === i;
        // 끄는 줄이 지나간 자리의 줄들은 한 칸씩 비켜 줘요
        const shift = !drag || lifted ? 0 : drag.from < i && i <= drag.to ? -h : drag.to <= i && i < drag.from ? h : 0;
        return (
          <Animated.View
            key={it.id}
            onLayout={(e) => (heights.current[i] = e.nativeEvent.layout.height)}
            style={{
              flexDirection: "row",
              alignItems: "stretch",
              zIndex: lifted ? 10 : 0,
              transform: [{ translateY: lifted ? dy : shift }],
              backgroundColor: lifted ? colors.card : "transparent",
              borderRadius: lifted ? 14 : 0,
              ...(lifted ? { shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 } : null),
            }}
          >
            <View
              {...panFor(i).panHandlers}
              accessibilityLabel={`${it.title} 순서 바꾸기 손잡이`}
              style={{ width: 40, alignItems: "center", justifyContent: "center", cursor: "grab" } as never}
            >
              <Icon name="reorder-three-outline" size={22} color={lifted ? colors.ink : colors.muted} />
            </View>
            <View style={{ flex: 1, paddingRight: 8 }}>
              {i > 0 && !lifted ? <Divider /> : null}
              <ItemRow item={it} />
            </View>
          </Animated.View>
        );
      })}
    </Card>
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
          placeholderTextColor={colors.placeholder}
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
    kids,
    activeId,
    removeKid,
  } = useKids();
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  // 아이 이름·그림·나이는 자주 안 바꾸니 한 줄로 접어 둬요
  const [editKid, setEditKid] = useState(false);
  const setPay = (p: Partial<PayRule>) =>
    setSettings({ ...settings, pay: { ...settings.pay, ...p } });
  const [perm, setPerm] = useState<string | null>(null);
  const [tested, setTested] = useState(false);
  const [dragging, setDragging] = useState(false);
  const byStart = byListOrder;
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

  return (
    <Screen scrollEnabled={!dragging}>
      <Title sub="일정을 누르면 고칠 수 있어요 · ≡을 끌면 순서가 바뀌어요">설정</Title>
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
        <Pressable
          onPress={() => setEditKid(!editKid)}
          accessibilityRole="button"
          accessibilityState={{ expanded: editKid }}
          accessibilityLabel={`${child.name} 이름·그림·나이 고치기`}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={{ fontSize: 30 }}>{child.avatar ?? "🐰"}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[type.label, { fontSize: 17 }]}>{child.name}</Text>
            <Text style={type.caption}>{ageLabel(child.ageYears)}</Text>
          </View>
          <Text style={[type.caption, { color: colors.muted, fontWeight: "600" }]}>{editKid ? "접기" : "고치기"}</Text>
          <Icon name={editKid ? "chevron-up" : "chevron-down"} size={14} color={colors.muted} />
        </Pressable>
        {editKid ? (
          <>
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
          {AGES.map((y) => (
            <Chip
              key={y}
              label={ageLabel(y)}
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
          </>
        ) : null}
      </Card>

      <SectionTitle>어린이집·유치원 · 기타</SectionTitle>
      <ListCard items={others} onDrag={setDragging} />
      <SectionTitle>학원 · 셔틀</SectionTitle>
      <ListCard items={academies} onDrag={setDragging} />
      <SectionTitle>오전 학습</SectionTitle>
      <ListCard items={studyAm} onDrag={setDragging} />
      <SectionTitle>오후 학습</SectionTitle>
      <ListCard items={studyPm} onDrag={setDragging} />

      <SectionTitle>계정 · 백업</SectionTitle>
      <AccountCard />

      {FEATURES.familyShare ? (
        <>
          <SectionTitle>가족과 함께 보기</SectionTitle>
          <FamilyShareCard />
        </>
      ) : null}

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

      <SectionTitle>알림</SectionTitle>
      <Card style={{ gap: 10 }}>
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
            <Button
              label={tested ? "3초 뒤에 울려요" : "알람 소리 미리 듣기"}
              variant="outline"
              onPress={async () => {
                const ok = await testAlarm();
                if (!ok) setPerm("denied");
                else {
                  setTested(true);
                  setTimeout(() => setTested(false), 5000);
                }
              }}
            />
            <Muted>
              휴대폰이 무음·진동 모드이거나 방해 금지(집중 모드)가 켜져 있으면 소리 없이 진동만 울려요.
              아이폰은 옆면 무음 스위치(동작 버튼)와 설정 → 알림 → 우리아이 하루 → 사운드를 확인해 주세요.
            </Muted>
          </>
        )}
      </Card>
      <Muted style={{ marginTop: 12 }}>
        {KIND_LABEL.academy}·학습 일정은 이 기기에 저장돼요. 계정이나 가족 공유를 켜면 서버에도 함께 저장돼요.
      </Muted>

      <SectionTitle>앱 정보</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        <InfoLink label="개인정보 처리방침" url={`${SITE}/privacy`} />
        <Divider />
        <InfoLink label="고객 지원 · 문의" url={`${SITE}/support`} />
      </Card>
    </Screen>
  );
}

const SITE = "https://woorizip-family-sync.woorizipofficial.workers.dev";

function InfoLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={{ flexDirection: "row", alignItems: "center", paddingVertical: 14 }}
    >
      <Text style={[type.label, { flex: 1 }]}>{label}</Text>
      <Icon name="open-outline" size={18} color={colors.muted} />
    </Pressable>
  );
}
