// Every free component on a page of its own, for a real phone. NativeTests.swift opens them one by one on an iPhone, android.py on Android. When the app starts it is told which:
// `-page switch` there, the address `ordinary://switch` here.
// The components are not in here. `node ../../cli/index.mjs add ...` puts them next to this file, the way anybody gets them.
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, Settings, StyleSheet, TextInput, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Accordion } from './ordinary/Accordion';
import { Avatar } from './ordinary/Avatar';
import { Badge } from './ordinary/Badge';
import { Banner, BannerSign, type BannerSpot } from './ordinary/Banner';
import { Button } from './ordinary/Button';
import { ButtonGroup } from './ordinary/ButtonGroup';
import { CharacterCount } from './ordinary/CharacterCount';
import { Checkbox } from './ordinary/Checkbox';
import { CheckboxGroup } from './ordinary/CheckboxGroup';
import { Chip } from './ordinary/Chip';
import { ConfirmDialog } from './ordinary/ConfirmDialog';
import { ContextMenu } from './ordinary/ContextMenu';
import { Dialog } from './ordinary/Dialog';
import { Drawer, DrawerSign } from './ordinary/Drawer';
import { DropdownMenu } from './ordinary/DropdownMenu';
import { FieldError } from './ordinary/FieldError';
import { IconButton } from './ordinary/IconButton';
import { NumberField } from './ordinary/NumberField';
import { PasswordField } from './ordinary/PasswordField';
import { Popover } from './ordinary/Popover';
import { ProgressBar } from './ordinary/ProgressBar';
import { RadioGroup } from './ordinary/RadioGroup';
import { SearchField } from './ordinary/SearchField';
import { Segmented } from './ordinary/Segmented';
import { Select } from './ordinary/Select';
import { Bone, Skeleton } from './ordinary/Skeleton';
import { Slider } from './ordinary/Slider';
import { Spinner } from './ordinary/Spinner';
import { Stepper } from './ordinary/Stepper';
import { Switch } from './ordinary/Switch';
import { TabBar } from './ordinary/TabBar';
import { TextArea } from './ordinary/TextArea';
import { TextField } from './ordinary/TextField';
import { ThemePicker, type ThemeChoice } from './ordinary/ThemePicker';
import { Toggle } from './ordinary/Toggle';
import { ToggleGroup } from './ordinary/ToggleGroup';
import { Tooltip } from './ordinary/Tooltip';
import { SIGNS } from './ordinary/parts';
import { ThemeProvider } from './ordinary/theme';
import { Text } from './ordinary/words';

const rooms = [{ id: 'one', label: 'Kitchen' }, { id: 'two', label: 'Hall' }, { id: 'three', label: 'Studio' }];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Holds one value, as a screen does. */
function Hold<T>({ of, children }: { of: T; children: (value: T, set: (x: T) => void) => React.ReactNode }) {
  const [value, set] = useState(of);
  return <>{children(value, set)}</>;
}
/** What happened last, for the test to read. */
function Said({ children }: { children: (say: (x: string) => void) => React.ReactNode }) {
  const [text, say] = useState('nothing yet');
  return <>{children(say)}<Text testID="said">{text}</Text></>;
}
/** A banner that leaves its sign behind and comes back out of it. */
function Left() {
  const [open, set] = useState(true), spot = useRef<BannerSpot>(null);
  return <><BannerSign ref={spot} on={!open} label="Bring it back" onPress={() => set(true)} /><Banner testID="part" open={open} into={spot} title="Your card runs out in March" onClose={() => set(false)} /></>;
}
function Side() {
  const [open, set] = useState(false);
  return (
    <Drawer testID="part" label="Menu" open={open} onChange={set} menu={<Text style={s.pad}>Rooms</Text>}>
      <View style={s.pad}><DrawerSign testID="open" /><Text>The page itself</Text></View>
    </Drawer>
  );
}

const PAGES: Record<string, () => React.ReactNode> = {
  accordion: () => <Accordion testID="part" items={[{ id: 'bike', title: 'Can I bring a bike?', body: 'Yes, in the last carriage.' }, { id: 'dog', title: 'And a dog?', body: 'A small one.' }]} />,
  avatar: () => <View style={s.row}><Avatar testID="part" name="Imani Osei" here="on" /><Avatar name="Teo Marchetti" shape="soft" /></View>,
  badge: () => <View style={s.row}><Badge testID="part" text="Paid" tone="good" /><Badge count={3} on="Messages"><View style={s.box} /></Badge></View>,
  banner: () => <Hold of={true as boolean}>{(open, set) => <><Banner testID="part" open={open} title="Your card runs out in March" action={{ label: 'Change it', onPress: () => {} }} onClose={() => set(false)} /><Text>Below it</Text></>}</Hold>,
  bannersign: () => <Left />,
  button: () => <Said>{(say) => <><Button testID="part" label="Send it" busyLabel="Sending it" onPress={async () => { say('sending'); await wait(900); say('sent'); }} /><Button testID="breaks" kind="quiet" label="Send it nowhere" onPress={async () => { await wait(300); throw new Error('No connection'); }} /></>}</Said>,
  buttongroup: () => <Said>{(say) => <ButtonGroup testID="part" label="Edit" items={rooms.map((x) => ({ ...x, onPress: () => say(x.label) }))} />}</Said>,
  checkbox: () => <Hold of={false}>{(v, set) => <Checkbox testID="part" label="I have read it" value={v} onChange={set} />}</Hold>,
  checkboxes: () => <Hold of={['one']}>{(v, set) => <CheckboxGroup testID="part" all="All of them" label="Rooms" items={rooms} value={v} onChange={set} />}</Hold>,
  chip: () => <Hold of={false}>{(v, set) => <View style={s.row}><Chip testID="part" label="Garden" selected={v} onPress={() => set(!v)} /></View>}</Hold>,
  confirmdialog: () => <Hold of={false}>{(open, set) => <Said>{(say) => <><Button testID="open" label="Delete the album" onPress={() => set(true)} /><ConfirmDialog testID="part" open={open} onClose={() => set(false)} title="Delete the album?" note="The pictures stay." confirm="Delete it" onConfirm={async () => { await wait(300); say('deleted'); }} /></>}</Said>}</Hold>,
  context: () => <Said>{(say) => <ContextMenu testID="part" label="Picture" items={[{ id: 'edit', label: 'Edit', onPress: () => say('edit') }, { id: 'gone', label: 'Delete', danger: true, onPress: () => say('delete') }]}><View style={s.picture} /></ContextMenu>}</Said>,
  count: () => <CharacterCount testID="part" value="For Ada and Jonas, with love" max={32} />,
  dialog: () => <Hold of={false}>{(open, set) => <Hold of="">{(name, setName) => <><Button testID="open" label="Name the trip" onPress={() => set(true)} /><Dialog testID="part" open={open} onClose={() => set(false)} title="Name the trip" actions={[{ id: 'cancel', label: 'Cancel', onPress: () => set(false) }, { id: 'save', label: 'Save', onPress: () => set(false) }]}><TextField testID="name" label="Name" value={name} onChange={setName} /></Dialog></>}</Hold>}</Hold>,
  drawer: Side,
  fielderror: () => <Hold of={false}>{(bad, set) => <><Button testID="open" label="Check it" onPress={() => set(!bad)} /><FieldError testID="part" hint="We only write about your order">{bad ? 'The ending is missing' : undefined}</FieldError></>}</Hold>,
  iconbutton: () => <Said>{(say) => <IconButton testID="part" icon={SIGNS.star} label="Save" count={2} onPress={() => say('saved')} />}</Said>,
  menu: () => <Said>{(say) => <DropdownMenu testID="part" label="Trip" items={[{ id: 'edit', label: 'Edit', onPress: () => say('edit') }, { id: 'more', label: 'More', items: [{ id: 'copy', label: 'Copy', onPress: () => say('copy') }, { id: 'print', label: 'Print', onPress: () => say('print') }] }]} />}</Said>,
  numberfield: () => <Hold of={82.5 as number | null}>{(v, set) => <NumberField testID="part" label="Width of the shelf" after="cm" min={40} max={240} step={0.5} value={v} onChange={set} />}</Hold>,
  password: () => <Hold of="kettle on seven">{(v, set) => <PasswordField testID="part" label="Password" value={v} onChange={set} />}</Hold>,
  popover: () => <Popover testID="part" label="2 guests"><Text>Two of them</Text></Popover>,
  progress: () => <Hold of={0.3}>{(v, set) => <><ProgressBar testID="part" label="Uploading photos" value={v} /><Button testID="open" label="Further" onPress={() => set(0.8)} /></>}</Hold>,
  radio: () => <Hold of="one">{(v, set) => <RadioGroup testID="part" label="Where to" items={rooms} value={v} onChange={set} />}</Hold>,
  searchfield: () => <Hold of="">{(v, set) => <Said>{(say) => <SearchField testID="part" label="Place" recent={['Basel']} value={v} onChange={set} find={async (x) => { await wait(200); return [{ id: 'lyon', label: 'Lyon' }, { id: 'lima', label: 'Lima' }].filter((y) => y.label.toLowerCase().startsWith(x.toLowerCase())); }} onPick={(x) => say(x.label)} />}</Said>}</Hold>,
  segmented: () => <Hold of={0}>{(v, set) => <Segmented testID="part" label="Time" items={['Day', 'Week', 'Month']} value={v} onChange={set} />}</Hold>,
  select: () => <Hold of="">{(v, set) => <Select testID="part" label="Room" placeholder="Pick one" options={rooms} value={v} onChange={set} />}</Hold>,
  skeleton: () => <Hold of={true as boolean}>{(on, set) => <><Skeleton testID="part" on={on} wait={0} label="Loading the room"><Bone><Text>The Long Room</Text></Bone></Skeleton><Button testID="open" label="It is here" onPress={() => set(false)} /></>}</Hold>,
  slider: () => <Hold of={30}>{(v, set) => <Slider testID="part" label="Brightness" value={v} onChange={set} />}</Hold>,
  spinner: () => <Spinner testID="part" label="Looking for seats" />,
  stepper: () => <Hold of={8}>{(v, set) => <Stepper testID="part" label="chairs" value={v} onChange={set} min={1} max={99} />}</Hold>,
  switch: () => <Hold of={false}>{(v, set) => <Switch testID="part" row label="Quiet after ten" value={v} onValueChange={set} />}</Hold>,
  tabbar: () => <Hold of="home">{(v, set) => <View style={s.end}><TabBar testID="part" value={v} onChange={set} items={[{ id: 'home', label: 'Today', icon: SIGNS.star }, { id: 'mail', label: 'Inbox', icon: SIGNS.star, count: 3 }, { id: 'me', label: 'You', icon: SIGNS.star }]} /></View>}</Hold>,
  textarea: () => <Hold of="We arrive around nine.">{(v, set) => <TextArea testID="part" label="Message to the host" value={v} onChange={set} />}</Hold>,
  textfield: () => <><Hold of="">{(v, set) => <TextField testID="part" label="Name" value={v} onChange={set} />}</Hold><Hold of="">{(v, set) => <TextField testID="mail" label="Email" kind="email" value={v} onChange={set} check={(x) => (/@.+\../.test(x) ? undefined : 'The ending is missing')} />}</Hold></>,
  /** Not one of ours: what an input does by itself, to compare. */
  plain: () => <Hold of="We arrive around nine.">{(v, set) => <TextInput multiline scrollEnabled={false} value={v} onChangeText={set} style={s.plain} />}</Hold>,
  themepicker: () => <Hold of={'light' as ThemeChoice}>{(v, set) => <ThemePicker testID="part" value={v} onChange={set} />}</Hold>,
  toggle: () => <Hold of={false}>{(v, set) => <View style={s.row}><Toggle testID="part" label="Saved" value={v} onChange={set} /></View>}</Hold>,
  togglegroup: () => <Hold of={['one']}>{(v, set) => <ToggleGroup testID="part" label="Set in" items={rooms} value={v} onChange={set} />}</Hold>,
  tooltip: () => <View style={s.middle}><Tooltip testID="part" text="Save it for later"><IconButton testID="tipped" icon={SIGNS.star} label="Save" onPress={() => {}} /></Tooltip></View>,
};

export default function App() {
  const [page, set] = useState<string>(Platform.OS === 'ios' ? Settings.get('page') ?? 'switch' : ''), Page = PAGES[page];
  useEffect(() => { if (Platform.OS !== 'ios') void Linking.getInitialURL().then((x) => set(x?.split('//')[1] ?? 'switch')); }, []);
  if (!Page) return null;
  return (
    <GestureHandlerRootView style={s.all}>
      <ThemeProvider>
        {page === 'drawer' ? <View style={s.all}><Side /></View>
          : page === 'tabbar' ? <View style={s.page}><Page /></View>
          : <ScrollView style={s.all} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"><Page /></ScrollView>}
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  all: { flex: 1, backgroundColor: '#fff' }, page: { flexGrow: 1, gap: 16, paddingHorizontal: 16, paddingTop: 96, paddingBottom: 48, backgroundColor: '#fff' }, pad: { padding: 20, paddingTop: 96, gap: 12 }, row: { flexDirection: 'row', gap: 16 }, middle: { alignItems: 'center', paddingTop: 60 }, plain: { height: 90, padding: 10, fontSize: 16, lineHeight: 23, backgroundColor: '#f1f0ef' },
  end: { flex: 1, justifyContent: 'flex-end' }, box: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#f1f0ef' }, picture: { height: 180, borderRadius: 16, backgroundColor: '#4dafff' },
});
