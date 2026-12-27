import { router } from "expo-router";
import React, { useState } from "react";
import { Linking, Platform, Pressable, TextInput, View } from "react-native";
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

  return (
    <Screen>
      <Title sub="일정을 누르면 고칠 수 있어요">설정</Title>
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
      <ListCard items={others} />
      <SectionTitle>학원 · 셔틀</SectionTitle>
      <ListCard items={academies} />
      <SectionTitle>오전 학습</SectionTitle>
      <ListCard items={studyAm} />
      <SectionTitle>오후 학습</SectionTitle>
      <ListCard items={studyPm} />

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
