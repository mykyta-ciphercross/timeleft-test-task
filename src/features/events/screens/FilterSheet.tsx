import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import {
  Button,
  Chip,
  SheetLayout,
  Text,
  useTheme,
  useThemedStyles,
  type Theme,
} from '@/shared/ui';

import { useDiscoverEvents, runDiscoverPipeline } from '../hooks/useDiscoverEvents';
import {
  buildFilterOptions,
  NO_FILTERS,
  WHEN_LABELS,
  type EventFilters,
  type WhenFilter,
} from '../selectors/filters';
import { useDiscoverStore } from '../store/discoverStore';

const WHEN_OPTIONS = Object.keys(WHEN_LABELS) as WhenFilter[];

const toggle = <T,>(list: readonly T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

/**
 * Filter bottom sheet (§5.4) with draft state: changes apply only on Apply, Cancel / swipe-down
 * discards, Clear resets the draft. Apply shows the exact result count for the draft.
 */
export function FilterSheet() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const applied = useDiscoverStore((s) => s.filters);
  const setFilters = useDiscoverStore((s) => s.setFilters);
  const search = useDiscoverStore((s) => s.search);
  const statuses = useDiscoverStore((s) => s.statuses);
  const sort = useDiscoverStore((s) => s.sort);
  const { views, now } = useDiscoverEvents();
  const [draft, setDraft] = useState<EventFilters>(applied);

  const options = useMemo(() => buildFilterOptions(views ?? []), [views]);
  const zones = draft.cityId !== null ? (options.zonesByCity.get(draft.cityId) ?? []) : [];
  const resultCount = useMemo(
    () =>
      views
        ? runDiscoverPipeline(views, { search, filters: draft, statuses, sort }, now).events.length
        : 0,
    [views, search, draft, statuses, sort, now],
  );

  const update = (patch: Partial<EventFilters>) => setDraft((d) => ({ ...d, ...patch }));
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const isClear = JSON.stringify(draft) === JSON.stringify(NO_FILTERS);

  return (
    <SheetLayout
      title="Filters"
      scroll
      headerAction={
        <Button
          label="Clear"
          variant="text"
          onPress={() => setDraft(NO_FILTERS)}
          disabled={isClear}
          accessibilityHint="Resets all filters in this sheet"
        />
      }
      footer={
        <>
          <Button label="Cancel" variant="outline" onPress={close} style={styles.footerButton} />
          <Button
            label={`Show ${resultCount} ${resultCount === 1 ? 'event' : 'events'}`}
            onPress={() => {
              setFilters(draft);
              close();
            }}
            style={styles.applyButton}
            testID="filters-apply"
          />
        </>
      }
    >
      <Section title="City">
        <Chip
          label="All cities"
          selected={draft.cityId === null}
          onPress={() => update({ cityId: null, zoneIds: [] })}
        />
        {options.cities.map((city) => (
          <Chip
            key={city.id}
            label={city.name}
            count={city.count}
            selected={draft.cityId === city.id}
            onPress={() => update({ cityId: city.id, zoneIds: [] })}
          />
        ))}
      </Section>

      <Section title="Area">
        {draft.cityId === null ? (
          <Text variant="meta" color="secondary">
            Pick a city to choose areas.
          </Text>
        ) : (
          zones.map((zone) => (
            <Chip
              key={zone.id}
              label={zone.name}
              count={zone.count}
              selected={draft.zoneIds.includes(zone.id)}
              onPress={() => update({ zoneIds: toggle(draft.zoneIds, zone.id) })}
            />
          ))
        )}
      </Section>

      <Section title="Type">
        {options.types.map((type) => (
          <Chip
            key={type.type}
            label={type.label}
            count={type.count}
            selected={draft.types.includes(type.type)}
            onPress={() => update({ types: toggle(draft.types, type.type) })}
          />
        ))}
      </Section>

      <Section title="When">
        {WHEN_OPTIONS.map((when) => (
          <Chip
            key={when}
            label={WHEN_LABELS[when]}
            selected={draft.when === when}
            onPress={() => update({ when })}
          />
        ))}
      </Section>

      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Text variant="bodyStrong">Only with spots left</Text>
          <Text variant="meta" color="secondary">
            Hide full events and those without capacity info
          </Text>
        </View>
        <Switch
          value={draft.onlyAvailable}
          onValueChange={(onlyAvailable) => update({ onlyAvailable })}
          trackColor={{ true: colors.action.primary, false: colors.bg.track }}
          accessibilityLabel="Only with spots left"
        />
      </View>
    </SheetLayout>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section}>
      <Text variant="bodyStrong" accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    section: { gap: space.s, paddingBottom: space.l },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingBottom: space.l },
    switchText: { flex: 1, gap: 2 },
    footerButton: { flex: 1 },
    applyButton: { flex: 2 },
  });
